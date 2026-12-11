<?php

namespace Tests\Feature;

use App\Models\AssetClaim;
use App\Models\CaseRecord;
use App\Models\FeedbackReport;
use App\Models\Letter;
use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\StStep;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\WorkItems;
use App\Services\WorkReference;
use App\Support\InspectionCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/** Spec 02 section 11: the holder match of work_items_v and each module's own rule must agree for every state. */
class WorkItemsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function person(string $role, array $capabilities = [], array $teams = [], string $department = 'ADM'): User
    {
        $user = User::factory()->create(['role_code' => $role, 'department' => $department, 'capabilities' => $capabilities, 'active' => true]);
        foreach ($teams as $code) {
            Team::firstOrCreate(['code' => $code], ['name' => $code === 'IT' ? 'IT Support' : $code])->users()->attach($user);
        }

        return $user;
    }

    private function trip(StPerson $person, array $x = []): StRequest
    {
        return StRequest::create(['reference' => 'ST-T-'.Str::random(6), 'person_id' => $person->id, 'submission_key' => (string) Str::uuid(), 'branch' => 'QA', 'nrp' => $person->nrp, 'name' => $person->name, 'email' => $person->email, 'department' => 'Service', 'classification' => 'Mekanik', 'destination' => 'Muara Enim',
            'departure' => now('Asia/Jakarta')->addDays(3)->toDateString(), 'return_date' => now('Asia/Jakarta')->addDays(4)->toDateString(), 'purpose' => 'Uji', 'advance' => 0, 'rough' => false, 'expenses' => [], 'approval' => 'pending', 'execution' => 'not_ready', 'submitted_at' => now(), ...$x]);
    }

    private function staff(User $user, string $duty, string $branch = 'QA'): StPerson
    {
        return StPerson::create(['user_id' => $user->id, 'name' => $user->name, 'email' => 'p'.$user->id.'@example.test', 'nrp' => 'N'.$user->id, 'branch' => $branch, 'department' => 'Service', 'duty' => $duty]);
    }

    /** @return array<string, array{kind: string, id: int, turn: list<int>}> label => item and the ids of the people whose turn it is */
    private function world(): array
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT Support']);
        $reporter = $this->person('MECHANIC');
        $m1 = $this->person('IT_OFFICER', ['manage_assets'], ['IT']);
        $m2 = $this->person('IT_OFFICER', [], ['IT']);
        $outsider = $this->person('MECHANIC');
        $approver = $this->person('ADH');
        $backup = $this->person('SDH');
        $spv = $this->person('SUPERVISOR');
        $cashier = $this->person('CASHIER');
        $otherCashier = $this->person('CASHIER');
        $requester = $this->person('MECHANIC');
        $this->roster = compact('reporter', 'm1', 'm2', 'outsider', 'approver', 'backup', 'spv', 'cashier', 'otherCashier', 'requester');

        $case = fn (array $x) => CaseRecord::create(['kind' => 'it', 'title' => 'Tiket', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'status' => 'open', ...$x]);
        $vehicle = Vehicle::create(['plate' => 'BG 1 UT', 'name' => 'Innova', 'kind' => 'shared', 'approver_id' => $approver->id, 'backup_approver_id' => $backup->id, 'optional_equipment' => []]);
        $unlisted = Vehicle::create(['plate' => 'BG 2 UT', 'name' => 'Avanza', 'kind' => 'shared', 'approver_id' => $approver->id, 'optional_equipment' => [], 'portal_enabled' => false]);
        $request = fn (Vehicle $v, string $status) => VehicleRequest::create(['vehicle_id' => $v->id, 'user_id' => $reporter->id, 'submission_key' => Str::uuid(), 'purpose' => 'QA', 'inspection_kind' => 'full', 'inspection_on' => InspectionCatalog::day(), 'snapshot_version' => 0, 'answers' => [], 'fitness' => [], 'conclusion' => 'fit', 'consent' => [], 'status' => $status]);
        $claim = fn (string $status) => AssetClaim::create(['user_id' => $reporter->id, 'asset_number' => 'A-'.Str::random(4), 'serial_number' => 'S-'.Str::random(4), 'status' => $status]);
        $report = fn (string $status) => FeedbackReport::create(['reporter_id' => $reporter->id, 'submission_key' => (string) Str::uuid(), 'type' => 'bug', 'status' => $status, 'title' => 'Feedback', 'description' => 'd', 'page' => '/beranda']);
        $spvPerson = $this->staff($spv, 'SUPERVISOR');
        $cashierPerson = $this->staff($cashier, 'CASHIER');
        $this->staff($otherCashier, 'CASHIER', 'LAIN');
        $owner = $this->staff($requester, 'MECHANIC');
        $step = fn (StRequest $t, string $status) => StStep::create(['request_id' => $t->id, 'sequence' => 1, 'role' => 'SUPERVISOR', 'user_id' => $spv->id, 'assigned_name' => $spv->name, 'status' => $status, 'activated_at' => now()]);

        $items = [
            'case assigned' => ['tiket-it', $case(['stage' => 'assigned'])->id],
            'case in progress' => ['tiket-it', $case(['stage' => 'in_progress', 'pic_id' => $m1->id])->id],
            'case in progress, PIC left the team' => ['tiket-it', $case(['stage' => 'in_progress', 'pic_id' => $outsider->id])->id],
            'case awaiting verification' => ['tiket-it', $case(['stage' => 'awaiting_verification', 'pic_id' => $m1->id])->id],
            'case closed' => ['tiket-it', $case(['stage' => 'closed', 'status' => 'close', 'pic_id' => $m1->id])->id],
            'vehicle pending' => ['pinjam-kendaraan', $request($vehicle, 'pending')->id],
            'vehicle pending, not in the portal' => ['pinjam-kendaraan', $request($unlisted, 'pending')->id],
            'vehicle stale' => ['pinjam-kendaraan', $request($vehicle, 'stale')->id],
            'vehicle held' => ['pinjam-kendaraan', $request($vehicle, 'held')->id],
            'vehicle approved today' => ['pinjam-kendaraan', $request($vehicle, 'approved')->id],
            'vehicle rejected' => ['pinjam-kendaraan', $request($vehicle, 'rejected')->id],
            'claim pending' => ['klaim-aset', $claim('pending')->id],
            'claim approved' => ['klaim-aset', $claim('approved')->id],
            'claim stale' => ['klaim-aset', $claim('stale')->id],
            'feedback ready for test' => ['feedback', $report('ready_for_test')->id],
            'feedback backlog' => ['feedback', $report('backlog')->id],
            'feedback closed' => ['feedback', $report('closed')->id],
            'letter' => ['nomor-surat', Letter::create(['number' => 'MEMO/1/1300-A/2026', 'normalized_number' => 'MEMO/1/1300-A/2026', 'on' => '2026-12-01', 'subject' => 'Surat', 'recipient' => 'X', 'created_by' => $reporter->id])->id],
        ];
        $trip = $this->trip($owner);
        $step($trip, 'pending');
        $items['trip step pending'] = ['surat-tugas', $trip->id];
        $waiting = $this->trip($owner);
        $step($waiting, 'waiting');
        $items['trip step waiting'] = ['surat-tugas', $waiting->id];
        foreach (['ready' => 'trip ready', 'awaiting_cashout' => 'trip awaiting cash out', 'completed' => 'trip completed'] as $execution => $label) {
            $items[$label] = ['surat-tugas', $this->trip($owner, ['approval' => 'approved', 'execution' => $execution])->id];
        }
        $items['trip rejected'] = ['surat-tugas', $this->trip($owner, ['approval' => 'rejected', 'execution' => 'not_applicable'])->id];

        return array_map(fn ($pair) => ['kind' => $pair[0], 'id' => $pair[1]], $items);
    }

    /** @var array<string, User> */
    private array $roster = [];

    public function test_the_holder_match_and_the_module_rule_agree_for_every_state_and_person(): void
    {
        $items = $this->world();
        $this->assertGreaterThan(20, count($items));
        foreach ($this->roster as $name => $viewer) {
            $candidates = WorkItems::candidateKeys($viewer);
            foreach ($items as $label => $item) {
                $key = $item['kind'].':'.$item['id'];
                $this->assertSame(WorkItems::policyAllows($viewer, $item['kind'], $item['id']), isset($candidates[$key]), "{$name} and '{$label}': the view and the module rule disagree");
            }
        }
    }

    public function test_the_expected_people_have_the_turn_in_the_states_the_plan_names(): void
    {
        $items = $this->world();
        $turn = fn (string $who, string $label) => isset(WorkItems::myTurnKeys($this->roster[$who])[$items[$label]['kind'].':'.$items[$label]['id']]);
        $this->assertTrue($turn('m1', 'case assigned') && $turn('m2', 'case assigned'), 'every member of the team may assign a PIC');
        $this->assertFalse($turn('reporter', 'case assigned') || $turn('outsider', 'case assigned'));
        $this->assertTrue($turn('m1', 'case in progress'));
        $this->assertFalse($turn('m2', 'case in progress'), 'only the PIC works on it');
        $this->assertFalse($turn('outsider', 'case in progress, PIC left the team'), 'a PIC outside the team no longer holds it');
        $this->assertTrue($turn('reporter', 'case awaiting verification'));
        $this->assertFalse($turn('m1', 'case awaiting verification'));
        $this->assertTrue($turn('approver', 'vehicle pending') && $turn('backup', 'vehicle pending'));
        $this->assertFalse($turn('approver', 'vehicle pending, not in the portal'));
        $this->assertTrue($turn('reporter', 'vehicle stale'));
        $this->assertFalse($turn('reporter', 'vehicle held') || $turn('approver', 'vehicle approved today'));
        $this->assertTrue($turn('m1', 'claim pending'));
        $this->assertFalse($turn('m2', 'claim pending'), 'only people with manage_assets verify claims');
        $this->assertTrue($turn('reporter', 'feedback ready for test'));
        $this->assertFalse($turn('reporter', 'feedback backlog'));
        $this->assertTrue($turn('spv', 'trip step pending'));
        $this->assertFalse($turn('spv', 'trip step waiting'), 'a waiting step has no turn yet');
        $this->assertTrue($turn('cashier', 'trip ready') && $turn('cashier', 'trip awaiting cash out'));
        $this->assertFalse($turn('otherCashier', 'trip ready'), 'the Cashier of another branch is not asked');
        $this->assertFalse($turn('cashier', 'trip completed') || $turn('cashier', 'trip rejected') || $turn('requester', 'trip ready'));
    }

    public function test_the_navigation_count_equals_the_list_and_an_unknown_record_never_allows_anything(): void
    {
        $this->world();
        foreach ($this->roster as $name => $viewer) {
            $this->assertSame(WorkItems::countMyTurn($viewer), count(WorkItems::myTurnKeys($viewer)), $name.': the count and the policy-checked keys differ');
            $this->assertSame(WorkItems::countMyTurn($viewer), WorkItems::myTurn($viewer, 500)['total'], $name.': the count and the list differ');
        }
        $this->assertFalse(WorkItems::policyAllows($this->roster['m1'], 'tiket-it', 999999));
        $this->assertFalse(WorkItems::policyAllows($this->roster['m1'], 'unknown-kind', 1));
    }

    public function test_perlu_tindakan_orders_overdue_first_then_the_nearest_departure_then_the_oldest(): void
    {
        $spv = $this->person('SUPERVISOR');
        $this->staff($spv, 'SUPERVISOR');
        $owner = $this->staff($this->person('MECHANIC'), 'MECHANIC');
        $today = now('Asia/Jakarta');
        $make = function (int $days, string $name) use ($owner, $spv, $today) {
            $trip = $this->trip($owner, ['departure' => $today->copy()->addDays($days)->toDateString(), 'return_date' => $today->copy()->addDays($days + 1)->toDateString(), 'name' => $name, 'submitted_at' => now()->subDays(5 - $days)]);
            StStep::create(['request_id' => $trip->id, 'sequence' => 1, 'role' => 'SUPERVISOR', 'user_id' => $spv->id, 'assigned_name' => $spv->name, 'status' => 'pending', 'activated_at' => now()]);

            return $trip;
        };
        $make(5, 'Jauh');
        $make(2, 'Dekat');
        $make(-1, 'Terlambat');
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $spv->teams()->attach($team);
        CaseRecord::create(['kind' => 'it', 'title' => 'Tanpa tanggal', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $spv->id, 'status' => 'open', 'stage' => 'assigned']);

        $names = collect(WorkItems::myTurn($spv)['items'])->map(fn ($row) => str_replace(' ke Muara Enim', '', $row['title']))->all();
        $this->assertSame(['Terlambat', 'Dekat', 'Jauh', 'Tanpa tanggal'], $names);
        $first = WorkItems::myTurn($spv)['items'][0];
        $this->assertSame(1, $first['overdueDays']);
        $this->assertSame('st', $first['clock']['kind']);
        $this->assertSame(-1, $first['clock']['daysToDeparture']);
    }

    public function test_everywhere_else_the_oldest_waiting_item_comes_first(): void
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $member = $this->person('IT_OFFICER', [], ['IT']);
        $newer = CaseRecord::create(['kind' => 'it', 'title' => 'Baru', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $member->id, 'status' => 'open', 'stage' => 'assigned', 'created_at' => now()->subHour()]);
        $older = CaseRecord::create(['kind' => 'finding', 'title' => 'Lama', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $member->id, 'status' => 'open', 'stage' => 'assigned', 'created_at' => now()->subDays(3)]);
        $this->assertSame(['Lama', 'Baru'], array_column(WorkItems::myTurn($member)['items'], 'title'));
        $this->assertSame([$older->id, $newer->id], collect(WorkItems::myTurn($member)['items'])->map(fn ($row) => (int) explode(':', $row['key'])[1])->all());
    }

    public function test_sedang_berjalan_lists_own_open_work_that_does_not_wait_on_the_viewer_and_stops_at_five(): void
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $reporter = $this->person('MECHANIC');
        foreach (range(1, 7) as $i) {
            CaseRecord::create(['kind' => 'it', 'title' => 'Laporan '.$i, 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'status' => 'open', 'stage' => 'in_progress', 'pic_id' => $this->person('IT_OFFICER', [], ['IT'])->id]);
        }
        CaseRecord::create(['kind' => 'it', 'title' => 'Cek hasil', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'status' => 'open', 'stage' => 'awaiting_verification']);
        CaseRecord::create(['kind' => 'it', 'title' => 'Selesai', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'status' => 'close', 'stage' => 'closed']);
        $running = WorkItems::running($reporter, 5);
        $this->assertCount(5, $running['items']);
        $this->assertSame(7, $running['total'], 'the verification waits on the reporter, so it is in Perlu tindakan; closed work is not running');
        $this->assertSame(['Cek hasil'], array_column(WorkItems::myTurn($reporter)['items'], 'title'));
        $this->assertSame('dikerjakan', $running['items'][0]['tahap']['code']);
    }

    public function test_beranda_and_its_refresh_share_one_payload_and_an_expired_session_is_refused(): void
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $member = $this->person('IT_OFFICER', [], ['IT']);
        CaseRecord::create(['kind' => 'it', 'title' => 'Perangkat', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $member->id, 'status' => 'open', 'stage' => 'assigned']);
        $this->actingAs($member)->get('/beranda')->assertOk()->assertInertia(fn (Assert $page) => $page->component('Home')
            ->where('perluTindakan.total', 1)->where('perluTindakan.items.0.title', 'Perangkat')->where('perluTindakan.items.0.myTurn', true)->where('perluTindakan.items.0.tahap.code', 'menunggu-pic')
            ->where('lead', 'other')->has('sedangBerjalan.items')->has('blokPeran.stats'));
        $this->actingAs($member)->getJson('/beranda/data')->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertJsonPath('perluTindakan.total', 1);
        auth()->logout();
        $this->getJson('/beranda/data')->assertStatus(401);
    }

    public function test_a_work_item_has_a_short_reference_and_the_canonical_address_leads_to_its_page(): void
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $member = $this->person('IT_OFFICER', [], ['IT']);
        $a = CaseRecord::create(['kind' => 'it', 'title' => 'A', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $member->id, 'status' => 'open', 'stage' => 'assigned']);
        $b = CaseRecord::create(['kind' => 'finding', 'title' => 'B', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $member->id, 'status' => 'open', 'stage' => 'assigned']);
        $c = CaseRecord::create(['kind' => 'it', 'title' => 'C', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $member->id, 'status' => 'open', 'stage' => 'assigned']);
        $month = now('Asia/Jakarta')->format('ym');
        $this->assertSame('TK-'.$month.'-0001', WorkReference::for('tiket-it', $a->id));
        $this->assertSame('TM-'.$month.'-0001', WorkReference::for('temuan', $b->id));
        $this->assertSame('TK-'.$month.'-0002', WorkReference::for('tiket-it', $c->id));
        $this->assertSame('TK-'.$month.'-0001', WorkReference::issue('tiket-it', $a->id, now()), 'asking again returns the same number');
        $this->actingAs($member)->get('/pekerjaan/TK-'.$month.'-0002')->assertRedirect('/cases/'.$c->id);
        $this->actingAs($member)->get('/pekerjaan/tk-'.$month.'-0002')->assertRedirect('/cases/'.$c->id);
        $this->actingAs($member)->get('/pekerjaan/TK-'.$month.'-0999')->assertNotFound();
    }

    public function test_kotak_masuk_moves_a_notification_out_of_perlu_tindakan_when_the_work_is_done_not_when_it_is_read(): void
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $reporter = $this->person('MECHANIC');
        $pic = $this->person('IT_OFFICER', [], ['IT']);
        $case = CaseRecord::create(['kind' => 'it', 'title' => 'Printer', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'pic_id' => $pic->id, 'status' => 'open', 'stage' => 'in_progress']);
        PortalNotification::create(['user_id' => $pic->id, 'dedupe_key' => 'case.assigned:'.$case->id.':1:'.$pic->id, 'payload' => ['title' => 'Tugas baru', 'body' => 'Printer', 'href' => '/cases/'.$case->id]]);
        PortalNotification::create(['user_id' => $pic->id, 'dedupe_key' => 'broadcast:9:'.$pic->id, 'payload' => ['title' => 'Pengumuman', 'body' => 'Libur', 'href' => '/beranda']]);
        $inbox = fn (string $tab) => $this->actingAs($pic)->get('/kotak-masuk?tab='.$tab);

        $inbox('tindakan')->assertInertia(fn (Assert $page) => $page->where('counts.tindakan', 1)->where('records.data.0.payload.title', 'Tugas baru')->where('records.data.0.type', 'tiket-it')->where('records.data.0.nomor', fn ($v) => str_starts_with($v, 'TK-')));
        PortalNotification::where('user_id', $pic->id)->update(['read_at' => now()]);
        $inbox('tindakan')->assertInertia(fn (Assert $page) => $page->where('counts.tindakan', 1)->has('records.data', 1));   // read, but the work is still the PIC's
        $case->update(['stage' => 'awaiting_verification']);
        $inbox('tindakan')->assertInertia(fn (Assert $page) => $page->where('counts.tindakan', 0)->has('records.data', 0));
        $inbox('info')->assertInertia(fn (Assert $page) => $page->has('records.data', 2));   // now both are plain information
        $this->actingAs($pic)->get('/kotak-masuk')->assertInertia(fn (Assert $page) => $page->where('tab', 'info'));   // nothing to act on: the page opens on Info
    }
}
