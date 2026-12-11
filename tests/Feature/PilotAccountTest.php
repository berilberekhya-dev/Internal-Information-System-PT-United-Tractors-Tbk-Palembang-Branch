<?php

namespace Tests\Feature;

use App\Models\AuditEvent;
use App\Models\CaseRecord;
use App\Models\Information;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PilotAccountTest extends TestCase
{
    use DatabaseMigrations;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function input(User $u): array
    {
        return ['name' => $u->name, 'role_code' => $u->role_code, 'location' => $u->location, 'active' => true, 'capabilities' => $u->capabilities];
    }

    private function seedDeviceSession(User $u, string $id): void
    {
        DB::table('sessions')->insert(['id' => $id, 'user_id' => $u->id, 'payload' => '', 'last_activity' => time()]);
    }

    public function test_password_change_revokes_other_database_sessions_and_old_hash_is_rejected(): void
    {
        config(['session.driver' => 'database']);
        $u = User::factory()->create();
        $old = $u->password;
        $this->seedDeviceSession($u, 'another-device');
        $this->actingAs($u)->put('/profile/password', ['current_password' => 'Test-only-password!', 'password' => 'New-test-password!', 'password_confirmation' => 'New-test-password!'])->assertRedirect('/beranda');
        $this->assertDatabaseMissing('sessions', ['id' => 'another-device']);
        $this->actingAs($u->fresh())->withSession(['password_hash_web' => $old])->getJson('/notifications')->assertUnauthorized();
    }

    public function test_deactivation_requires_reason_and_acknowledgement_and_preserves_vehicle_responsibility(): void
    {
        config(['session.driver' => 'database']);
        $admin = User::factory()->create(['capabilities' => ['manage_users']]);
        $u = User::factory()->create();
        $v = Vehicle::create(['plate' => 'TEST-PQ', 'name' => 'Unit', 'kind' => 'official', 'holder_id' => $u->id, 'approver_id' => $u->id, 'current_borrower_id' => $u->id, 'optional_equipment' => []]);
        $this->seedDeviceSession($u, 'suspended-device');
        $this->actingAs($admin)->getJson('/admin/users/'.$u->id.'/dependencies')->assertOk()->assertJsonPath('vehicles.0.id', $v->id);
        $d = [...$this->input($u), 'active' => false];
        $this->patchJson('/admin/users/'.$u->id, $d)->assertUnprocessable()->assertJsonValidationErrors('deactivation_reason');
        $this->patchJson('/admin/users/'.$u->id, [...$d, 'deactivation_reason' => 'Tidak lagi bertugas', 'acknowledge_impact' => true])->assertRedirect();
        $this->assertFalse($u->fresh()->active);
        $this->assertDatabaseMissing('sessions', ['id' => 'suspended-device']);
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        $this->assertDatabaseHas('audit_events', ['action' => 'user.updated', 'subject_id' => $u->id]);
    }

    public function test_reset_revokes_sessions_and_old_session_cannot_return_after_forced_change_finishes(): void
    {
        config(['session.driver' => 'database']);
        $admin = User::factory()->create(['capabilities' => ['manage_users']]);
        $u = User::factory()->create();
        $old = $u->password;
        $this->seedDeviceSession($u, 'reset-device');
        $this->actingAs($admin)->patch('/admin/users/'.$u->id, [...$this->input($u), 'password' => 'Reset-test-password!'])->assertRedirect();
        $this->assertDatabaseMissing('sessions', ['id' => 'reset-device']);
        $this->assertTrue($u->fresh()->must_change_password);
        $u->update(['must_change_password' => false]);
        $this->actingAs($u->fresh())->withSession(['password_hash_web' => $old])->getJson('/attachments/1')->assertUnauthorized();
    }

    public function test_team_pic_cannot_be_removed_before_open_work_is_reassigned(): void
    {
        $admin = User::factory()->create(['capabilities' => ['manage_users']]);
        $pic = User::factory()->create();
        $team = Team::create(['name' => 'Test team', 'code' => 'PQ']);
        $team->users()->attach($pic);
        $c = CaseRecord::create(['kind' => 'it', 'title' => 'Masalah', 'description' => 'Perangkat', 'team_id' => $team->id, 'reporter_id' => $admin->id, 'pic_id' => $pic->id, 'status' => 'open', 'stage' => 'in_progress']);
        $this->actingAs($admin)->postJson('/admin/teams', ['id' => $team->id, 'name' => $team->name, 'code' => $team->code, 'user_ids' => []])->assertUnprocessable()->assertJsonValidationErrors('user_ids');
        $this->assertTrue($team->users()->whereKey($pic->id)->exists());
        $this->assertSame($pic->id, $c->fresh()->pic_id);
    }

    public function test_failed_audit_rolls_back_account_profile_password_and_information(): void
    {
        $admin = User::factory()->create(['capabilities' => ['manage_users', 'manage_information']]);
        $u = User::factory()->create();
        $password = $u->password;
        $info = Information::create(['title' => 'Awal', 'kind' => 'announcement', 'description' => 'Sebelum', 'published' => false, 'created_by' => $admin->id]);
        AuditEvent::creating(fn () => throw new \RuntimeException('Injected audit failure'));
        $this->actingAs($admin)->patchJson('/admin/users/'.$u->id, [...$this->input($u), 'name' => 'Berubah', 'password' => 'Reset-test-password!'])->assertStatus(500);
        $this->assertSame($u->name, $u->fresh()->name);
        $this->assertSame($password, $u->fresh()->password);
        $this->actingAs($u->fresh())->patchJson('/profile', ['location' => 'Changed'])->assertStatus(500);
        $this->assertNotSame('Changed', $u->fresh()->location);
        $this->actingAs($u->fresh())->putJson('/profile/password', ['current_password' => 'Test-only-password!', 'password' => 'New-test-password!', 'password_confirmation' => 'New-test-password!'])->assertStatus(500);
        $this->assertSame($password, $u->fresh()->password);
        $this->actingAs($admin)->patchJson('/information/'.$info->id, ['published' => true])->assertStatus(500);
        $this->assertFalse((bool) $info->fresh()->published);
        $this->actingAs($admin)->postJson('/admin/users', ['employee_id' => 'PQ_NEW', 'name' => 'Test', 'password' => 'New-test-password!', 'role_code' => 'AR_OFFICER', 'capabilities' => []])->assertStatus(500);
        $this->assertDatabaseMissing('users', ['employee_id' => 'PQ_NEW']);
        AuditEvent::flushEventListeners();
    }
}
