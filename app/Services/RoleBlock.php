<?php

namespace App\Services;

use App\Models\AssetClaim;
use App\Models\CaseRecord;
use App\Models\FeedbackReport;
use App\Models\Letter;
use App\Models\NotificationDelivery;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\TransferProof;
use App\Models\User;
use App\Services\St\Directory;
use App\Support\Organization;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

/**
 * The block under the two lists on Beranda (spec 02 section 6): what plan section 4 says each role sees first. Counts are
 * cheap and indexed; the data readiness total is remembered for a minute because the page polls every 15 seconds. Every
 * link goes to a page that already exists and applies its own policy.
 */
final class RoleBlock
{
    /** @return array{title: string, lead: ?string, stats: list<array<string,mixed>>, links: list<array<string,mixed>>, action: ?array<string,string>}|null */
    public static function for(User $user): ?array
    {
        $staff = Schema::hasTable('st_people') ? Directory::staff($user) : null;
        $block = match (true) {
            $user->isSystemRole() => self::system($user),
            $staff?->duty === 'CASHIER' => self::cashier($staff),
            $user->role_code === 'ADH' => self::branch(),
            $user->role_code === 'SECRETARY' => self::secretary(),
            $user->managesTransferProofs() => self::transferProofs(),
            $user->teams()->exists() => self::team($user),
            default => null,
        };
        if ($user->isHead()) {
            $block ??= ['title' => 'Ruang departemen', 'lead' => null, 'stats' => [], 'links' => [], 'action' => null];
            $block['links'] = array_map(fn ($name) => ['label' => $name, 'href' => '/departments/'.$name, 'readOnly' => $user->role_code !== 'BM' && $name !== $user->department], Organization::DEPARTMENTS);
        }

        return $block;
    }

    private static function block(string $title, array $stats, ?string $lead = null, ?array $action = null): array
    {
        return ['title' => $title, 'lead' => $lead, 'stats' => $stats, 'links' => [], 'action' => $action];
    }

    private static function cashier(StPerson $staff): array
    {
        $queue = fn () => StRequest::where('branch', $staff->branch);
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        return self::block('Antrean Cashier', [
            ['label' => 'Siap diproses', 'count' => $queue()->where('approval', 'approved')->where('execution', 'ready')->count(), 'href' => '/st/tasks?status=ready'],
            ['label' => 'Menunggu kas keluar', 'count' => $queue()->where('execution', 'awaiting_cashout')->count(), 'href' => '/st/tasks?status=awaiting_cashout'],
            ['label' => 'Lewat target', 'count' => $queue()->where(fn ($q) => $q->where('approval', 'pending')->orWhereIn('execution', ['ready', 'awaiting_cashout']))->where('departure', '<', $today)->count(), 'href' => '/st/tasks?urgency=overdue', 'tone' => 'overdue'],
        ]);
    }

    private static function branch(): array
    {
        return self::block('Ringkasan cabang', [], 'Angka cabang dan pekerjaan yang bisa dibuka ada di Dasbor.', ['label' => 'Buka Dasbor', 'href' => '/dasbor']);
    }

    private static function secretary(): array
    {
        $today = Carbon::now('Asia/Jakarta')->startOfDay()->utc();

        return self::block('Nomor surat hari ini', [
            ['label' => 'Nomor terbit hari ini', 'count' => Letter::where('created_at', '>=', $today)->whereNull('voided_at')->count(), 'href' => '/surat'],
        ], null, ['label' => 'Daftarkan nomor surat', 'href' => '/surat/baru']);
    }

    private static function transferProofs(): array
    {
        $today = Carbon::now('Asia/Jakarta')->startOfDay()->utc();

        return self::block('Bukti transfer', [
            ['label' => 'Disimpan hari ini', 'count' => TransferProof::where('created_at', '>=', $today)->count(), 'href' => '/bukti-transfer'],
        ], null, ['label' => 'Simpan bukti transfer', 'href' => '/bukti-transfer/baru']);
    }

    private static function team(User $user): array
    {
        $teamIds = $user->teams()->pluck('teams.id');
        $stats = [
            ['label' => 'Belum ada PIC', 'count' => CaseRecord::where('status', 'open')->where('stage', 'assigned')->whereIn('team_id', $teamIds)->count(), 'href' => '/cases?kind=all&scope=team&stage=assigned&status=open&sort=oldest'],
            ['label' => 'Tugas kamu', 'count' => CaseRecord::where('status', 'open')->where('stage', 'in_progress')->where('pic_id', $user->id)->whereIn('team_id', $teamIds)->count(), 'href' => '/cases?kind=all&scope=team&assigned=me&status=open'],
        ];
        if ($user->hasCapability('manage_assets')) {
            $stats[] = ['label' => 'Klaim aset menunggu', 'count' => AssetClaim::where('status', 'pending')->count(), 'href' => '/aset?scope=manage&claim_status=pending'];
        }

        return self::block('Antrean tim', $stats);
    }

    private static function system(User $user): array
    {
        $stats = [];
        if ($user->hasCapability('manage_users')) {
            $stats[] = ['label' => 'Celah kesiapan data', 'count' => Cache::remember('beranda:readiness:'.$user->id, 60, fn () => app(DataReadiness::class)->inspect($user)['total']), 'href' => '/kelola/kesiapan-data'];
        }
        $stats[] = ['label' => 'Feedback baru', 'count' => FeedbackReport::whereNull('archived_at')->where('status', 'backlog')->count(), 'href' => '/feedback?status=backlog'];
        if ($user->role_code === 'SUPERADMIN') {
            $stats[] = ['label' => 'Email gagal terkirim', 'count' => NotificationDelivery::whereIn('status', ['failed', 'unknown'])->count(), 'href' => '/kelola/email', 'tone' => 'overdue'];
        }

        return self::block('Pengelolaan sistem', $stats);
    }
}
