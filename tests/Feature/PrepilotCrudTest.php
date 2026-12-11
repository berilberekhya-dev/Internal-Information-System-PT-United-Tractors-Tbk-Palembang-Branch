<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Information;
use App\Models\Stocktake;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PrepilotCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
    }

    public function test_ga_creates_edits_deactivates_and_validates_vehicle_master_without_erasing_history(): void
    {
        $ga = User::factory()->create(['role_code' => 'GA_OFFICER', 'capabilities' => ['manage_vehicles']]);
        $holder = User::factory()->create();
        $backup = User::factory()->create();
        $d = ['plate' => 'BG CRUD UT', 'name' => 'Kendaraan fiktif', 'kind' => 'shared', 'holder_id' => null, 'approver_id' => $ga->id, 'backup_approver_id' => $backup->id, 'condition' => 'normal', 'active' => true, 'optional_equipment' => ['radio']];
        $this->actingAs($ga)->post('/admin/vehicles', $d)->assertRedirect();
        $v = Vehicle::firstOrFail();
        $this->post('/admin/vehicles', $d)->assertSessionHasErrors('plate');
        $this->patch('/admin/vehicles/'.$v->id, [...$d, 'backup_approver_id' => $ga->id])->assertSessionHasErrors('backup_approver_id');
        $this->patch('/admin/vehicles/'.$v->id, [...$d, 'kind' => 'shared', 'condition' => 'maintenance', 'active' => false])->assertRedirect();
        $this->assertFalse($v->fresh()->active);
        $this->assertNull($v->fresh()->holder_id);
        $this->assertSame($v->version + 1, $v->fresh()->version);
        $this->actingAs(User::factory()->create())->patch('/admin/vehicles/'.$v->id, $d)->assertForbidden();
    }

    public function test_it_creates_edits_ut_partner_assets_and_stocktake_targets_through_real_endpoints(): void
    {
        $it = User::factory()->create(['role_code' => 'IT_OFFICER', 'capabilities' => ['manage_assets']]);
        $staff = User::factory()->create();
        $d = ['asset_number' => 'UT-CRUD', 'serial_number' => 'SN-CRUD', 'material' => 'laptop', 'brand' => 'Fiktif', 'condition' => 'normal', 'location' => 'ADM', 'user_id' => $staff->id, 'pic_id' => $it->id];
        $this->actingAs($it)->post('/admin/assets', $d)->assertRedirect();
        $a = Asset::firstOrFail();
        $this->post('/admin/assets', $d)->assertSessionHasErrors(['asset_number', 'serial_number']);
        $this->patch('/admin/assets/'.$a->id, [...$d, 'external_name' => 'Mitra fiktif'])->assertSessionHasErrors('external_name');
        $this->patch('/admin/assets/'.$a->id, [...$d, 'user_id' => null, 'external_name' => 'Mitra fiktif', 'external_position' => 'Operator', 'external_organization' => 'Organisasi fiktif'])->assertRedirect();
        $this->assertSame('Mitra fiktif', $a->fresh()->external_name);
        $this->assertNull($a->fresh()->user_id);
        $campaign = ['title' => 'Pendataan fiktif', 'starts_on' => now('Asia/Jakarta')->toDateString(), 'ends_on' => now('Asia/Jakarta')->addDay()->toDateString(), 'asset_ids' => [$a->id]];
        $this->post('/stocktakes', $campaign)->assertRedirect();
        $s = Stocktake::firstOrFail();
        $this->post('/stocktakes', [...$campaign, 'asset_ids' => [$a->id, $a->id]])->assertSessionHasErrors('asset_ids.0');
        $this->get('/aset/stock-opname/'.$s->id)->assertOk();
        $this->post('/stocktakes/'.$s->id.'/confirm', ['asset_id' => $a->id, 'condition' => 'suboptimal', 'location' => 'Lokasi baru'])->assertRedirect();
        $snapshot = $s->targets()->firstOrFail()->snapshot;
        $this->post('/stocktakes/'.$s->id.'/confirm', ['asset_id' => $a->id, 'condition' => 'normal', 'location' => 'Ditimpa'])->assertRedirect();
        $this->assertSame($snapshot, $s->targets()->firstOrFail()->snapshot);
        $this->actingAs($staff)->post('/stocktakes/'.$s->id.'/confirm', ['asset_id' => $a->id, 'condition' => 'normal', 'location' => 'ADM'])->assertForbidden();
    }

    public function test_secretary_information_create_edit_publish_withdraw_and_read_filters(): void
    {
        $editor = User::factory()->create(['role_code' => 'SECRETARY', 'capabilities' => ['manage_information']]);
        $staff = User::factory()->create();
        $d = ['title' => 'Pengumuman fiktif', 'kind' => 'announcement', 'description' => 'Informasi untuk prepilot', 'published' => false];
        $this->actingAs($editor)->post('/information', $d)->assertRedirect();
        $i = Information::firstOrFail();
        $this->patch('/information/'.$i->id, ['published' => true, 'title' => 'Judul diperbarui'])->assertRedirect();
        $this->assertTrue($i->fresh()->published);
        $this->actingAs($staff)->get('/information?q=Judul')->assertOk();
        $this->patch('/information/'.$i->id, ['published' => false])->assertForbidden();
        $this->actingAs($editor)->patch('/information/'.$i->id, ['published' => false])->assertRedirect();
        $this->assertFalse($i->fresh()->published);
        $this->assertDatabaseCount('information', 1);
    }

    public function test_account_and_team_creation_edit_deactivation_and_reactivation_are_audited(): void
    {
        $admin = User::factory()->create(['role_code' => 'IT_OFFICER', 'capabilities' => ['manage_users']]);
        $this->actingAs($admin)->post('/admin/users', ['employee_id' => 'staff.prepilot', 'name' => 'Staff fiktif', 'password' => 'Initial-test-password', 'role_code' => 'CASHIER'])->assertRedirect();
        $u = User::where('employee_id', 'staff.prepilot')->firstOrFail();
        $this->post('/admin/teams', ['name' => 'Tim simulasi', 'code' => 'PREPILOT', 'user_ids' => [$u->id]])->assertRedirect();
        $team = Team::firstOrFail();
        $this->post('/admin/teams', ['id' => $team->id, 'name' => 'Nama diperbarui', 'code' => 'PREPILOT', 'user_ids' => [$u->id, $admin->id]])->assertRedirect();
        $this->assertSame(2, $team->users()->count());
        $d = ['name' => 'Staff fiktif', 'role_code' => 'AR_OFFICER', 'active' => false, 'capabilities' => [], 'deactivation_reason' => 'Skenario penonaktifan', 'acknowledge_impact' => true];
        $this->patch('/admin/users/'.$u->id, $d)->assertRedirect();
        $this->assertFalse($u->fresh()->active);
        $this->patch('/admin/users/'.$u->id, [...$d, 'active' => true])->assertRedirect();
        $this->assertTrue($u->fresh()->active);
        $this->assertDatabaseHas('audit_events', ['action' => 'user.updated', 'subject_id' => $u->id]);
    }
}
