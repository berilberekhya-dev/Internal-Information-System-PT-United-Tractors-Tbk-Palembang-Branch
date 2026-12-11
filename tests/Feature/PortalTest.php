<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\AuditEvent;
use App\Models\CaseRecord;
use App\Models\Information;
use App\Models\NotificationOutbox;
use App\Models\PortalNotification;
use App\Models\StocktakeTarget;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\AssetService;
use App\Services\CaseService;
use App\Services\EventService;
use App\Services\VehicleService;
use App\Support\InspectionCatalog;
use App\Support\Organization;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PortalTest extends TestCase
{
    use RefreshDatabase;

    protected User $approver;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
        $this->approver = User::factory()->create(['role_code' => 'ADH', 'department' => 'ADM']);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function user(array $data = []): User
    {
        return User::factory()->create($data);
    }

    private function vehicle(?User $holder = null): Vehicle
    {
        return Vehicle::create(['plate' => 'TEST-'.Str::random(7), 'name' => 'Unit pengujian', 'kind' => $holder ? 'official' : 'shared', 'holder_id' => $holder?->id, 'approver_id' => $this->approver->id, 'optional_equipment' => []]);
    }

    private function data(Vehicle $v): array
    {
        $kind = InspectionCatalog::kind($v);
        $answers = [];
        foreach (InspectionCatalog::fields($kind, $v) as $f) {
            $answers[$f['key']] = $f['optional'] ? 'na' : 'ok';
        }

        return ['vehicle_id' => $v->id, 'submission_key' => Str::uuid()->toString(), 'purpose' => 'Penggunaan untuk pengujian', 'snapshot_version' => $v->version, 'inspection_kind' => $kind, 'inspection_metadata' => ['odometer' => 1000, 'last_service_odometer' => 500, 'notes' => 'Data contoh/pengujian'], 'answers' => $answers, 'fitness' => ['rest' => 'gt6', 'no_drowsy_medication' => true, 'no_concentration_issue' => true, 'healthy' => true, 'driver_ready' => true], 'conclusion' => 'fit', 'consent' => ['unit' => true, 'fitness' => true, 'risk' => true]];
    }

    private function photos(): array
    {
        return [UploadedFile::fake()->image('kondisi.jpg')];
    }

    private function submit(User $u, Vehicle $v): VehicleRequest
    {
        return app(VehicleService::class)->submit($u, $this->data($v), $this->photos());
    }

    public function test_english_vehicle_submission_accepts_stable_consent_keys_and_rejects_translated_keys(): void
    {
        $borrower = $this->user(['locale' => 'en']);
        $vehicle = $this->vehicle()->fresh();
        $data = [...$this->data($vehicle), 'consent_locale' => 'en', 'photos' => $this->photos()];
        $this->actingAs($borrower)->post('/vehicle-requests', $data)->assertRedirect()->assertSessionHasNoErrors();
        $record = VehicleRequest::where('submission_key', $data['submission_key'])->firstOrFail();
        $this->assertSame('pending', $record->status);
        $this->assertSame('en', $record->consent['locale']);
        $this->assertTrue($record->consent['checks']['unit']);
        $this->assertStringStartsWith('I truthfully declare', $record->consent['unit']);

        $invalid = [...$this->data($vehicle), 'consent_locale' => 'en', 'photos' => $this->photos(), 'consent' => ['Unit' => true, 'fitness' => true, 'risk' => true]];
        $this->post('/vehicle-requests', $invalid)->assertSessionHasErrors('action');
        $this->assertDatabaseMissing('vehicle_requests', ['submission_key' => $invalid['submission_key']]);
    }

    private function team(User $u, string $code = 'GA'): Team
    {
        $t = Team::create(['name' => $code.' '.Str::random(3), 'code' => $code]);
        $t->users()->attach($u);

        return $t;
    }

    private function finding(User $reporter, Team $team, string $kind = 'finding'): CaseRecord
    {
        return app(CaseService::class)->create($reporter, ['kind' => $kind, 'team_id' => $team->id, 'title' => 'Laporan pengujian', 'description' => 'Temuan untuk pengujian verifikasi', 'location' => 'Lokasi pengujian'], $this->photos());
    }

    private function asset(User $pic, ?User $user = null, array $data = []): Asset
    {
        return Asset::create([...['asset_number' => 'TEST-ASSET-'.Str::random(6), 'serial_number' => 'TEST-SN-'.Str::random(8), 'material' => 'laptop', 'brand' => 'Perangkat test', 'condition' => 'normal', 'location' => 'Lokasi test', 'pic_id' => $pic->id, 'user_id' => $user?->id], ...$data]);
    }

    public function test_english_consent_snapshot_stays_exact_after_approval_and_language_change(): void
    {
        $borrower = $this->user(['locale' => 'en']);
        $vehicle = $this->vehicle();
        $data = $this->data($vehicle);
        $data['consent_locale'] = 'en';
        $request = app(VehicleService::class)->submit($borrower, $data, $this->photos());
        $this->assertSame('p2h-v2', $request->consent['version']);
        $this->assertSame('en', $request->consent['locale']);
        $this->assertStringStartsWith('I truthfully declare', $request->consent['unit']);
        app(VehicleService::class)->decide($this->approver, $request, true, null);
        $snapshot = $request->fresh()->consent;
        $borrower->update(['locale' => 'id']);
        $this->assertSame($snapshot, $request->fresh()->consent);
    }

    public function test_all_23_roles_can_login_and_public_content_requires_login(): void
    {
        $this->assertCount(23, Organization::ROLES);
        $this->get('/beranda')->assertRedirect('/masuk');
        foreach (Organization::ROLES as $code => [$name,$dept]) {
            $u = $this->user(['role_code' => $code, 'department' => $dept]);
            $this->post('/login', ['employee_id' => $u->employee_id, 'password' => 'Test-only-password!'])->assertRedirect('/beranda');
            $this->assertAuthenticatedAs($u);
            $this->post('/logout')->assertRedirect('/masuk');
        }
    }

    public function test_inactive_account_and_initial_password_guard(): void
    {
        $u = $this->user(['active' => false]);
        $this->post('/login', ['employee_id' => $u->employee_id, 'password' => 'Test-only-password!'])->assertSessionHasErrors('employee_id');
        $u->update(['active' => true, 'must_change_password' => true]);
        $this->actingAs($u)->get('/beranda')->assertRedirect('/profile');
        $this->get('/profile')->assertOk();
        $this->put('/profile/password', ['current_password' => 'Test-only-password!', 'password' => 'A-new-test-password!', 'password_confirmation' => 'A-new-test-password!'])->assertRedirect('/beranda');
        $this->assertFalse($u->fresh()->must_change_password);
        $u->update(['active' => false]);
        $this->get('/beranda')->assertRedirect('/masuk');
    }

    public function test_staff_cannot_enter_other_department_or_admin_and_head_is_read_only(): void
    {
        $u = $this->user();
        $this->actingAs($u)->get('/departments/ADM')->assertForbidden();
        $this->get('/kelola/akun')->assertForbidden();
        $this->actingAs($this->approver)->get('/departments/Service')->assertOk();
        $this->post('/admin/assets', [])->assertForbidden();
    }

    public function test_shared_vehicle_needs_photo_consent_and_explicit_approval(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $d = $this->data($v);
        $d['consent']['risk'] = false;
        try {
            app(VehicleService::class)->submit($u, $d, $this->photos());
            $this->fail('Missing consent accepted');
        } catch (ValidationException) {
        }
        try {
            app(VehicleService::class)->submit($u, $this->data($v), []);
            $this->fail('Missing photo accepted');
        } catch (ValidationException) {
        }
        $this->assertSame(0, VehicleRequest::count());
        $r = $this->submit($u, $v);
        $this->assertSame('pending', $r->status);
        $this->assertNull($v->fresh()->current_borrower_id);
        app(VehicleService::class)->decide($this->approver, $r, true, null);
        $this->assertSame($this->approver->id, $r->fresh()->decided_by);
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        $this->assertSame(InspectionCatalog::day(), $v->fresh()->valid_p2h_on->format('Y-m-d'));
    }

    public function test_pending_and_rejected_p2h_do_not_unlock_quick_check(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $r = $this->submit($u, $v);
        $this->assertSame('full', InspectionCatalog::kind($v->fresh()));
        $this->assertNull($v->fresh()->current_borrower_id);
        app(VehicleService::class)->decide($this->approver, $r, false, 'Tidak disetujui untuk test');
        $this->assertSame('full', InspectionCatalog::kind($v->fresh()));
        $this->assertNull($v->fresh()->valid_p2h_on);
    }

    public function test_approval_unlocks_three_item_quick_and_moves_borrower_only_at_next_approval(): void
    {
        $u = $this->user();
        $next = $this->user();
        $v = $this->vehicle();
        $r = $this->submit($u, $v);
        app(VehicleService::class)->decide($this->approver, $r, true, null);
        $v->refresh();
        $this->assertSame($u->id, $v->current_borrower_id);
        $r2 = $this->submit($next, $v);
        $this->assertSame('quick', $r2->inspection_kind);
        $this->assertSame(['body', 'panel', 'documents'], array_keys($r2->answers));
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        app(VehicleService::class)->decide($this->approver, $r2, true, null);
        $this->assertSame($next->id, $v->fresh()->current_borrower_id);
        $this->assertSame('approved', $r->fresh()->status);
    }

    public function test_duplicate_submission_and_approval_are_idempotent(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $data = $this->data($v);
        $s = app(VehicleService::class);
        $a = $s->submit($u, $data, $this->photos());
        $b = $s->submit($u, $data, $this->photos());
        $this->assertSame($a->id, $b->id);
        $s->decide($this->approver, $a, true, null);
        $version = $v->fresh()->version;
        $s->decide($this->approver, $a, true, null);
        $this->assertSame($version, $v->fresh()->version);
        $this->assertSame(1, AuditEvent::where('action', 'vehicle.approved')->count());
    }

    public function test_another_pending_request_is_stale_after_approval(): void
    {
        $v = $this->vehicle();
        $a = $this->submit($this->user(), $v);
        $b = $this->submit($this->user(), $v);
        app(VehicleService::class)->decide($this->approver, $a, true, null);
        $this->assertSame('stale', $b->fresh()->status);
        try {
            app(VehicleService::class)->decide($this->approver, $b, true, null);
            $this->fail('Stale approved');
        } catch (ValidationException) {
        }
        $this->assertSame($a->user_id, $v->fresh()->current_borrower_id);
    }

    public function test_holder_cannot_create_automatic_or_nonholder_requests(): void
    {
        $holder = $this->user();
        $v = $this->vehicle($holder)->fresh();
        foreach ([$holder, $this->user()] as $u) {
            $this->actingAs($u)->post('/vehicle-requests', [...$this->data($v), 'photos' => $this->photos()])->assertStatus(410);
        }
        $this->assertSame(0, VehicleRequest::count());
        $this->assertNull($v->fresh()->current_borrower_id);
    }

    public function test_midnight_requires_fresh_inspection_and_keeps_old_evidence(): void
    {
        Carbon::setTestNow('2026-10-01T16:59:00Z');
        $u = $this->user();
        $v = $this->vehicle();
        $r = $this->submit($u, $v);
        Carbon::setTestNow('2026-10-01T17:01:00Z');
        try {
            app(VehicleService::class)->decide($this->approver, $r, true, null);
            $this->fail('Yesterday approved');
        } catch (ValidationException) {
        }
        $this->assertSame('stale', $r->fresh()->status);
        $r = app(VehicleService::class)->refresh($u, $r, $this->data($v->fresh()), $this->photos());
        $this->assertSame('2026-10-02', $r->inspection_on->format('Y-m-d'));
        $this->assertSame(1, $r->revisions()->count());
        $this->assertSame(2, $r->attachments()->count());
        app(VehicleService::class)->decide($this->approver, $r, true, null);
        Carbon::setTestNow('2026-10-02T17:01:00Z');
        $this->assertSame('full', InspectionCatalog::kind($v->fresh()));
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
    }

    public function test_unsafe_and_fitness_failure_hold_without_changing_borrower(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $d = $this->data($v);
        $d['fitness']['rest'] = 'lt5';
        $r = app(VehicleService::class)->submit($u, $d, $this->photos());
        $this->assertSame('held', $r->status);
        $this->assertNull($v->fresh()->current_borrower_id);
        $this->assertSame('problem', $v->fresh()->condition);
        $this->assertSame('full', InspectionCatalog::kind($v->fresh()));
    }

    public function test_approved_record_cannot_be_refreshed_or_cancelled(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $r = $this->submit($u, $v);
        app(VehicleService::class)->decide($this->approver, $r, true, null);
        try {
            app(VehicleService::class)->refresh($u, $r, $this->data($v->fresh()), $this->photos());
            $this->fail('Approved overwritten');
        } catch (ValidationException) {
        }
        try {
            app(VehicleService::class)->cancel($u, $r);
            $this->fail('Responsibility cancelled');
        } catch (ValidationException) {
        }
        $this->assertSame($r->id, $v->fresh()->current_request_id);
    }

    public function test_head_without_assignment_cannot_approve_and_private_photo_is_scoped(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $r = $this->submit($u, $v);
        $head = $this->user(['role_code' => 'SDH']);
        $this->actingAs($head)->get('/vehicle-requests/'.$r->id)->assertOk();
        $this->post('/vehicle-requests/'.$r->id.'/approve')->assertForbidden();
        $a = $r->attachments()->first();
        $stranger = $this->user();
        $this->actingAs($stranger)->get('/attachments/'.$a->id)->assertForbidden();
        $this->actingAs($u)->get('/attachments/'.$a->id)->assertOk()->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_direct_vehicle_endpoint_rejects_non_image_upload(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $d = $this->data($v);
        $d['photos'] = [UploadedFile::fake()->create('bad.svg', 2, 'image/svg+xml')];
        $this->actingAs($u)->post('/vehicle-requests', $d)->assertSessionHasErrors('photos.0');
        $this->assertSame(0, VehicleRequest::count());
    }

    public function test_case_resolution_stays_open_and_only_reporter_can_accept(): void
    {
        $pic = $this->user();
        $reporter = $this->user();
        $t = $this->team($pic);
        $c = $this->finding($reporter, $t);
        $s = app(CaseService::class);
        $s->assign($pic, $c, $pic->id);
        $s->resolve($pic, $c, 'Masalah telah diperbaiki untuk test', $this->photos());
        $this->assertSame('open', $c->fresh()->status);
        $this->assertSame('awaiting_verification', $c->fresh()->stage);
        $this->actingAs($pic)->post('/cases/'.$c->id.'/verify', ['accepted' => true])->assertForbidden();
        $s->verify($reporter, $c, true, null);
        $this->assertSame('close', $c->fresh()->status);
        $this->assertNotNull($c->fresh()->closed_at);
    }

    public function test_rejected_resolution_keeps_history_and_reassign_checks_team_membership(): void
    {
        $pic = $this->user();
        $reporter = $this->user();
        $t = $this->team($pic);
        $c = $this->finding($reporter, $t);
        $s = app(CaseService::class);
        $s->assign($pic, $c, $pic->id);
        $s->resolve($pic, $c, 'Hasil percobaan pertama', $this->photos());
        $s->verify($reporter, $c, false, 'Masih perlu diperbaiki');
        $this->assertSame('open', $c->fresh()->status);
        $this->assertSame('in_progress', $c->fresh()->stage);
        $this->assertSame(4, $c->events()->count());
        $other = $this->team($this->user(), 'K3');
        $s->reassign($pic, $c, $other->id, 'Tim yang lebih sesuai');
        $this->assertNull($c->fresh()->pic_id);
        $this->actingAs($pic)->post('/cases/'.$c->id.'/assign', ['pic_id' => $pic->id])->assertForbidden();
    }

    public function test_it_ticket_uses_it_team_and_reporter_verification(): void
    {
        $it = $this->user();
        $reporter = $this->user();
        $t = $this->team($it, 'IT');
        $c = $this->finding($reporter, $t, 'it');
        $s = app(CaseService::class);
        $s->assign($it, $c, $it->id);
        $s->resolve($it, $c, 'Perangkat selesai diperiksa', $this->photos());
        $this->assertSame('open', $c->fresh()->status);
        $s->verify($reporter, $c, true, null);
        $this->assertSame('close', $c->fresh()->status);
    }

    public function test_it_ticket_records_device_type_and_requires_detail_for_other(): void
    {
        $reporter = $this->user();
        $it = $this->user();
        $team = $this->team($it, 'IT');
        $base = ['kind' => 'it', 'title' => 'Perangkat bermasalah', 'description' => 'Perangkat perlu pemeriksaan IT'];

        $this->actingAs($reporter)->post('/cases', $base)->assertSessionHasErrors('device_type');
        $this->post('/cases', [...$base, 'device_type' => 'Tablet'])->assertSessionHasErrors('device_type');
        $this->post('/cases', [...$base, 'device_type' => 'other'])->assertSessionHasErrors('device_type_other');
        $this->post('/cases', [...$base, 'device_type' => 'PC', 'device_type_other' => 'Tablet'])->assertSessionHasErrors('device_type_other');
        $asset = $this->asset($it, $reporter);
        $this->post('/cases', [...$base, 'device_type' => 'PC', 'asset_id' => $asset->id])->assertSessionHasErrors('asset_id');
        $this->assertSame(0, CaseRecord::count());

        $this->post('/cases', [...$base, 'device_type' => 'PC'])->assertRedirect();
        $pc = CaseRecord::firstOrFail();
        $this->assertSame($team->id, $pc->team_id);
        $this->assertSame('PC', $pc->device_type);
        $this->assertNull($pc->device_type_other);
        $this->assertNull($pc->asset_id);

        $this->post('/cases', [...$base, 'device_type' => 'other', 'device_type_other' => 'Scanner label'])->assertRedirect();
        $other = CaseRecord::latest('id')->firstOrFail();
        $this->assertSame('other', $other->device_type);
        $this->assertSame('Scanner label', $other->device_type_other);
        $this->get('/cases/'.$other->id)->assertOk();
    }

    public function test_asset_conflict_preserves_allocation_until_it_approval(): void
    {
        $it = $this->user(['capabilities' => ['manage_assets']]);
        $old = $this->user();
        $new = $this->user();
        $a = $this->asset($it, $old);
        $s = app(AssetService::class);
        $c = $s->claim($new, $a->asset_number, $a->serial_number);
        $this->assertSame('pending', $c->status);
        $this->assertSame($old->id, $a->fresh()->user_id);
        $this->actingAs($new)->post('/asset-claims/'.$c->id.'/decide', ['accepted' => true, 'reason' => 'Test approval'])->assertForbidden();
        $s->decide($it, $c, true, 'Sudah diverifikasi');
        $this->assertSame($new->id, $a->fresh()->user_id);
        $this->assertSame(1, AuditEvent::where('action', 'asset.transferred')->count());
    }

    public function test_unknown_asset_cannot_be_approved_until_master_matches(): void
    {
        $it = $this->user(['capabilities' => ['manage_assets']]);
        $u = $this->user();
        $s = app(AssetService::class);
        $c = $s->claim($u, 'UNKNOWN', 'UNKNOWN');
        try {
            $s->decide($it, $c, true, 'Test');
            $this->fail('Unknown allocated');
        } catch (ValidationException) {
        }
        $this->assertSame('pending', $c->fresh()->status);
    }

    public function test_partner_asset_has_ut_pic_and_claim_is_not_auto_approved(): void
    {
        $it = $this->user(['capabilities' => ['manage_assets']]);
        $a = $this->asset($it, null, ['external_name' => 'Mitra test', 'external_position' => 'Operator', 'external_organization' => 'Partner']);
        $c = app(AssetService::class)->claim($this->user(), $a->asset_number, $a->serial_number);
        $this->assertSame('pending', $c->status);
        $this->assertSame('Mitra test', $a->fresh()->external_name);
        $this->assertSame($it->id, $a->pic_id);
    }

    public function test_stocktake_uses_targets_and_confirmation_is_idempotent(): void
    {
        $it = $this->user(['capabilities' => ['manage_assets']]);
        $u = $this->user();
        $a = $this->asset($it, $u);
        $b = $this->asset($it);
        $s = app(AssetService::class);
        $c = $s->createStocktake($it, ['title' => 'Test campaign', 'starts_on' => InspectionCatalog::day(), 'ends_on' => InspectionCatalog::day(), 'asset_ids' => [$a->id, $b->id, $a->id]]);
        $this->assertSame(2, $c->targets()->count());
        $s->confirm($u, $c, $a->id, 'normal', 'Site test');
        $s->confirm($u, $c, $a->id, 'suboptimal', 'Different site');
        $this->assertSame(1, $c->targets()->whereNotNull('confirmed_at')->count());
        $this->assertSame('Site test', StocktakeTarget::where('asset_id', $a->id)->first()->snapshot['location']);
        $this->actingAs($u)->post('/stocktakes/'.$c->id.'/confirm', ['asset_id' => $b->id, 'condition' => 'normal', 'location' => 'Test'])->assertForbidden();
    }

    public function test_outbox_retry_is_unique_and_notification_is_private(): void
    {
        $u = $this->user();
        $other = $this->user();
        $s = app(EventService::class);
        $s->notify([$u->id], 'test-event', 'Judul', 'Isi', '/home');
        $s->notify([$u->id], 'test-event', 'Judul', 'Isi', '/home');
        $this->assertSame(1, NotificationOutbox::count());
        $this->assertSame(0, PortalNotification::count());
        $s->publishPending();
        $s->publishPending();
        $this->assertSame(1, PortalNotification::count());
        $this->actingAs($other)->getJson('/notifications')->assertJsonCount(0, 'items');
        $n = PortalNotification::first();
        $this->postJson('/notifications/'.$n->id.'/read')->assertForbidden();
        $this->actingAs($u)->postJson('/notifications/'.$n->id.'/read')->assertOk();
        $this->assertNotNull($n->fresh()->read_at);
    }

    public function test_queued_notification_failure_does_not_lose_approval(): void
    {
        $u = $this->user();
        $v = $this->vehicle();
        $r = $this->submit($u, $v);
        app(VehicleService::class)->decide($this->approver, $r, true, null);
        $this->assertSame('approved', $r->fresh()->status);
        $this->assertGreaterThan(0, NotificationOutbox::whereNull('published_at')->count());
        app(EventService::class)->publishPending();
        $this->assertSame(0, NotificationOutbox::whereNull('published_at')->count());
    }

    public function test_unpublished_information_is_hidden_and_head_cannot_edit_without_capability(): void
    {
        foreach ([true, false] as $published) {
            Information::create(['title' => 'Test info', 'kind' => 'training', 'description' => 'Test', 'published' => $published, 'created_by' => $this->approver->id]);
        }
        $this->actingAs($this->user())->get('/information')->assertInertia(fn (Assert $p) => $p->component('Information')->has('records.data', 1));
        $this->actingAs($this->approver)->post('/information', [])->assertForbidden();
    }

    public function test_admin_cannot_remove_own_access_and_can_create_a_new_team(): void
    {
        $admin = $this->user(['capabilities' => ['manage_users']]);
        $this->actingAs($admin)->patch('/admin/users/'.$admin->id, ['name' => $admin->name, 'role_code' => $admin->role_code, 'active' => false, 'capabilities' => []])->assertSessionHasErrors('action');
        $this->post('/admin/teams', ['name' => 'New team', 'code' => 'NEW_TEAM', 'user_ids' => [$admin->id]])->assertRedirect();
        $this->assertSame(1, Team::where('code', 'NEW_TEAM')->count());
    }

    public function test_dashboard_totals_match_operational_sources(): void
    {
        $this->vehicle();
        $this->vehicle();
        $pic = $this->user();
        $team = $this->team($pic);
        $this->finding($this->user(), $team);
        $request = $this->submit($this->user(), $this->vehicle());
        $this->actingAs($this->approver)->get('/dasbor')->assertInertia(fn (Assert $p) => $p->component('Dashboard')->where('metrics.vehicles', 3)->where('metrics.finding_open', 1)->where('metrics.finding_close', 0)
            ->where('metrics.finding_new_7d', 1)->where('metrics.finding_new_prev_7d', 0)
            ->where('decisions.0.key', 'vr'.$request->id)->where('decisions.0.href', '/vehicle-requests/'.$request->id.'#next'));
    }

    public function test_master_edit_invalidates_p2h_without_removing_last_borrower(): void
    {
        $holder = $this->user();
        $vehicle = $this->vehicle();
        $request = $this->submit($holder, $vehicle);
        app(VehicleService::class)->decide($this->approver, $request, true, null);
        $manager = $this->user(['capabilities' => ['manage_vehicles']]);
        $this->actingAs($manager)->patch('/admin/vehicles/'.$vehicle->id, ['plate' => $vehicle->plate, 'name' => $vehicle->name, 'kind' => 'shared', 'holder_id' => null, 'approver_id' => $this->approver->id, 'backup_approver_id' => null, 'condition' => 'normal', 'active' => true, 'optional_equipment' => []])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertNull($vehicle->fresh()->valid_p2h_on);
        $this->assertSame($holder->id, $vehicle->fresh()->current_borrower_id);
        $this->assertSame('approved', $request->fresh()->status);
        $this->actingAs($this->approver)->getJson('/security/vehicles')->assertOk()->assertJsonPath('vehicles.0.valid_p2h_on', null);
    }

    public function test_problem_item_holds_even_when_driver_selects_fit(): void
    {
        $holder = $this->user();
        $vehicle = $this->vehicle();
        $data = $this->data($vehicle);
        $data['answers']['brakes'] = 'issue';
        $request = app(VehicleService::class)->submit($holder, $data, $this->photos());
        $this->assertSame('held', $request->status);
        $this->assertSame('problem', $vehicle->fresh()->condition);
        $this->assertNull($vehicle->fresh()->current_borrower_id);
    }

    public function test_it_resolution_without_photos_still_requires_text_permission_and_reporter_acceptance(): void
    {
        $pic = $this->user();
        $reporter = $this->user();
        $team = $this->team($pic, 'IT');
        $case = $this->finding($reporter, $team, 'it');
        app(CaseService::class)->assign($pic, $case, $pic->id);
        $url = '/cases/'.$case->id.'/resolve';
        $this->actingAs($reporter)->post($url, ['resolution' => 'dah selesai ya'])->assertForbidden();
        $this->actingAs($pic)->post($url, ['resolution' => 'ok'])->assertSessionHasErrors('resolution');
        $this->post($url, ['resolution' => 'dah selesai ya', 'photos' => [UploadedFile::fake()->create('bad.svg', 2, 'image/svg+xml')]])->assertSessionHasErrors('photos.0');
        $this->assertSame('in_progress', $case->fresh()->stage);
        $this->post($url, ['resolution' => 'dah selesai ya'])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('open', $case->fresh()->status);
        $this->assertSame('awaiting_verification', $case->fresh()->stage);
        $this->assertSame('dah selesai ya', $case->fresh()->resolution);
        $this->assertSame(0, $case->attachments()->where('phase', 'resolution')->count());
        $this->assertSame(1, NotificationOutbox::where('dedupe_key', 'like', 'case.resolved:'.$case->id.':%')->where('user_id', $reporter->id)->count());
        $this->post('/cases/'.$case->id.'/verify', ['accepted' => true])->assertForbidden();
        $this->actingAs($reporter)->post('/cases/'.$case->id.'/verify', ['accepted' => true])->assertRedirect();
        $this->assertSame('close', $case->fresh()->status);
    }

    public function test_assignment_to_same_pic_is_noop_and_replacement_records_both_people(): void
    {
        $pic = $this->user(['name' => 'First PIC']);
        $replacement = $this->user(['name' => 'Next PIC']);
        $team = $this->team($pic);
        $team->users()->attach($replacement);
        $case = $this->finding($this->user(), $team);
        $service = app(CaseService::class);
        $this->assertSame('assigned', $service->assign($pic, $case, $pic->id));
        $beforeEvents = $case->events()->count();
        $beforeNotifications = NotificationOutbox::count();
        $this->actingAs($pic)->post('/cases/'.$case->id.'/assign', ['pic_id' => $pic->id])->assertRedirect()->assertSessionHas('success', 'PIC tersebut sudah ditugaskan.');
        $this->assertSame($beforeEvents, $case->events()->count());
        $this->assertSame($beforeNotifications, NotificationOutbox::count());
        $this->assertSame('pic_reassigned', $service->assign($pic, $case->fresh(), $replacement->id));
        $event = $case->events()->reorder('id', 'desc')->first();
        $this->assertSame('pic_reassigned', $event->action);
        $this->assertSame($pic->id, $event->data['from_pic_id']);
        $this->assertSame($replacement->id, $event->data['to_pic_id']);
        $this->assertSame('First PIC', $event->data['from_pic_name']);
        $this->assertSame('Next PIC', $event->data['to_pic_name']);
        $this->assertSame($replacement->id, $case->fresh()->pic_id);
        $this->assertSame($beforeNotifications + 1, NotificationOutbox::count());
    }
}
