<?php

namespace App\Services;

use App\Models\AssetClaim;
use App\Models\CaseRecord;
use App\Models\FeedbackReport;
use App\Models\PortalDraft;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\StStep;
use App\Models\User;
use App\Models\VehicleRequest;
use App\Services\St\Directory;
use App\Support\Access;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The Pekerjaan read model (spec 02, plan section 4): lists, counts and the "Giliran kamu" test for every module, read from
 * work_items_v. Nothing here writes. The holder columns of the view only select candidates; policyAllows() restates each
 * module's own guard (the same checks its service or controller runs before acting) and the policy wins: a row the policy
 * refuses never reaches Perlu tindakan. tests/Feature/WorkItemsTest walks every state and checks both against each other.
 */
final class WorkItems
{
    /** Capabilities the view can hand work to (pemegang_kemampuan). */
    private const HOLDER_CAPABILITIES = ['manage_assets'];

    public static function available(): bool
    {
        static $ready = null;

        return $ready ??= Schema::hasTable('work_refs') && DB::selectOne("select to_regclass('work_items_v') as v")?->v !== null;
    }

    /** Rows where the holder columns point at this person. Candidates only: see policyAllows(). */
    public static function turnQuery(User $viewer, StPerson|false|null $staff = false): Builder
    {
        $teams = $viewer->teamIds();
        $capabilities = array_values(array_filter(self::HOLDER_CAPABILITIES, fn ($c) => $viewer->hasCapability($c)));
        $staff = $staff === false ? (Directory::enabled() ? Directory::staff($viewer) : null) : $staff;

        return DB::table('work_items_v as v')->where('v.terbuka', true)->where(function ($q) use ($viewer, $teams, $capabilities, $staff) {
            $q->where(fn ($x) => $x->where('v.pemegang_user_id', $viewer->id)->where(fn ($y) => $y->whereNull('v.syarat_tim_id')->orWhereIn('v.syarat_tim_id', $teams)))
                ->orWhere('v.pemegang_user2_id', $viewer->id)
                ->orWhereIn('v.pemegang_tim_id', $teams);
            if ($capabilities) {
                $q->orWhereIn('v.pemegang_kemampuan', $capabilities);
            }
            if ($staff && $staff->duty === 'CASHIER') {
                $q->orWhere(fn ($x) => $x->where('v.pemegang_tugas', 'CASHIER')->where('v.pemegang_cabang', $staff->branch));
            }
        });
    }

    /** One indexed count for the navigation. It is the SQL match; the agreement test keeps it equal to the policies. */
    public static function countMyTurn(User $viewer, StPerson|false|null $staff = false): int
    {
        return self::available() ? self::turnQuery($viewer, $staff)->count() : 0;
    }

    /**
     * Perlu tindakan: overdue first, then the nearest departure, then the oldest (spec 02 section 3). For people with no
     * Surat Tugas work this is simply oldest first, so nothing old starves.
     *
     * @return array{items: list<array<string,mixed>>, total: int}
     */
    public static function myTurn(User $viewer, int $limit = 20): array
    {
        if (! self::available()) {
            return ['items' => [], 'total' => 0];
        }
        $rows = self::turnQuery($viewer)
            ->orderByRaw('(v.lewat_target is null) asc')->orderByDesc('v.lewat_target')->orderByRaw('v.berangkat asc nulls last')->orderBy('v.diajukan')->orderBy('v.record_id')
            ->limit(100)->get()
            ->filter(fn ($row) => self::policyAllows($viewer, $row->kind, $row->record_id))->values();
        $total = $rows->count() < 100 ? $rows->count() : self::countMyTurn($viewer);

        return ['items' => $rows->take($limit)->map(fn ($row) => self::present($row, $viewer, true))->all(), 'total' => $total];
    }

    /**
     * Sedang berjalan: the viewer's own requests and reports that are still moving and not waiting on the viewer.
     *
     * @return array{items: list<array<string,mixed>>, total: int}
     */
    public static function running(User $viewer, int $limit = 5): array
    {
        if (! self::available()) {
            return ['items' => [], 'total' => 0];
        }
        $query = DB::table('work_items_v as v')->where('v.terbuka', true)->where('v.pemohon_id', $viewer->id);
        $turn = self::myTurnKeys($viewer);
        $rows = (clone $query)->orderByDesc('v.diperbarui')->limit(100)->get()->reject(fn ($row) => isset($turn[$row->kind.':'.$row->record_id]))->values();

        return ['items' => $rows->take($limit)->map(fn ($row) => self::present($row, $viewer, false))->all(), 'total' => $rows->count()];
    }

    /** @return array<string, true> "kind:id" of every row the view hands to this person, before the policy looks at it. */
    public static function candidateKeys(User $viewer): array
    {
        $keys = [];
        foreach (self::available() ? self::turnQuery($viewer)->limit(200)->get(['v.kind', 'v.record_id']) : [] as $row) {
            $keys[$row->kind.':'.$row->record_id] = true;
        }

        return $keys;
    }

    /** @return array<string, true> "kind:id" of every item that is the viewer's turn right now (policy-checked). */
    public static function myTurnKeys(User $viewer): array
    {
        return array_filter(self::candidateKeys($viewer), function ($unused, $key) use ($viewer) {
            [$kind, $id] = explode(':', $key);

            return self::policyAllows($viewer, $kind, (int) $id);
        }, ARRAY_FILTER_USE_BOTH);
    }

    /** The viewer's drafts (status Draf): saved on the server, not sent yet. They never count as a turn. */
    public static function drafts(User $viewer): Collection
    {
        return PortalDraft::where('user_id', $viewer->id)->where('state', 'active')->where('expires_at', '>', now())->orderByDesc('updated_at')->limit(10)->get();
    }

    /** The rule of each module, restated once. The holder columns of the view must never be wider than this. */
    public static function policyAllows(User $viewer, string $kind, int $id): bool
    {
        return match ($kind) {
            'tiket-it', 'temuan' => self::caseAllows($viewer, CaseRecord::find($id)),
            'pinjam-kendaraan' => self::vehicleAllows($viewer, VehicleRequest::with('vehicle')->find($id)),
            'klaim-aset' => ($claim = AssetClaim::find($id)) && $claim->status === 'pending' && $viewer->hasCapability('manage_assets'),
            'feedback' => ($report = FeedbackReport::find($id)) && $report->status === 'ready_for_test' && ! $report->archived_at && $report->reporter_id === $viewer->id,
            'surat-tugas' => self::tripAllows($viewer, StRequest::find($id)),
            default => false,
        };
    }

    private static function caseAllows(User $viewer, ?CaseRecord $case): bool
    {
        if (! $case || $case->status !== 'open') {
            return false;
        }

        return match ($case->stage) {
            'assigned' => Access::caseWork($viewer, $case),
            'in_progress' => $case->pic_id === $viewer->id && Access::caseWork($viewer, $case),
            'awaiting_verification' => $case->reporter_id === $viewer->id,
            default => false,
        };
    }

    private static function vehicleAllows(User $viewer, ?VehicleRequest $request): bool
    {
        if (! $request) {
            return false;
        }
        $vehicle = $request->vehicle;
        $inPortal = $vehicle->kind === 'shared' && $vehicle->portal_enabled;

        return match ($request->status) {
            'pending' => $inPortal && in_array($viewer->id, [$vehicle->approver_id, $vehicle->backup_approver_id], true),
            'stale' => $inPortal && $request->user_id === $viewer->id,
            default => false,
        };
    }

    private static function tripAllows(User $viewer, ?StRequest $trip): bool
    {
        if (! $trip) {
            return false;
        }
        if ($trip->approval === 'pending') {
            return StStep::where('request_id', $trip->id)->where('status', 'pending')->where('user_id', $viewer->id)->exists();
        }
        $staff = Directory::staff($viewer);

        return $trip->approval === 'approved' && in_array($trip->execution, ['ready', 'awaiting_cashout'], true)
            && $staff && $staff->duty === 'CASHIER' && $staff->branch === $trip->branch;
    }

    /**
     * The row the browser receives (the WorkItemRow shape of the design system). The stage stays a code with its numbers;
     * resources/js/lib/status.ts is the one place that turns it into a sentence.
     *
     * @return array<string, mixed>
     */
    public static function present(object $row, User $viewer, bool $myTurn): array
    {
        $holderIsViewer = $row->pemegang_user_id === $viewer->id || $row->pemegang_user2_id === $viewer->id;
        $today = Carbon::now('Asia/Jakarta')->startOfDay();
        $clock = $row->berangkat
            ? ['kind' => 'st', 'daysToDeparture' => (int) $today->diffInDays(Carbon::parse($row->berangkat, 'Asia/Jakarta')->startOfDay(), false), 'departure' => substr((string) $row->berangkat, 0, 10)]
            : ['kind' => 'age', 'days' => (int) Carbon::parse($row->diajukan)->utc()->startOfDay()->diffInDays(Carbon::now('UTC')->startOfDay()), 'since' => Carbon::parse($row->diajukan)->utc()->toIso8601String()];

        return [
            'key' => $row->kind.':'.$row->record_id,
            'nomor' => $row->nomor ?? '',
            'type' => $row->kind,
            'title' => $row->judul,
            'status' => $row->status,
            'tahap' => ['code' => $row->tahap, 'urutan' => $row->tahap_urutan, 'total' => $row->tahap_total, 'peran' => $row->tahap_peran],
            'holder' => ['name' => $row->pemegang_nama, 'self' => $holderIsViewer],
            'requester' => $row->pemohon,
            'myTurn' => $myTurn,
            'overdueDays' => $row->lewat_target,
            'clock' => $clock,
            'href' => self::href($row->kind, $row->record_id, $row->nomor),
            'action' => $myTurn ? self::action($row->tahap) : null,
            'updatedAt' => Carbon::parse($row->diperbarui)->utc()->toIso8601String(),
        ];
    }

    /** The canonical address is /pekerjaan/{nomor}; it answers with the module page until the Detail template reaches that module. */
    public static function href(string $kind, int $id, ?string $nomor): string
    {
        return $nomor ? '/pekerjaan/'.$nomor : self::modulePath($kind, $id);
    }

    public static function modulePath(string $kind, int $id, ?User $viewer = null): string
    {
        return match ($kind) {
            'tiket-it', 'temuan' => '/cases/'.$id,
            'pinjam-kendaraan' => '/vehicle-requests/'.$id,
            'klaim-aset' => '/aset?scope=mine',
            'feedback' => '/feedback/'.$id,
            'nomor-surat' => '/surat/'.$id,
            'surat-tugas' => ($viewer && StRequest::whereKey($id)->whereIn('person_id', StPerson::where('user_id', $viewer->id)->select('id'))->exists()) ? '/st/mine/'.$id : '/st/tasks/'.$id,
            default => '/beranda',
        };
    }

    /** A quiet action named for the work, never "Buka". */
    private static function action(string $tahap): ?string
    {
        return match ($tahap) {
            'menunggu-pic' => 'Tetapkan PIC',
            'dikerjakan', 'dikerjakan-ulang' => 'Buka tugas',
            'cek-hasil', 'siap-diuji' => 'Cek hasil',
            'menunggu-persetujuan', 'menunggu-tim-it', 'bentrok-alokasi' => 'Tinjau',
            'siap-diproses' => 'Proses',
            'menunggu-kas-keluar' => 'Catat kas keluar',
            'perlu-diperbarui' => 'Perbarui',
            default => null,
        };
    }

    /** Resolves a short reference such as TK-2612-0318 to the module page for this viewer, or null when it does not exist. */
    public static function resolve(string $nomor, User $viewer): ?string
    {
        $found = WorkReference::resolve($nomor);

        return $found ? self::modulePath($found['kind'], $found['record_id'], $viewer) : null;
    }

    /**
     * Which work item a notification is about, from its dedupe key (case.created:12:5, vehicle.submitted:3:9, ...) or, for
     * Surat Tugas, its address (/st/tasks/4). Null for broadcasts and anything that points at no single item.
     *
     * @param  array<int, string>  $caseKinds  case id => kind, loaded once by the caller
     * @return array{kind: string, record_id: int}|null
     */
    public static function itemOfNotification(string $dedupeKey, ?string $href, array $caseKinds = []): ?array
    {
        if (preg_match('/^case\.[a-z-]+:(\d+)/', $dedupeKey, $m)) {
            $kind = $caseKinds[(int) $m[1]] ?? CaseRecord::whereKey((int) $m[1])->value('kind');

            return $kind ? ['kind' => $kind === 'it' ? 'tiket-it' : 'temuan', 'record_id' => (int) $m[1]] : null;
        }
        if (preg_match('/^vehicle\.[a-z-]+:(\d+)/', $dedupeKey, $m)) {
            return ['kind' => 'pinjam-kendaraan', 'record_id' => (int) $m[1]];
        }
        if (preg_match('/^asset\.claim:(\d+)/', $dedupeKey, $m)) {
            return ['kind' => 'klaim-aset', 'record_id' => (int) $m[1]];
        }
        if (preg_match('/^feedback\.[a-z-]+:(\d+)/', $dedupeKey, $m)) {
            return ['kind' => 'feedback', 'record_id' => (int) $m[1]];
        }
        if ($href && preg_match('#^/st/(?:tasks|mine)/(\d+)$#', $href, $m)) {
            return ['kind' => 'surat-tugas', 'record_id' => (int) $m[1]];
        }

        return null;
    }
}
