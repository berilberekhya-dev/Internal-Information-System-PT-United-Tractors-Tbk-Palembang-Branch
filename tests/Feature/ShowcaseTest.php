<?php

namespace Tests\Feature;

use App\Models\AuditEvent;
use App\Models\EmployeeAchievement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ShowcaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
    }

    private function data(User $u, array $extra = []): array
    {
        return [...['user_id' => $u->id, 'kind' => 'training', 'title' => 'Pelatihan pengelolaan perangkat', 'issuer' => 'Penyelenggara contoh', 'achieved_on' => '2026-10-01', 'description' => 'Data fiktif untuk pengujian.', 'published' => false], ...$extra];
    }

    public function test_published_showcase_is_visible_cross_department_without_exposing_account_data(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $employee = User::factory()->create(['department' => 'Service']);
        $reader = User::factory()->create(['role_code' => 'AR_OFFICER', 'department' => 'ADM']);
        $this->actingAs($editor)->post('/showcase', $this->data($employee, ['published' => true]))->assertRedirect();
        $row = EmployeeAchievement::firstOrFail();
        $this->actingAs($reader)->get('/showcase')->assertInertia(fn (Assert $page) => $page->component('Showcase')->has('records.data', 1)->where('canManage', false)->missing('records.data.0.employee.capabilities')->missing('records.data.0.employee.employee_id'));
        $this->get('/beranda')->assertInertia(fn (Assert $page) => $page->has('showcase', 1)->where('showcase.0.id', $row->id));
        $this->get('/showcase/'.$row->id)->assertOk();
    }

    public function test_editorial_drafts_and_files_are_private_even_to_heads_and_subject_employee(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $subject = User::factory()->create();
        $this->actingAs($editor)->post('/showcase', $this->data($subject, ['certificate' => UploadedFile::fake()->image('certificate.png')]))->assertRedirect();
        $row = EmployeeAchievement::firstOrFail();
        $file = $row->attachments()->firstOrFail();
        $this->get('/attachments/'.$file->id)->assertOk();
        foreach ([$subject, User::factory()->create(['role_code' => 'ADH', 'department' => 'ADM'])] as $reader) {
            $this->actingAs($reader)->get('/showcase')->assertInertia(fn (Assert $page) => $page->has('records.data', 0));
            $this->get('/showcase/'.$row->id)->assertForbidden();
            $this->get('/showcase/'.$row->id.'/edit')->assertForbidden();
            $this->get('/attachments/'.$file->id)->assertForbidden();
            $this->get('/attachments/'.$file->id.'?download=1')->assertForbidden();
            $this->post('/showcase', $this->data($subject))->assertForbidden();
            $this->patch('/showcase/'.$row->id, $this->data($subject, ['published' => true]))->assertForbidden();
        }
    }

    public function test_publish_then_withdraw_revokes_direct_file_access_and_keeps_evidence_and_audit(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $reader = User::factory()->create();
        $this->actingAs($editor)->post('/showcase', $this->data($reader, ['certificate' => UploadedFile::fake()->image('certificate.png')]))->assertRedirect();
        $row = EmployeeAchievement::firstOrFail();
        $file = $row->attachments()->firstOrFail();
        $this->patch('/showcase/'.$row->id, $this->data($reader, ['published' => true]))->assertRedirect();
        $this->actingAs($reader)->get('/attachments/'.$file->id)->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $this->get('/attachments/'.$file->id.'?download=1')->assertOk();
        $this->actingAs($editor)->patch('/showcase/'.$row->id, $this->data($reader))->assertRedirect();
        $this->actingAs($reader)->get('/attachments/'.$file->id)->assertForbidden();
        $this->get('/beranda')->assertInertia(fn (Assert $page) => $page->has('showcase', 0));
        Storage::disk('local')->assertExists($file->path);
        $this->assertDatabaseHas('audit_events', ['action' => 'showcase.published', 'actor_id' => $editor->id]);
        $this->assertDatabaseHas('audit_events', ['action' => 'showcase.withdrawn', 'actor_id' => $editor->id]);
    }

    public function test_invalid_dates_and_files_cannot_replace_saved_evidence(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $this->actingAs($editor)->post('/showcase', $this->data($editor, ['certificate' => UploadedFile::fake()->image('certificate.png')]))->assertRedirect();
        $row = EmployeeAchievement::firstOrFail();
        $file = $row->attachments()->firstOrFail();
        $this->patch('/showcase/'.$row->id, $this->data($editor, ['expires_on' => '2026-09-01', 'certificate' => UploadedFile::fake()->image('replacement.png')]))->assertSessionHasErrors('expires_on');
        $this->patch('/showcase/'.$row->id, $this->data($editor, ['certificate' => UploadedFile::fake()->create('script.html', 1, 'text/html')]))->assertSessionHasErrors('certificate');
        $this->patch('/showcase/'.$row->id, $this->data($editor, ['certificate' => UploadedFile::fake()->create('large.pdf', 10241, 'application/pdf')]))->assertSessionHasErrors('certificate');
        $this->assertSame($file->id, $row->attachments()->firstOrFail()->id);
        Storage::disk('local')->assertExists($file->path);
    }

    public function test_replacing_and_removing_certificate_preserves_one_attachment_and_audits_changes(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $this->actingAs($editor)->post('/showcase', $this->data($editor, ['certificate' => UploadedFile::fake()->image('old.png')]))->assertRedirect();
        $row = EmployeeAchievement::firstOrFail();
        $old = $row->attachments()->firstOrFail();
        $this->patch('/showcase/'.$row->id, $this->data($editor, ['certificate' => UploadedFile::fake()->image('new.png')]))->assertRedirect();
        $this->assertSame(1, $row->attachments()->count());
        Storage::disk('local')->assertMissing($old->path);
        $new = $row->attachments()->firstOrFail();
        $this->patch('/showcase/'.$row->id, $this->data($editor, ['remove_certificate' => true]))->assertRedirect();
        $this->assertSame(0, $row->attachments()->count());
        Storage::disk('local')->assertMissing($new->path);
        $this->assertSame(2, AuditEvent::where('action', 'showcase.updated')->count());
    }

    public function test_filters_pagination_home_limit_and_unauthenticated_access(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $subject = User::factory()->create(['name' => 'Nama Rekan Service', 'department' => 'Service']);
        for ($i = 0; $i < 14; $i++) {
            EmployeeAchievement::create([...$this->data($subject, ['published' => true]), 'published_at' => now()->subMinutes($i), 'created_by' => $editor->id]);
        }
        $this->get('/showcase')->assertRedirect('/masuk');
        $this->actingAs($subject)->get('/showcase?q=Rekan&department=Service&kind=training')->assertInertia(fn (Assert $page) => $page->has('records.data', 12)->where('records.total', 14)->where('records.last_page', 2));
        $this->get('/showcase?department=ADM')->assertInertia(fn (Assert $page) => $page->has('records.data', 0));
        $this->get('/beranda')->assertInertia(fn (Assert $page) => $page->has('showcase', 3));
        $this->get('/showcase?kind=invalid')->assertSessionHasErrors('kind');
    }

    public function test_pdf_download_and_rollback_do_not_lose_original_evidence(): void
    {
        $editor = User::factory()->create(['capabilities' => ['manage_information']]);
        $pdf = UploadedFile::fake()->createWithContent('uji.pdf', "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF");
        $this->actingAs($editor)->post('/showcase', $this->data($editor, ['published' => true, 'certificate' => $pdf]))->assertRedirect();
        $row = EmployeeAchievement::firstOrFail();
        $old = $row->attachments()->firstOrFail();
        $this->assertSame('application/pdf', $old->mime);
        $this->get('/attachments/'.$old->id.'?download=1')->assertOk()->assertHeader('Content-Disposition', 'attachment; filename=uji.pdf');
        $before = Storage::disk('local')->allFiles();
        AuditEvent::creating(function ($event) {
            if ($event->action === 'showcase.updated') {
                throw new \RuntimeException('Simulated audit write failure');
            }
        });
        $this->withoutExceptionHandling();
        try {
            $this->patch('/showcase/'.$row->id, $this->data($editor, ['certificate' => UploadedFile::fake()->image('replacement.png')]));
            $this->fail('Expected the transaction to fail');
        } catch (\RuntimeException $error) {
            $this->assertSame('Simulated audit write failure', $error->getMessage());
        } finally {
            AuditEvent::flushEventListeners();
        }
        $this->assertSame($old->id, $row->attachments()->firstOrFail()->id);
        $this->assertTrue($row->fresh()->published);
        $this->assertSame($before, Storage::disk('local')->allFiles());
    }
}
