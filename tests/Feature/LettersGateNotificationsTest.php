<?php

namespace Tests\Feature;

use App\Mail\PortalNotice;
use App\Models\GateDevice;
use App\Models\GateEvent;
use App\Models\GateGuard;
use App\Models\GateShift;
use App\Models\GateToken;
use App\Models\NotificationDelivery;
use App\Models\NotificationOutbox;
use App\Models\PortalNotification;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\EventService;
use App\Services\GateService;
use App\Services\NotificationEmailService;
use App\Support\InspectionCatalog;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LettersGateNotificationsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        config(['portal.demo' => true]);
        Carbon::setTestNow('2026-10-15 03:00:00');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function vehicle(): array
    {
        $u = User::factory()->create();
        $a = User::factory()->create(['role_code' => 'ADH']);
        $v = Vehicle::create(['plate' => 'BG '.Str::random(7), 'name' => 'Unit QA fiktif', 'kind' => 'shared', 'approver_id' => $a->id, 'optional_equipment' => [], 'valid_p2h_on' => InspectionCatalog::day(), 'gate_position' => 'inside']);
        $r = VehicleRequest::create(['vehicle_id' => $v->id, 'user_id' => $u->id, 'submission_key' => Str::uuid(), 'purpose' => 'QA gate', 'inspection_kind' => 'full', 'inspection_on' => InspectionCatalog::day(), 'snapshot_version' => 0, 'answers' => [], 'fitness' => [], 'conclusion' => 'fit', 'consent' => [], 'status' => 'approved', 'decided_by' => $a->id, 'decided_at' => now()]);
        $v->update(['current_request_id' => $r->id, 'current_borrower_id' => $u->id]);

        return [$u, $a, $v, $r];
    }

    private function pos(): array
    {
        $raw = Str::random(64);
        $d = GateDevice::create(['name' => 'Pos QA', 'token_hash' => hash('sha256', $raw), 'paired_at' => now()]);
        $g = GateGuard::create(['name' => 'Petugas QA', 'pin_hash' => Hash::make('194725'), 'active' => true]);
        $this->withSession(['gate_device_token' => $raw])->postJson('/gate/shift', ['guard_id' => $g->id, 'pin' => '194725'])->assertOk();

        return [$d, $g];
    }

    public function test_unregistered_device_and_locked_shift_never_expose_vehicle_data(): void
    {
        $this->vehicle();
        $this->getJson('/gate/state')->assertOk()->assertExactJson(['paired' => false, 'locked' => true]);
        $this->postJson('/gate/inspect', ['code' => 'AAAAAAAAAA'])->assertForbidden();
        [$d,$g] = $this->pos();
        $this->getJson('/gate/state')->assertOk()->assertJsonPath('locked', false)->assertJsonCount(1, 'vehicles');
        Carbon::setTestNow(now()->addMinutes(16));
        $this->getJson('/gate/state')->assertJsonPath('locked', true)->assertJsonMissingPath('vehicles');
        $this->postJson('/gate/inspect', ['code' => 'AAAAAAAAAA'])->assertStatus(423);
        $d->update(['revoked_at' => now()]);
        $this->getJson('/gate/state')->assertExactJson(['paired' => false, 'locked' => true]);
    }

    public function test_pairing_once_guard_rate_limit_reset_and_secure_transport(): void
    {
        $admin = User::factory()->create(['role_code' => 'SUPERADMIN']);
        $code = $this->actingAs($admin)->postJson('/admin/gate/devices', ['name' => 'Pos baru'])->assertOk()->json('code');
        $this->postJson('/gate/pair', ['code' => $code])->assertOk();
        $this->postJson('/gate/pair', ['code' => $code])->assertStatus(422);
        $g = GateGuard::create(['name' => 'Petugas', 'pin_hash' => Hash::make('592618')]);
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/gate/shift', ['guard_id' => $g->id, 'pin' => '000000'])->assertUnprocessable();
        }
        $this->postJson('/gate/shift', ['guard_id' => $g->id, 'pin' => '592618'])->assertStatus(429);
        config(['portal.demo' => false]);
        $this->getJson('/gate/state')->assertForbidden();
        $this->actingAs(User::factory()->create(['capabilities' => ['manage_users']]))->get('/kelola/pos')->assertForbidden();
    }

    public function test_exit_entry_repeat_same_day_token_replay_and_lost_response_retry(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        [$d,$g] = $this->pos();
        $proof = app(GateService::class)->issue($u, $r);
        $checked = $this->postJson('/gate/inspect', ['code' => $proof['code']])->assertOk()->json();
        $data = ['vehicle_id' => $v->id, 'version' => $checked['version'], 'action' => 'exit', 'code' => $proof['code'], 'identity_confirmed' => true, 'plate_confirmed' => true, 'submission_key' => Str::uuid()->toString()];
        $this->postJson('/gate/crossing', $data)->assertOk();
        $this->postJson('/gate/crossing', $data)->assertOk();
        $this->assertSame(1, GateEvent::where('action', 'exit')->where('result', 'accepted')->count());
        $this->assertSame('outside', $v->fresh()->gate_position);
        $this->postJson('/gate/crossing', [...$data, 'submission_key' => Str::uuid()])->assertUnprocessable();
        $this->postJson('/gate/inspect', ['code' => $proof['code']])->assertUnprocessable();
        $this->postJson('/gate/crossing', ['vehicle_id' => $v->id, 'version' => 1, 'action' => 'entry', 'submission_key' => Str::uuid()])->assertOk();
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        $this->assertSame('approved', $r->fresh()->status);
        $again = app(GateService::class)->issue($u, $r);
        $this->assertNotSame($proof['code'], $again['code']);
        $this->postJson('/gate/crossing', [...$data, 'version' => 2, 'code' => $again['code'], 'submission_key' => Str::uuid()])->assertOk();
        $this->assertSame(2, GateEvent::where('action', 'exit')->where('result', 'accepted')->count());
    }

    public function test_invalid_expired_mismatch_changed_state_and_unknown_position_fail_closed(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        $this->pos();
        $this->actingAs(User::factory()->create())->postJson('/vehicle-requests/'.$r->id.'/exit-proof')->assertForbidden();
        $this->actingAs($u);
        $proof = $this->postJson('/vehicle-requests/'.$r->id.'/exit-proof')->assertOk()->json();
        $this->postJson('/gate/inspect', ['code' => 'BADBADBAD0'])->assertUnprocessable();
        $v->increment('version');
        $this->postJson('/gate/inspect', ['code' => $proof['code']])->assertUnprocessable();
        $proof = app(GateService::class)->issue($u, $r);
        Carbon::setTestNow(now()->addMinutes(31));
        GateShift::query()->update(['last_action_at' => now()]);
        $this->postJson('/gate/inspect', ['code' => $proof['code']])->assertUnprocessable();
        $v->update(['gate_position' => 'unknown']);
        $this->postJson('/vehicle-requests/'.$r->id.'/exit-proof')->assertUnprocessable();
        $v->update(['gate_position' => 'inside', 'condition' => 'maintenance']);
        $this->postJson('/vehicle-requests/'.$r->id.'/exit-proof')->assertUnprocessable();
        $v->update(['condition' => 'normal']);
        $u->update(['active' => false]);
        $this->postJson('/gate/inspect', ['code' => $proof['code']])->assertUnprocessable();
        $this->assertDatabaseMissing('gate_events', ['action' => 'exit', 'result' => 'accepted']);
    }

    public function test_a_gate_proof_lasts_thirty_minutes_once_and_every_refusal_says_why(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        $this->pos();
        $service = app(GateService::class);
        $reason = fn (string $code) => $this->postJson('/gate/inspect', ['code' => $code])->assertUnprocessable()->json('errors.action.0');
        $this->assertSame('Kode tidak dikenal.', $reason('BADBADBAD0'));

        $proof = $service->issue($u, $r);
        $this->assertSame(now()->addSeconds(1800)->toIso8601String(), $proof['expires_at'], 'a proof lasts 30 minutes');
        Carbon::setTestNow(now()->addSeconds(1799));
        GateShift::query()->update(['last_action_at' => now()]);
        $this->postJson('/gate/inspect', ['code' => $proof['code']])->assertOk();
        Carbon::setTestNow(now()->addSecond());
        GateShift::query()->update(['last_action_at' => now()]);
        $this->assertSame('Kode lewat 30 menit.', $reason($proof['code']), 'at 30:00 it is over, at 29:59 it was still good');

        $first = $service->issue($u, $r);
        $second = $service->issue($u, $r);
        $this->assertSame('Kode sudah diganti kode baru.', $reason($first['code']));
        $this->assertNotNull(GateToken::where('code_hash', hash('sha256', $first['code']))->value('superseded_at'));
        $this->assertNull(GateToken::where('code_hash', hash('sha256', $proof['code']))->value('superseded_at'), 'a proof that simply ran out is not marked as replaced');

        $checked = $this->postJson('/gate/inspect', ['code' => $second['code']])->assertOk()->json();
        $this->postJson('/gate/crossing', ['vehicle_id' => $v->id, 'version' => $checked['version'], 'action' => 'exit', 'code' => $second['code'], 'identity_confirmed' => true, 'plate_confirmed' => true, 'submission_key' => Str::uuid()->toString()])->assertOk();
        $this->assertSame('Kode sudah dipakai.', $reason($second['code']));
    }

    public function test_the_superseded_column_migration_can_be_rolled_back_and_applied_again(): void
    {
        $migration = require database_path('migrations/2026_12_11_000018_add_superseded_at_to_gate_tokens.php');
        $migration->down();
        $this->assertFalse(Schema::hasColumn('gate_tokens', 'superseded_at'));
        $migration->up();
        $this->assertTrue(Schema::hasColumn('gate_tokens', 'superseded_at'));
    }

    public function test_midnight_return_allowed_new_departure_needs_current_day_and_revocation_preserves_approval(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        $this->pos();
        $v->update(['gate_position' => 'outside']);
        Carbon::setTestNow('2026-10-15 17:01:00'); // next WIB day
        $this->postJson('/gate/shift', ['guard_id' => GateGuard::first()->id, 'pin' => '194725'])->assertOk();
        $this->postJson('/gate/crossing', ['vehicle_id' => $v->id, 'version' => 0, 'action' => 'entry', 'submission_key' => Str::uuid()])->assertOk();
        $this->actingAs($u)->postJson('/vehicle-requests/'.$r->id.'/exit-proof')->assertUnprocessable();
        $this->actingAs($a)->post('/vehicle-requests/'.$r->id.'/revoke-permit', ['reason' => 'Pembatalan QA'])->assertRedirect();
        $this->assertSame('approved', $r->fresh()->status);
        $this->assertNotNull($r->fresh()->permit_revoked_at);
        $this->assertNotNull($r->fresh()->decided_at);
    }

    public function test_holder_all_new_routes_block_but_historical_record_is_readable(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        $v->update(['kind' => 'official', 'portal_enabled' => false]);
        $this->actingAs($u)->get('/vehicles/'.$v->id.'/request')->assertStatus(410);
        $this->getJson('/vehicles/'.$v->id.'/inspection')->assertStatus(410);
        $this->get('/vehicle-requests/'.$r->id)->assertOk()->assertInertia(fn (Assert $p) => $p->where('canDecide', false)->where('canRefresh', false));
        $this->postJson('/vehicle-requests/'.$r->id.'/exit-proof')->assertUnprocessable();
        $this->actingAs($a)->post('/vehicle-requests/'.$r->id.'/approve')->assertStatus(410);
        $this->assertSame('approved', $r->fresh()->status);
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        $this->actingAs($u)->postJson('/drafts', ['type' => 'vehicle', 'parent_id' => $v->id, 'payload' => ['purpose' => 'QA holder']])->assertStatus(410);
    }

    public function test_previous_borrower_cannot_revoke_new_borrower_permit_and_reset_pin_ends_shift(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        [$device,$guard] = $this->pos();
        $next = $r->replicate(['submission_key']);
        $next->submission_key = Str::uuid();
        $next->user_id = User::factory()->create()->id;
        $next->save();
        $v->update(['current_request_id' => $next->id, 'current_borrower_id' => $next->user_id]);
        $this->actingAs($u)->post('/vehicle-requests/'.$r->id.'/revoke-permit', ['reason' => 'Old request QA'])->assertSessionHasErrors('action');
        $this->assertNull($r->fresh()->permit_revoked_at);
        $this->assertSame(0, $v->fresh()->version);
        $admin = User::factory()->create(['role_code' => 'SUPERADMIN']);
        $this->actingAs($admin)->patch('/admin/gate/guards/'.$guard->id, ['name' => $guard->name, 'active' => true, 'pin' => '851427', 'reason' => 'Reset QA'])->assertRedirect();
        $this->getJson('/gate/state')->assertJsonPath('locked', true)->assertJsonMissingPath('vehicles');
        $this->postJson('/gate/shift', ['guard_id' => $guard->id, 'pin' => '194725'])->assertUnprocessable();
        $this->postJson('/gate/shift', ['guard_id' => $guard->id, 'pin' => '851427'])->assertOk();
        $this->post('/admin/gate/devices/'.$device->id.'/revoke', ['reason' => 'Revoke QA'])->assertRedirect();
        $this->getJson('/gate/state')->assertExactJson(['paired' => false, 'locked' => true]);
    }

    public function test_approval_cannot_transfer_outside_vehicle_but_same_borrower_refresh_can_be_approved(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        $v->update(['gate_position' => 'outside']);
        $next = $r->replicate(['submission_key']);
        $next->submission_key = Str::uuid();
        $next->user_id = User::factory()->create()->id;
        $next->status = 'pending';
        $next->decided_by = null;
        $next->decided_at = null;
        $next->save();
        $this->actingAs($a)->post('/vehicle-requests/'.$next->id.'/approve')->assertSessionHasErrors('action');
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        $this->assertSame('pending', $next->fresh()->status);
        $next->update(['user_id' => $u->id]);
        $this->post('/vehicle-requests/'.$next->id.'/approve')->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('outside', $v->fresh()->gate_position);
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
    }

    public function test_notification_cursor_delivers_all_bursts_and_excludes_other_accounts(): void
    {
        $u = User::factory()->create();
        $other = User::factory()->create();
        for ($i = 0; $i < 115; $i++) {
            PortalNotification::create(['user_id' => $u->id, 'dedupe_key' => 'cursor:'.$i, 'payload' => ['title' => 'Notice', 'body' => 'QA', 'href' => '/home']]);
        }
        PortalNotification::create(['user_id' => $other->id, 'dedupe_key' => 'other', 'payload' => []]);
        $first = $this->actingAs($u)->getJson('/notifications?after=0')->assertOk()->assertJsonCount(100, 'items')->assertJsonPath('has_more', true)->json();
        $this->getJson('/notifications?after='.$first['cursor'])->assertJsonCount(15, 'items')->assertJsonPath('has_more', false);
        $this->getJson('/notifications?per_page=10')->assertJsonCount(10, 'items')->assertJsonPath('latest_id', 115);
    }

    public function test_holder_pending_history_is_excluded_from_operational_dashboard_and_personal_counts(): void
    {
        [$u,$a,$v,$r] = $this->vehicle();
        $v->update(['kind' => 'official', 'portal_enabled' => false]);
        $r->update(['status' => 'pending']);
        $this->actingAs($u)->get('/beranda')->assertInertia(fn (Assert $p) => $p->where('sedangBerjalan.total', 0)->where('perluTindakan.total', 0));
        $this->actingAs($a)->get('/beranda')->assertInertia(fn (Assert $p) => $p->where('perluTindakan.total', 0));
        $this->get('/dasbor')->assertInertia(fn (Assert $p) => $p->where('metrics.vehicles', 0)->where('metrics.pending', 0));
        $this->assertSame('pending', $r->fresh()->status);
    }

    public function test_email_new_it_only_no_backlog_idempotence_and_rollback(): void
    {
        config(['notification_channels.email_enabled' => true, 'notification_channels.email_enabled_after' => now()->subSecond()->toIso8601String()]);
        $it = User::factory()->create(['employee_id' => 'it_officer.demo', 'role_code' => 'IT_OFFICER']);
        $other = User::factory()->create(['role_code' => 'IT_OFFICER']);
        $service = app(EventService::class);
        $service->notify([$it->id, $other->id], 'new', 'Tiket IT', 'QA fiktif', '/cases/1');
        $service->notify([$it->id], 'new', 'Tiket IT', 'QA fiktif', '/cases/1');
        $this->assertDatabaseCount('notification_deliveries', 1);
        $this->assertDatabaseHas('notification_deliveries', ['recipient' => 'duhrii@unitedtractors.com', 'status' => 'queued']);
        DB::beginTransaction();
        $service->notify([$it->id], 'rollback', 'QA', 'QA', '/home');
        DB::rollBack();
        $this->assertDatabaseCount('notification_deliveries', 1);
        $out = NotificationOutbox::create(['user_id' => $it->id, 'dedupe_key' => 'old', 'payload' => [], 'created_at' => now()->subDay()]);
        app(NotificationEmailService::class)->enqueue($out);
        $this->assertDatabaseCount('notification_deliveries', 1);
    }

    public function test_only_superadmin_grants_register_management_and_date_filter_can_stand_alone(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_users']]);
        $secretary = User::factory()->create(['role_code' => 'SECRETARY']);
        $data = ['name' => $secretary->name, 'role_code' => 'SECRETARY', 'location' => 'Palembang', 'active' => true, 'capabilities' => ['manage_letters']];
        $this->actingAs($editor)->patch('/admin/users/'.$secretary->id, $data)->assertForbidden();
        $admin = User::factory()->create(['role_code' => 'SUPERADMIN']);
        $this->actingAs($admin)->patch('/admin/users/'.$secretary->id, $data)->assertRedirect()->assertSessionHasNoErrors();
        $this->assertTrue($secretary->fresh()->hasCapability('manage_letters'));
        $this->actingAs($secretary->fresh())->get('/surat?until=2026-10-15')->assertOk();
    }

    public function test_email_acceptance_and_missing_credentials_do_not_affect_web_notification(): void
    {
        config(['notification_channels.email_enabled' => true, 'notification_channels.email_enabled_after' => now()->subSecond()->toIso8601String(), 'mail.mailers.portal.password' => null]);
        $it = User::factory()->create(['employee_id' => 'it_officer.demo', 'role_code' => 'IT_OFFICER']);
        $events = app(EventService::class);
        $events->notify([$it->id], 'accepted-qa', 'QA', 'Fictitious notice', '/home');
        $out = NotificationOutbox::first();
        $events->publish($out->id);
        $d = NotificationDelivery::first();
        $service = app(NotificationEmailService::class);
        $service->deliver($d->id);
        $this->assertSame('failed', $d->fresh()->status);
        $this->assertSame(1, PortalNotification::count());
        Mail::fake();
        config(['mail.mailers.portal.password' => 'QA-only-not-a-real-secret']);
        $d->refresh()->update(['status' => 'queued']);
        $service->deliver($d->id);
        $this->assertSame('accepted', $d->fresh()->status);
        $this->assertNotNull($d->fresh()->accepted_at);
        Mail::assertSent(PortalNotice::class, 1);
        $service->deliver($d->id);
        Mail::assertSent(PortalNotice::class, 1);
    }

    public function test_email_template_embeds_logo_no_private_evidence_and_uncertain_does_not_retry(): void
    {
        $it = User::factory()->create(['employee_id' => 'it_officer.demo', 'role_code' => 'IT_OFFICER']);
        $out = NotificationOutbox::create(['user_id' => $it->id, 'dedupe_key' => 'mail-qa', 'payload' => ['title' => 'Tiket QA', 'body' => 'Pesan fiktif', 'href' => '/cases/1']]);
        $mail = new PortalNotice($out);
        $html = $mail->render();
        $this->assertStringContainsString('United Tractors, member of ASTRA', $html);
        $this->assertStringContainsString('PREPILOT', $html);
        $this->assertStringContainsString('WIB', $html);
        $this->assertStringNotContainsString('/attachments/', $html);
        config(['notification_channels.email_enabled' => true, 'mail.mailers.portal.password' => 'QA-only-not-a-real-secret']);
        $d = NotificationDelivery::create(['notification_outbox_id' => $out->id, 'channel' => 'email', 'recipient' => 'duhrii@unitedtractors.com']);
        Mail::shouldReceive('mailer')->once()->with('portal')->andReturnSelf();
        Mail::shouldReceive('to')->once()->andReturnSelf();
        Mail::shouldReceive('send')->once()->andThrow(new \RuntimeException('connection lost'));
        $s = app(NotificationEmailService::class);
        $s->deliver($d->id);
        $this->assertSame('unknown', $d->fresh()->status);
        $s->pending();
        $this->assertSame(1, $d->fresh()->attempts);
    }
}
