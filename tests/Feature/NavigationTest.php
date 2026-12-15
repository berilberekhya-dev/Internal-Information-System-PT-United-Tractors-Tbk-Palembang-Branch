<?php

namespace Tests\Feature;

use App\Models\AssetClaim;
use App\Models\CaseRecord;
use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\StStep;
use App\Models\Team;
use App\Models\User;
use App\Services\WorkCounts;
use App\Support\PortalNav;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class NavigationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function person(string $role, array $capabilities = [], array $teams = []): User
    {
        $user = User::factory()->create(['role_code' => $role, 'department' => 'ADM', 'capabilities' => $capabilities, 'active' => true]);
        foreach ($teams as $code) {
            Team::firstOrCreate(['code' => $code], ['name' => $code])->users()->attach($user);
        }

        return $user;
    }

    private function keys(User $user, string $path = 'beranda', ?string $duty = null): array
    {
        return array_column(PortalNav::for($user, $path, false, $duty)['primary'], 'key');
    }

    public function test_each_role_gets_exactly_the_destinations_of_the_plan_table(): void
    {
        $this->assertSame(['beranda', 'pekerjaan', 'layanan', 'kotak', 'lainnya'], $this->keys($this->person('MECHANIC')));
        $this->assertSame(['beranda', 'pekerjaan', 'aset', 'layanan', 'kotak'], $this->keys($this->person('IT_OFFICER', ['manage_assets'], ['IT'])));
        $this->assertSame(['beranda', 'pekerjaan', 'kendaraan', 'layanan', 'kotak'], $this->keys($this->person('GA_OFFICER', ['manage_vehicles'], ['GA'])));
        $this->assertSame(['beranda', 'pekerjaan', 'layanan', 'kotak', 'lainnya'], $this->keys($this->person('GA_MAINTENANCE', [], ['GA'])), 'Kendaraan only with the grant');
        $this->assertSame(['beranda', 'surat', 'pekerjaan', 'layanan', 'kotak'], $this->keys($this->person('SECRETARY')));
        $this->assertSame(['beranda', 'bukti-transfer', 'pekerjaan', 'layanan', 'kotak'], $this->keys($this->person('AR_OFFICER')));
        $this->assertSame(['beranda', 'surat-tugas', 'pekerjaan', 'layanan', 'kotak'], $this->keys($this->person('CASHIER'), 'beranda', 'CASHIER'));
        $this->assertSame(['beranda', 'dasbor', 'pekerjaan', 'surat', 'kotak'], $this->keys($this->person('ADH')));
        $this->assertSame(['beranda', 'kelola', 'feedback', 'pekerjaan', 'kotak'], $this->keys($this->person('SUPERADMIN')));
        $this->assertSame(['beranda', 'status', 'kotak'], $this->keys($this->person('SECURITY', ['view_security'])));
    }

    public function test_a_job_title_alone_adds_no_destination_and_never_more_than_five(): void
    {
        $head = $this->person('SDH');
        $this->assertSame(['beranda', 'pekerjaan', 'layanan', 'kotak', 'lainnya'], $this->keys($head), 'a department head without a grant gets the default row');
        foreach (['MECHANIC', 'IT_OFFICER', 'GA_OFFICER', 'SECRETARY', 'CASHIER', 'ADH', 'SUPERADMIN', 'BM'] as $role) {
            $this->assertLessThanOrEqual(5, count($this->keys($this->person($role, ['manage_users', 'manage_assets', 'manage_vehicles', 'manage_information', 'view_security']))));
        }
        $links = collect(PortalNav::for($head, 'beranda')['more'])->flatMap(fn ($group) => array_column($group['items'], 'href'));
        $this->assertNotContains('/kelola/akun', $links, 'Kelola needs the capability');
    }

    public function test_the_server_marks_the_current_destination_by_the_most_specific_path(): void
    {
        $user = $this->person('MECHANIC');
        $current = fn (string $path) => collect(PortalNav::for($user, $path)['primary'])->firstWhere('current', true)['key'] ?? null;
        $this->assertSame('beranda', $current('beranda'));
        $this->assertSame('pekerjaan', $current('cases/12'));
        $this->assertSame('layanan', $current('cases/create'));
        $this->assertSame('kotak', $current('kotak-masuk'));
        $this->assertNull($current('profile'));
    }

    public function test_shared_props_carry_the_navigation_and_both_counts(): void
    {
        $user = $this->person('MECHANIC');
        $this->actingAs($user)->get('/beranda')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('nav.primary.0.key', 'beranda')->where('nav.primary.0.current', true)->where('nav.primary.0.href', '/beranda')
            ->where('counts.beranda', 0)->where('counts.kotakMasuk', 0));
    }

    public function test_the_beranda_count_is_the_number_of_items_on_the_viewers_turn_for_three_roles(): void
    {
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $reporter = $this->person('MECHANIC');
        $it = $this->person('IT_OFFICER', ['manage_assets'], ['IT']);
        $case = fn (array $x) => CaseRecord::create(['kind' => 'it', 'title' => 't', 'description' => 'd', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'status' => 'open', ...$x]);
        $case(['stage' => 'awaiting_verification']);                                  // the reporter's turn
        $case(['stage' => 'assigned']);                                              // the team's turn: no PIC yet
        $case(['stage' => 'in_progress', 'pic_id' => $it->id]);                      // the PIC's turn
        $case(['stage' => 'in_progress', 'pic_id' => $reporter->id]);                // someone else's work: not the IT officer's turn
        AssetClaim::create(['user_id' => $reporter->id, 'asset_number' => 'A-1', 'serial_number' => 'S-1']);   // manage_assets: verify the claim
        $this->assertSame(1, WorkCounts::myTurn($reporter), 'the reporter waits only for one verification');
        $this->assertSame(3, WorkCounts::myTurn($it), 'unassigned team item, own task, asset claim');

        // An approver and the Cashier: Surat Tugas counts only the step that is pending for them, and the Cashier's ready work.
        $spv = $this->person('SUPERVISOR');
        $cashier = $this->person('CASHIER');
        foreach ([[$spv, 'SUPERVISOR'], [$cashier, 'CASHIER']] as [$user, $duty]) {
            StPerson::create(['user_id' => $user->id, 'name' => $user->name, 'email' => $user->employee_id.'@example.test', 'nrp' => $user->employee_id, 'branch' => 'QA', 'department' => 'Service', 'duty' => $duty]);
        }
        $request = StRequest::create(['reference' => 'ST-TEST-1', 'person_id' => StPerson::first()->id, 'submission_key' => (string) Str::uuid(), 'branch' => 'QA', 'nrp' => 'X1', 'name' => 'Pemohon', 'email' => 'pemohon@example.test', 'department' => 'Service', 'classification' => 'Mekanik', 'destination' => 'Muara Enim', 'departure' => '2026-12-20', 'return_date' => '2026-12-21', 'purpose' => 'Uji', 'advance' => 0, 'rough' => false, 'expenses' => [], 'approval' => 'pending', 'execution' => 'not_ready', 'submitted_at' => now()]);
        StStep::create(['request_id' => $request->id, 'sequence' => 1, 'role' => 'SUPERVISOR', 'user_id' => $spv->id, 'assigned_name' => $spv->name, 'status' => 'pending', 'activated_at' => now()]);
        $this->assertSame(1, WorkCounts::myTurn($spv));
        $this->assertSame(0, WorkCounts::myTurn($cashier), 'the Cashier has nothing to do before final approval');
        $request->update(['approval' => 'approved', 'execution' => 'ready']);
        $this->assertSame(1, WorkCounts::myTurn($cashier));
    }

    public function test_kotak_masuk_count_is_the_unread_notifications_of_the_viewer(): void
    {
        $user = $this->person('MECHANIC');
        PortalNotification::create(['user_id' => $user->id, 'dedupe_key' => 'a', 'payload' => ['title' => 'a', 'body' => 'b', 'href' => '/beranda']]);
        PortalNotification::create(['user_id' => $user->id, 'dedupe_key' => 'b', 'payload' => ['title' => 'a', 'body' => 'b', 'href' => '/beranda'], 'read_at' => now()]);
        $this->assertSame(1, WorkCounts::for($user)['kotakMasuk']);
        $this->actingAs($user)->getJson('/notifications?per_page=10')->assertOk()->assertJsonPath('counts.kotakMasuk', 1);
    }
}
