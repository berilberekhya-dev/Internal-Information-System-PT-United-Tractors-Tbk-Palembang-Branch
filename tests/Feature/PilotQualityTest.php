<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\AssetClaim;
use App\Models\CaseRecord;
use App\Models\PortalNotification;
use App\Models\Stocktake;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\OperationalDiagnostics;
use App\Services\WorkReference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PilotQualityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Storage::fake('local');
    }

    public function test_older_unread_notifications_are_reachable_and_preview_count_is_global(): void
    {
        $u = User::factory()->create();
        $other = User::factory()->create();
        for ($i = 0; $i < 61; $i++) {
            PortalNotification::create(['user_id' => $u->id, 'dedupe_key' => 'pq:'.$i, 'payload' => ['title' => 'Notice '.$i, 'body' => 'Message', 'href' => '/home'], 'read_at' => $i === 0 ? null : now()]);
        }
        PortalNotification::create(['user_id' => $other->id, 'dedupe_key' => 'other', 'payload' => ['title' => 'Private', 'body' => 'Private', 'href' => '/home']]);
        $this->actingAs($u)->getJson('/notifications?per_page=10')->assertOk()->assertJsonCount(10, 'items')->assertJsonPath('count', 1)->assertJsonPath('pagination.total', 61);
        $this->getJson('/notifications?per_page=25&page=3')->assertJsonCount(11, 'items')->assertJsonPath('items.10.payload.title', 'Notice 0');
        $this->get('/kotak-masuk?unread=1')->assertInertia(fn (Assert $p) => $p->where('records.total', 1)->where('records.data.0.payload.title', 'Notice 0'));
    }

    public function test_allocation_history_and_asset_search_are_paginated_and_permission_scoped(): void
    {
        $it = User::factory()->create(['capabilities' => ['manage_assets']]);
        $staff = User::factory()->create();
        for ($i = 0; $i < 61; $i++) {
            AssetClaim::create(['user_id' => $it->id, 'asset_number' => 'PQ-'.$i, 'serial_number' => 'SN-'.$i]);
        }
        $asset = Asset::create(['asset_number' => 'SEARCH-PQ', 'serial_number' => 'SERIAL-PQ', 'material' => 'laptop', 'brand' => 'Device', 'condition' => 'normal', 'location' => 'Palembang', 'pic_id' => $it->id, 'user_id' => $staff->id]);
        $this->actingAs($it)->get('/aset?scope=manage&claims_page=3')->assertInertia(fn (Assert $p) => $p->where('claimsPage.total', 61)->has('claims', 11));
        $this->get('/aset?scope=manage&q=SERIAL-PQ')->assertInertia(fn (Assert $p) => $p->where('assets.total', 1)->where('assets.data.0.id', $asset->id));
        $this->actingAs($staff)->get('/aset?scope=mine')->assertInertia(fn (Assert $p) => $p->where('claimsPage.total', 0)->where('assets.total', 1));
        $this->get('/aset?scope=manage')->assertForbidden();
    }

    public function test_stocktake_sql_scope_keeps_personal_denominators_and_detail_pages_bounded(): void
    {
        $it = User::factory()->create(['capabilities' => ['manage_assets']]);
        $staff = User::factory()->create();
        $c = Stocktake::create(['title' => 'PQ campaign', 'starts_on' => now()->toDateString(), 'ends_on' => now()->addDay()->toDateString(), 'created_by' => $it->id]);
        for ($i = 0; $i < 31; $i++) {
            $a = Asset::create(['asset_number' => 'PQ-ST-'.$i, 'serial_number' => 'PQ-SN-'.$i, 'material' => 'laptop', 'brand' => 'Device', 'condition' => 'normal', 'location' => 'Palembang', 'pic_id' => $it->id, 'user_id' => $i < 2 ? $staff->id : null]);
            $c->targets()->create(['asset_id' => $a->id, 'confirmed_at' => $i === 0 ? now() : null]);
        }
        $this->actingAs($staff)->get('/aset/stock-opname')->assertInertia(fn (Assert $p) => $p->where('campaigns.0.targets_count', 2)->where('campaigns.0.confirmed_count', 1)->missing('campaigns.0.targets'));
        $this->get('/aset/stock-opname/'.$c->id)->assertInertia(fn (Assert $p) => $p->where('targets.total', 2)->where('campaign.targets_count', 2));
        $this->actingAs($it)->get('/aset/stock-opname/'.$c->id)->assertInertia(fn (Assert $p) => $p->where('targets.total', 31)->has('targets.data', 25)->where('campaign.targets_count', 31));
        $this->get('/aset/stock-opname/'.$c->id.'?confirmation=pending')->assertInertia(fn (Assert $p) => $p->where('targets.total', 30)->where('campaign.targets_count', 31));
    }

    public function test_home_pic_action_count_excludes_work_awaiting_reporter_verification(): void
    {
        $u = User::factory()->create();
        $reporter = User::factory()->create();
        $team = Team::create(['code' => 'PQ', 'name' => 'PQ team']);
        $team->users()->attach($u);
        foreach (['in_progress', 'awaiting_verification'] as $stage) {
            CaseRecord::create(['kind' => 'it', 'title' => $stage, 'description' => 'Test', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'pic_id' => $u->id, 'status' => 'open', 'stage' => $stage]);
        }
        $this->actingAs($u)->get('/beranda')->assertInertia(fn (Assert $p) => $p->where('perluTindakan.total', 1)->where('perluTindakan.items.0.title', 'in_progress')->where('perluTindakan.items.0.tahap.code', 'dikerjakan'));
        $this->get('/cases?kind=all&scope=team&assigned=me&actionable=1&sort=oldest')->assertInertia(fn (Assert $p) => $p->where('records.total', 1)->where('records.data.0.stage', 'in_progress'));
    }

    public function test_home_lists_actual_action_items_oldest_first_and_my_requests_with_who_it_waits_on(): void
    {
        $u = User::factory()->create();
        $reporter = User::factory()->create();
        $team = Team::create(['code' => 'PQH', 'name' => 'PQ home']);
        $team->users()->attach($u);
        $newer = CaseRecord::create(['kind' => 'it', 'title' => 'Newer task', 'description' => 'Test', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'pic_id' => $u->id, 'status' => 'open', 'stage' => 'in_progress']);
        $older = CaseRecord::create(['kind' => 'finding', 'title' => 'Older unassigned', 'description' => 'Test', 'team_id' => $team->id, 'reporter_id' => $reporter->id, 'status' => 'open', 'stage' => 'assigned']);
        $older->forceFill(['created_at' => now()->subDays(5)])->save();
        $mine = CaseRecord::create(['kind' => 'it', 'title' => 'My ticket', 'description' => 'Test', 'team_id' => $team->id, 'reporter_id' => $u->id, 'pic_id' => $reporter->id, 'status' => 'open', 'stage' => 'in_progress']);
        $this->actingAs($u)->get('/beranda')->assertInertia(fn (Assert $p) => $p
            ->where('perluTindakan.items.0.key', 'temuan:'.$older->id)->where('perluTindakan.items.0.tahap.code', 'menunggu-pic')->where('perluTindakan.items.0.holder.name', 'PQ home')
            ->where('perluTindakan.items.1.key', 'tiket-it:'.$newer->id)->where('perluTindakan.items.1.href', '/pekerjaan/'.WorkReference::for('tiket-it', $newer->id))
            ->where('sedangBerjalan.items.0.key', 'tiket-it:'.$mine->id)->where('sedangBerjalan.items.0.tahap.code', 'dikerjakan')->where('sedangBerjalan.items.0.holder.name', $reporter->name));
        // Queues read oldest first by default; the reporter's own list stays newest first.
        $this->get('/cases?kind=all&scope=team')->assertInertia(fn (Assert $p) => $p->where('records.data.0.id', $older->id));
    }

    public function test_readiness_lists_only_capability_groups_and_never_changes_responsibility(): void
    {
        $ga = User::factory()->create(['capabilities' => ['manage_vehicles']]);
        $inactive = User::factory()->create(['active' => false]);
        $v = Vehicle::create(['plate' => 'PQ-READY', 'name' => 'Vehicle', 'kind' => 'shared', 'holder_id' => null, 'approver_id' => $ga->id, 'current_borrower_id' => $inactive->id, 'optional_equipment' => []]);
        $this->actingAs($ga)->get('/kelola/kesiapan-data')->assertInertia(fn (Assert $p) => $p->has('groups.vehicles')->missing('groups.accounts')->missing('groups.assets')->where('groups.vehicles.total', 1));
        $this->assertSame($inactive->id, $v->fresh()->current_borrower_id);
        $this->actingAs(User::factory()->create())->get('/kelola/kesiapan-data')->assertForbidden();
    }

    public function test_diagnostics_detects_stopped_worker_scheduler_stale_backup_and_failed_jobs(): void
    {
        $path = Storage::disk('local')->path('backup-status.json');
        config(['portal.backup_status_path' => $path, 'portal.minimum_free_bytes' => 0]);
        file_put_contents($path, json_encode(['status' => 'verified', 'verified_at' => now()->toIso8601String()]));
        DB::table('operational_heartbeats')->insert([['name' => 'scheduler', 'seen_at' => now()], ['name' => 'worker', 'seen_at' => now()]]);
        $d = app(OperationalDiagnostics::class);
        $report = $d->report();
        $this->assertSame('ok', $report['status'], json_encode($report));
        DB::table('operational_heartbeats')->where('name', 'worker')->update(['seen_at' => now()->subMinutes(4)]);
        $this->assertFalse($d->report()['checks']['worker']['ok']);
        DB::table('operational_heartbeats')->where('name', 'scheduler')->delete();
        $this->assertFalse($d->report()['checks']['scheduler']['ok']);
        file_put_contents($path, json_encode(['status' => 'verified', 'verified_at' => now()->subDays(2)->toIso8601String()]));
        $this->assertFalse($d->report()['checks']['backup']['ok']);
        DB::table('failed_jobs')->insert(['uuid' => 'pq-failed', 'connection' => 'database', 'queue' => 'default', 'payload' => '{}', 'exception' => 'Controlled test']);
        $this->assertFalse($d->report()['checks']['failed_jobs']['ok']);
        $this->artisan('portal:diagnose', ['--json' => true])->assertExitCode(1);
    }
}
