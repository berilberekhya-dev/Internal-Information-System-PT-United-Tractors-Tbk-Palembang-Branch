<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\CaseService;
use App\Services\VehicleService;
use App\Support\InspectionCatalog;
use App\Support\Organization;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AdmScenarioTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
    }

    public static function roles(): array
    {
        $result = [];
        foreach (Organization::ROLES as $code => [$name,$dept]) {
            if ($dept === 'ADM') {
                $result[$code] = [$code];
            }
        }

        return $result;
    }

    private function actor(string $role): User
    {
        return User::factory()->create(['role_code' => $role, 'department' => 'ADM', 'capabilities' => match ($role) {
            'IT_OFFICER' => ['manage_users', 'manage_assets'], 'GA_OFFICER' => ['manage_vehicles'], 'SECRETARY' => ['manage_information', 'manage_letters'], 'SECURITY' => ['view_security'], default => []
        }]);
    }

    private function photos(): array
    {
        return [UploadedFile::fake()->image('proof.png')];
    }

    private function vehicleData(Vehicle $v): array
    {
        $kind = InspectionCatalog::kind($v);
        $answers = [];
        foreach (InspectionCatalog::fields($kind, $v) as $f) {
            $answers[$f['key']] = $f['optional'] ? 'na' : 'ok';
        }

        return ['vehicle_id' => $v->id, 'submission_key' => (string) Str::uuid(), 'purpose' => 'Simulasi pemakaian ADM', 'snapshot_version' => $v->version, 'inspection_kind' => $kind, 'inspection_metadata' => ['odometer' => 1000, 'last_service_odometer' => 500, 'notes' => 'Data fiktif'], 'answers' => $answers, 'fitness' => ['rest' => 'gt6', 'no_drowsy_medication' => true, 'no_concentration_issue' => true, 'healthy' => true, 'driver_ready' => true, 'counselling_confirmed' => false], 'conclusion' => 'fit', 'consent' => ['unit' => true, 'fitness' => true, 'risk' => true]];
    }

    #[DataProvider('roles')]
    public function test_each_adm_role_shared_personal_pages_and_management_boundaries(string $role): void
    {
        $u = $this->actor($role);
        $this->actingAs($u);
        foreach (['/home', '/services', '/settings', '/profile', '/vehicles', '/cases?kind=it&scope=mine', '/cases?kind=finding&scope=mine', '/assets?scope=mine', '/stocktakes', '/information', '/showcase', '/feedback', '/feedback/create', '/notification-center', '/drafts'] as $url) {
            $this->get($url)->assertOk();
        }
        foreach (['/admin/users' => 'manage_users', '/admin/vehicles' => 'manage_vehicles', '/security/vehicles' => 'view_security'] as $url => $cap) {
            $this->get($url)->assertStatus($u->hasCapability($cap) || ($url === '/security/vehicles' && $u->isHead()) ? 200 : 403);
        }
        $this->get('/adm/dashboard')->assertStatus($role === 'ADH' ? 200 : 403);
        $this->get('/departments/Sparepart')->assertStatus($role === 'ADH' ? 200 : 403);
        $this->get('/letters')->assertOk();
        $this->get('/feedback/export?format=md')->assertForbidden();
    }

    #[DataProvider('roles')]
    public function test_each_adm_role_full_shared_vehicle_approval_quick_and_private_evidence(string $role): void
    {
        $u = $this->actor($role);
        $approver = User::factory()->create(['role_code' => 'ADH', 'department' => 'ADM']);
        $v = Vehicle::create(['plate' => 'BG TEST UT', 'name' => 'Unit fiktif', 'kind' => 'shared', 'approver_id' => $approver->id, 'optional_equipment' => []]);
        $s = app(VehicleService::class);
        $r = $s->submit($u, $this->vehicleData($v), $this->photos());
        $this->assertSame('pending', $r->status);
        $this->assertNull($v->fresh()->current_borrower_id);
        $s->decide($approver, $r, true, null);
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        $this->actingAs($u)->get('/vehicle-requests/'.$r->id)->assertOk();
        $this->get('/attachments/'.$r->attachments()->firstOrFail()->id)->assertOk();
        $outsider = User::factory()->create();
        $this->actingAs($outsider)->get('/attachments/'.$r->attachments()->firstOrFail()->id)->assertForbidden();
        $quick = $s->submit($u, $this->vehicleData($v->fresh()), $this->photos());
        $this->assertSame('quick', $quick->inspection_kind);
        $this->assertSame('approved', $r->fresh()->status);
    }

    #[DataProvider('roles')]
    public function test_each_adm_role_holder_is_outside_portal_scope(string $role): void
    {
        $u = $this->actor($role);
        $a = User::factory()->create();
        $v = Vehicle::create(['plate' => 'BG OFF UT', 'name' => 'Dinas fiktif', 'kind' => 'official', 'holder_id' => $u->id, 'approver_id' => $a->id, 'optional_equipment' => []])->fresh();
        $this->actingAs($u)->get('/vehicles/'.$v->id.'/request')->assertStatus(410);
        $this->post('/vehicle-requests', [...$this->vehicleData($v), 'photos' => $this->photos()])->assertStatus(410);
        $this->assertNull($v->fresh()->current_borrower_id);
    }

    #[DataProvider('roles')]
    public function test_each_adm_role_it_report_resolve_without_photo_reject_then_accept(string $role): void
    {
        $u = $this->actor($role);
        $pic = User::factory()->create(['role_code' => 'IT_OFFICER', 'department' => 'ADM']);
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $team->users()->attach($pic);
        $this->actingAs($u)->post('/cases', ['kind' => 'it', 'title' => 'Tiket simulasi '.$role, 'description' => 'Perangkat bermasalah saat simulasi', 'device_type' => 'other', 'device_type_other' => 'Perangkat uji', 'location' => 'ADM'])->assertRedirect();
        $c = CaseRecord::firstOrFail();
        $s = app(CaseService::class);
        $s->assign($pic, $c, $pic->id);
        $s->resolve($pic, $c->fresh(), 'Pekerjaan tahap pertama selesai', []);
        $this->assertSame('open', $c->fresh()->status);
        $s->verify($u, $c->fresh(), false, 'Masih ditemukan kendala');
        $this->assertSame('in_progress', $c->fresh()->stage);
        $s->resolve($pic, $c->fresh(), 'Perbaikan tahap kedua selesai', []);
        $s->verify($u, $c->fresh(), true, null);
        $this->assertSame('close', $c->fresh()->status);
        $this->assertSame(2, $c->events()->where('action', 'resolved')->count());
    }

    #[DataProvider('roles')]
    public function test_each_adm_role_finding_and_asset_claim_are_available_without_admin_privilege(string $role): void
    {
        $u = $this->actor($role);
        $pic = User::factory()->create();
        $team = Team::create(['code' => 'GA', 'name' => 'GA']);
        $team->users()->attach($pic);
        $s = app(CaseService::class);
        $c = $s->create($u, ['kind' => 'finding', 'team_id' => $team->id, 'title' => 'Temuan simulasi', 'description' => 'Temuan fiktif untuk simulasi', 'location' => 'ADM'], $this->photos());
        $s->assign($pic, $c, $pic->id);
        $s->resolve($pic, $c->fresh(), 'Temuan telah ditangani', $this->photos());
        $s->verify($u, $c->fresh(), true, null);
        $this->assertSame('close', $c->fresh()->status);
        $a = Asset::create(['asset_number' => 'ADM-1', 'serial_number' => 'SN-1', 'material' => 'laptop', 'brand' => 'Fiktif', 'condition' => 'normal', 'location' => 'ADM', 'pic_id' => $pic->id]);
        $this->actingAs($u)->post('/asset-claims', ['asset_number' => $a->asset_number, 'serial_number' => $a->serial_number])->assertRedirect();
        $this->assertSame($u->id, $a->fresh()->user_id);
    }
}
