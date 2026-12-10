<?php

namespace Tests\Feature;

use App\Models\AuditEvent;
use App\Models\FeedbackReport;
use App\Models\User;
use App\Support\Organization;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FeedbackTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
    }

    private function data(array $extra = []): array
    {
        return [...['type' => 'bug', 'title' => 'Kendala prepilot', 'description' => 'Penjelasan masalah yang ditemukan', 'page' => '/vehicles', 'steps' => 'Buka halaman kendaraan dan ajukan', 'actual_result' => 'Tombol tidak merespons', 'expected_result' => 'Formulir tampil', 'submission_key' => (string) Str::uuid()], ...$extra];
    }

    private function create(User $u, array $extra = []): FeedbackReport
    {
        $this->actingAs($u)->post('/feedback', $this->data($extra))->assertRedirect();

        return FeedbackReport::latest('id')->firstOrFail();
    }

    public function test_module_filter_and_pagination_use_separate_query_parameters(): void
    {
        $user = User::factory()->create();
        for ($index = 0; $index < 25; $index++) {
            FeedbackReport::create(['reporter_id' => $user->id, 'submission_key' => (string) Str::uuid(), 'type' => 'bug', 'status' => 'backlog', 'title' => 'Pagination '.$index, 'description' => 'Fictitious regression record', 'page' => '/vehicles', 'expected_result' => 'Pagination retains module']);
        }
        $this->actingAs($user)->get('/feedback?page=%2Fvehicles&feedback_page=2')
            ->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('filters.page', '/vehicles')
            ->where('records.current_page', 2)
            ->where('records.total', 25)
            ->has('records.data', 5)
            ->where('records.data.0.page', '/vehicles')
            ->where('records.links.1.url', fn ($url) => str_contains($url, 'feedback_page=1') && str_contains($url, 'page=%2Fvehicles')));
    }

    public function test_all_eight_adm_roles_submit_read_comment_but_cannot_manage_feedback(): void
    {
        foreach (Organization::ROLES as $role => [$name,$dept]) {
            if ($dept !== 'ADM') {
                continue;
            }
            $u = User::factory()->create(['role_code' => $role, 'department' => $dept]);
            $f = $this->create($u);
            $other = User::factory()->create();
            $this->actingAs($other)->get('/feedback/'.$f->id)->assertOk();
            $this->post('/feedback/'.$f->id.'/comments', ['body' => 'Saya juga mengalami kendala', 'submission_key' => (string) Str::uuid()])->assertRedirect();
            $this->actingAs($u)->post('/feedback/'.$f->id.'/status', ['status' => 'closed', 'revision' => 1, 'note' => 'Sudah selesai'])->assertForbidden();
            $this->post('/feedback/'.$f->id.'/archive', ['archived' => true, 'revision' => 1, 'note' => 'Pengujian'])->assertForbidden();
            $this->get('/feedback/export?format=md')->assertForbidden();
        }
        $this->assertDatabaseCount('feedback_reports', 8);
        $this->assertDatabaseCount('feedback_comments', 8);
    }

    public function test_authenticated_images_are_visible_to_participants_and_archive_revokes_direct_access(): void
    {
        $u = User::factory()->create();
        $manager = User::factory()->create(['role_code' => 'DEVELOPER']);
        $f = $this->create($u, ['photos' => [UploadedFile::fake()->image('screen.png')]]);
        $a = $f->attachments()->firstOrFail();
        $this->actingAs(User::factory()->create())->get('/attachments/'.$a->id)->assertOk();
        $this->actingAs($manager)->post('/feedback/'.$f->id.'/archive', ['archived' => true, 'revision' => 1, 'note' => 'Arsip sementara'])->assertRedirect();
        $this->actingAs($u)->get('/feedback/'.$f->id)->assertForbidden();
        $this->get('/attachments/'.$a->id)->assertForbidden();
        $this->get('/feedback?archived=1')->assertInertia(fn (Assert $p) => $p->has('records.data', 0));
        $this->actingAs($manager)->get('/attachments/'.$a->id)->assertOk();
        $this->post('/feedback/'.$f->id.'/archive', ['archived' => false, 'revision' => 2, 'note' => 'Lanjut uji'])->assertRedirect();
        $this->actingAs($u)->get('/attachments/'.$a->id)->assertOk();
        auth()->logout();
        $this->get('/attachments/'.$a->id)->assertRedirect('/login');
    }

    public function test_submission_and_comment_retries_do_not_duplicate_files_history_or_notifications(): void
    {
        $u = User::factory()->create();
        User::factory()->create(['role_code' => 'SUPERADMIN']);
        $d = $this->data(['photos' => [UploadedFile::fake()->image('screen.png')]]);
        $this->actingAs($u)->post('/feedback', $d)->assertRedirect();
        $this->post('/feedback', $d)->assertRedirect();
        $f = FeedbackReport::firstOrFail();
        $this->assertDatabaseCount('feedback_reports', 1);
        $this->assertCount(1, $f->attachments);
        $this->assertCount(1, $f->events);
        $d = ['body' => 'Bukti tambahan untuk pengujian', 'submission_key' => (string) Str::uuid(), 'photos' => [UploadedFile::fake()->image('comment.png')]];
        $this->post('/feedback/'.$f->id.'/comments', $d)->assertRedirect();
        $this->post('/feedback/'.$f->id.'/comments', $d)->assertRedirect();
        $this->assertDatabaseCount('feedback_comments', 1);
        $this->assertDatabaseCount('attachments', 2);
        $this->assertDatabaseCount('notification_outboxes', 1);
    }

    public function test_every_status_requires_manager_and_real_changes_keep_actor_reason_and_revision(): void
    {
        $u = User::factory()->create();
        $f = $this->create($u);
        $manager = User::factory()->create(['role_code' => 'DEVELOPER']);
        foreach (array_keys(FeedbackReport::STATUSES) as $status) {
            $r = $f->fresh()->revision;
            $this->actingAs($manager)->post('/feedback/'.$f->id.'/status', ['revision' => $r, 'status' => $status, 'note' => 'Ringkasan perubahan atau cara pengujian'])->assertRedirect();
            $this->assertSame($status, $f->fresh()->status);
        }
        $r = $f->fresh()->revision;
        $count = $f->events()->count();
        $this->post('/feedback/'.$f->id.'/status', ['revision' => $r, 'status' => 're_open'])->assertRedirect();
        $this->assertSame($count, $f->events()->count());
        $this->post('/feedback/'.$f->id.'/status', ['revision' => $r, 'status' => 'closed'])->assertSessionHasErrors('note');
        $this->post('/feedback/'.$f->id.'/status', ['revision' => 1, 'status' => 'closed', 'note' => 'Stale update'])->assertSessionHasErrors('action');
        $this->assertSame('re_open', $f->fresh()->status);
        $this->assertSame(6, $f->events()->where('action', 'status_changed')->count());
    }

    public function test_backlog_owner_edits_keep_history_and_other_owners_or_processed_reports_are_denied(): void
    {
        $u = User::factory()->create();
        $f = $this->create($u);
        $d = $this->data(['title' => 'Judul diperbaiki', 'revision' => 1]);
        $this->actingAs(User::factory()->create())->patch('/feedback/'.$f->id, $d)->assertForbidden();
        $this->actingAs($u)->patch('/feedback/'.$f->id, $d)->assertRedirect();
        $this->assertSame('Kendala prepilot', $f->events()->where('action', 'edited')->firstOrFail()->data['before']['title']);
        $this->patch('/feedback/'.$f->id, $d)->assertSessionHasErrors('action');
        $manager = User::factory()->create(['role_code' => 'SUPERADMIN']);
        $this->actingAs($manager)->post('/feedback/'.$f->id.'/status', ['revision' => 2, 'status' => 'in_progress', 'note' => 'Mulai pengerjaan'])->assertRedirect();
        $this->actingAs($u)->patch('/feedback/'.$f->id, [...$d, 'revision' => 3])->assertForbidden();
    }

    public function test_bug_fields_types_images_limits_and_foreign_removals_are_validated(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u);
        $this->post('/feedback', $this->data(['steps' => '', 'actual_result' => '', 'expected_result' => '']))->assertSessionHasErrors(['expected_result'])->assertSessionDoesntHaveErrors(['steps', 'actual_result']);
        foreach (['idea', 'other'] as $type) {
            $this->post('/feedback', $this->data(['type' => $type, 'steps' => '', 'actual_result' => '', 'expected_result' => '']))->assertRedirect();
        }
        $this->post('/feedback', $this->data(['photos' => [UploadedFile::fake()->create('evil.svg', 1, 'image/svg+xml')]]))->assertSessionHasErrors('photos.0');
        $this->post('/feedback', $this->data(['photos' => array_map(fn ($i) => UploadedFile::fake()->image($i.'.png'), range(1, 6))]))->assertSessionHasErrors('photos');
        $this->post('/feedback', $this->data(['photos' => [UploadedFile::fake()->image('large.png')->size(10241)]]))->assertSessionHasErrors('photos.0');
        $f = $this->create($u, ['photos' => [UploadedFile::fake()->image('image.png')]]);
        $this->patch('/feedback/'.$f->id, $this->data(['revision' => 1, 'remove_photos' => [999999]]))->assertSessionHasErrors('photos');
        $this->assertCount(1, $f->attachments);
    }

    public function test_simplified_form_accepts_no_legacy_fields_and_retains_expected_result_for_each_type(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u)->get('/feedback/create')->assertInertia(fn (Assert $p) => $p->where('pages./services', 'Layanan'));
        foreach (array_keys(FeedbackReport::TYPES) as $type) {
            $data = collect($this->data(['type' => $type]))->except(['steps', 'actual_result'])->all();
            $this->actingAs($u)->post('/feedback', $data)->assertRedirect();
            $f = FeedbackReport::latest('id')->firstOrFail();
            $this->assertNull($f->steps);
            $this->assertNull($f->actual_result);
            $this->assertNull($f->scenario_code);
            $this->assertSame('Formulir tampil', $f->expected_result);
        }
        $this->post('/feedback', $this->data(['page' => '/unknown-module']))->assertSessionHasErrors('page');
    }

    public function test_simplified_edit_preserves_legacy_evidence_and_allows_the_existing_module(): void
    {
        $u = User::factory()->create();
        $f = $this->create($u, ['scenario_code' => 'LEGACY-QA']);
        $f->update(['page' => '/old-module']);
        $this->get('/feedback/'.$f->id.'/edit')->assertInertia(fn (Assert $p) => $p->where('pages./old-module', '/old-module'));
        $data = collect($this->data(['title' => 'Judul ringkas terbaru', 'page' => '/old-module', 'revision' => 1]))->except(['steps', 'actual_result', 'scenario_code'])->all();
        $this->patch('/feedback/'.$f->id, $data)->assertRedirect();
        $this->assertSame('LEGACY-QA', $f->fresh()->scenario_code);
        $this->assertSame('Buka halaman kendaraan dan ajukan', $f->fresh()->steps);
        $this->assertSame('Tombol tidak merespons', $f->fresh()->actual_result);
        $this->assertSame('/old-module', $f->fresh()->page);
        $this->assertSame('/old-module', $f->events()->where('action', 'edited')->firstOrFail()->data['before']['page']);
    }

    public function test_filters_counts_pagination_and_exports_include_discussion_evidence_and_history(): void
    {
        $u = User::factory()->create();
        $f = $this->create($u, ['scenario_code' => 'ADM-TEST', 'photos' => [UploadedFile::fake()->image('image.png')]]);
        $this->post('/feedback/'.$f->id.'/comments', ['body' => 'Hasil pengujian dari peserta lain', 'submission_key' => (string) Str::uuid()])->assertRedirect();
        $m = User::factory()->create(['role_code' => 'DEVELOPER']);
        $this->actingAs($m)->get('/feedback?q=Kendala&type=bug&page=%2Fvehicles')->assertInertia(fn (Assert $p) => $p->has('records.data', 1)->where('counts.backlog', 1)->where('canManage', true));
        foreach (['md', 'csv'] as $format) {
            $response = $this->get('/feedback/export?format='.$format)->assertOk();
            $body = $response->streamedContent();
            $this->assertStringContainsString('ADM-TEST', $body);
            $this->assertStringContainsString('Hasil pengujian dari peserta lain', $body);
            $this->assertStringContainsString('/attachments/', $body);
            $this->assertStringContainsString('created', $body);
        }
    }

    public function test_audit_failure_rolls_back_feedback_and_private_image(): void
    {
        $u = User::factory()->create();
        AuditEvent::creating(fn () => throw new \RuntimeException('Audit unavailable'));
        try {
            $this->withoutExceptionHandling()->actingAs($u)->post('/feedback', $this->data(['photos' => [UploadedFile::fake()->image('image.png')]]));
        } catch (\RuntimeException $e) {
            $this->assertSame('Audit unavailable', $e->getMessage());
        } finally {
            AuditEvent::flushEventListeners();
        }
        $this->assertDatabaseCount('feedback_reports', 0);
        $this->assertDatabaseCount('attachments', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_system_roles_do_not_become_heads_or_inherit_business_decisions(): void
    {
        foreach (['SUPERADMIN', 'DEVELOPER'] as $role) {
            $u = User::factory()->create(['role_code' => $role, 'department' => null, 'capabilities' => Organization::CAPABILITIES]);
            $this->assertFalse($u->isHead());
            $this->assertTrue($u->canManageFeedback());
            $this->assertSame($role === 'SUPERADMIN', $u->hasCapability('manage_users'));
            $this->actingAs($u)->get('/adm/dashboard')->assertForbidden();
            $this->post('/broadcasts', ['title' => 'Judul', 'body' => 'Pesan'])->assertForbidden();
            $this->get('/admin/users')->assertStatus($role === 'SUPERADMIN' ? 200 : 403);
            $this->get('/admin/data-readiness')->assertStatus($role === 'SUPERADMIN' ? 200 : 403);
        }
        $this->assertCount(23, Organization::ROLES);
        $this->assertCount(25, Organization::roles());
    }

    public function test_ordinary_admin_cannot_create_reset_change_or_disable_system_accounts(): void
    {
        $admin = User::factory()->create(['capabilities' => ['manage_users']]);
        $system = User::factory()->create(['role_code' => 'SUPERADMIN']);
        $this->actingAs($admin)->post('/admin/users', ['employee_id' => 'forbidden', 'name' => 'Forbidden', 'password' => 'Test-password-12', 'role_code' => 'DEVELOPER'])->assertForbidden();
        $this->patch('/admin/users/'.$system->id, ['name' => 'Changed', 'role_code' => 'SUPERADMIN', 'active' => true, 'capabilities' => [], 'password' => 'Test-password-12'])->assertForbidden();
        $this->assertSame('SUPERADMIN', $system->fresh()->role_code);
    }

    public function test_superadmin_can_create_system_accounts_and_revoke_sessions_after_rights_change(): void
    {
        config(['session.driver' => 'database']);
        $s = User::factory()->create(['role_code' => 'SUPERADMIN']);
        $this->actingAs($s)->post('/admin/users', ['employee_id' => 'developer.prepilot', 'name' => 'Developer', 'password' => 'Test-password-12', 'role_code' => 'DEVELOPER'])->assertRedirect();
        $d = User::where('employee_id', 'developer.prepilot')->firstOrFail();
        $this->assertTrue($d->must_change_password);
        DB::table('sessions')->insert(['id' => 'rights-session', 'user_id' => $d->id, 'payload' => '', 'last_activity' => time()]);
        $this->patch('/admin/users/'.$d->id, ['name' => 'Developer', 'role_code' => 'AR_OFFICER', 'active' => true, 'capabilities' => []])->assertRedirect();
        $this->assertDatabaseMissing('sessions', ['id' => 'rights-session']);
        $this->patch('/admin/users/'.$s->id, ['name' => 'Superadmin', 'role_code' => 'AR_OFFICER', 'active' => true, 'capabilities' => ['manage_users']])->assertSessionHasErrors('action');
        $this->assertSame('SUPERADMIN', $s->fresh()->role_code);
    }
}
