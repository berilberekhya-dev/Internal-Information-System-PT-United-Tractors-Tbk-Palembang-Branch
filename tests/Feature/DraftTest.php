<?php

namespace Tests\Feature;

use App\Models\Attachment;
use App\Models\CaseRecord;
use App\Models\PortalDraft;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\CaseService;
use App\Services\DraftService;
use App\Services\VehicleService;
use App\Support\InspectionCatalog;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class DraftTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Queue::fake();
        Storage::fake('local');
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function inspectionData(Vehicle $v): array
    {
        $kind = InspectionCatalog::kind($v);
        $answers = [];
        foreach (InspectionCatalog::fields($kind, $v) as $f) {
            $answers[$f['key']] = $f['optional'] ? 'na' : 'ok';
        }

        return ['vehicle_id' => $v->id, 'submission_key' => (string) Str::uuid(), 'purpose' => 'Draft inspection integration', 'snapshot_version' => $v->version, 'inspection_day' => InspectionCatalog::day(), 'inspection_kind' => $kind, 'inspection_metadata' => ['odometer' => 1000], 'answers' => $answers, 'fitness' => ['rest' => 'gt6', 'no_drowsy_medication' => true, 'no_concentration_issue' => true, 'healthy' => true, 'driver_ready' => true], 'conclusion' => 'fit', 'consent' => ['unit' => true, 'fitness' => true, 'risk' => true]];
    }

    public function test_vehicle_and_refresh_drafts_preserve_evidence_and_approval_responsibility(): void
    {
        $u = User::factory()->create();
        $approver = User::factory()->create();
        $v = $this->vehicle($approver);
        $data = $this->inspectionData($v);
        $d = $this->photo($u, $this->draft($u, 'vehicle', $v->id, $data));
        $original = Attachment::find($d['photos'][0]['id']);
        $this->post('/vehicle-requests', [...$data, 'draft_id' => $d['id'], 'draft_revision' => $d['revision']])->assertSessionHasNoErrors()->assertRedirect();
        $request = VehicleRequest::firstOrFail();
        $this->assertSame('pending', $request->status);
        $this->assertNull($v->fresh()->current_borrower_id);
        $this->assertSame('vehicle_request', $original->fresh()->owner_type);
        $refresh = $this->photo($u, $this->draft($u, 'vehicle_refresh', $request->id, $data));
        $this->post('/vehicle-requests/'.$request->id.'/refresh', [...$data, 'draft_id' => $refresh['id'], 'draft_revision' => $refresh['revision']])->assertRedirect();
        $this->assertSame(1, $request->revisions()->count());
        $this->assertSame(2, $request->attachments()->count());
        $this->assertSame('submitted', PortalDraft::find($refresh['id'])->state);
        app(VehicleService::class)->decide($approver, $request->fresh(), true, null);
        $this->assertSame($u->id, $v->fresh()->current_borrower_id);
        Storage::disk('local')->assertExists($original->path);
    }

    public function test_permission_change_and_expiry_block_resume_without_destroying_evidence(): void
    {
        $reporter = User::factory()->create();
        $pic = User::factory()->create();
        $other = User::factory()->create();
        $team = Team::create(['code' => 'GA', 'name' => 'General Affairs']);
        $team->users()->attach([$pic->id, $other->id]);
        $s = app(CaseService::class);
        $c = $s->create($reporter, ['kind' => 'finding', 'title' => 'Repair needed', 'description' => 'Needs attention', 'team_id' => $team->id], [UploadedFile::fake()->image('before.jpg')]);
        $s->assign($pic, $c, $pic->id);
        $d = $this->photo($pic, $this->draft($pic, 'resolution', $c->id));
        $s->assign($other, $c->fresh(), $other->id);
        $this->actingAs($pic)->getJson('/drafts/'.$d['id'])->assertForbidden();
        $this->get('/attachments/'.$d['photos'][0]['id'])->assertForbidden();
        $this->deleteJson('/drafts/'.$d['id'], ['revision' => $d['revision']])->assertOk();
        $expired = $this->photo($pic, $this->draft($pic));
        Carbon::setTestNow(now()->addDays(8));
        $this->getJson('/drafts/'.$expired['id'])->assertGone();
        $this->get('/attachments/'.$expired['photos'][0]['id'])->assertForbidden();
        $this->assertSame('draft', Attachment::find($expired['photos'][0]['id'])->owner_type);
    }

    private function draft(User $u, string $type = 'finding', ?int $parent = null, array $payload = ['title' => 'Saved report']): array
    {
        return $this->actingAs($u)->postJson('/drafts', ['type' => $type, 'parent_id' => $parent, 'payload' => $payload])->assertCreated()->json();
    }

    private function photo(User $u, array $d, ?string $key = null): array
    {
        return $this->actingAs($u)->postJson('/drafts/'.$d['id'].'/photos', ['revision' => $d['revision'], 'client_key' => $key ?? (string) Str::uuid(), 'photo' => UploadedFile::fake()->image('original.jpg')])->assertOk()->json();
    }

    private function vehicle(User $u): Vehicle
    {
        return Vehicle::create(['plate' => 'TEST-'.Str::random(6), 'name' => 'Test vehicle', 'kind' => 'shared', 'approver_id' => $u->id, 'optional_equipment' => []])->fresh();
    }

    public function test_draft_payload_and_photos_are_private_and_consent_is_never_stored(): void
    {
        $u = User::factory()->create();
        $other = User::factory()->create();
        $d = $this->draft($u, payload: ['title' => 'Private title', 'consent' => ['unit' => true]]);
        $this->assertArrayNotHasKey('consent', $d['payload']);
        $d = $this->photo($u, $d);
        $this->actingAs($other)->getJson('/drafts')->assertJsonCount(0, 'items');
        $this->getJson('/drafts/'.$d['id'])->assertForbidden();
        $this->patchJson('/drafts/'.$d['id'], ['revision' => $d['revision'], 'payload' => ['title' => 'Stolen']])->assertForbidden();
        $this->deleteJson('/drafts/'.$d['id'], ['revision' => $d['revision']])->assertForbidden();
        $this->get('/attachments/'.$d['photos'][0]['id'])->assertForbidden();
        $this->postJson('/drafts', ['type' => 'finding', 'payload' => ['title' => 'Copy'], 'copy_from' => $d['id']])->assertForbidden();
        $this->actingAs($u)->get('/attachments/'.$d['photos'][0]['id'])->assertOk()->assertHeader('Cache-Control', 'no-store, private');
    }

    public function test_revision_conflicts_and_upload_retries_do_not_overwrite_or_duplicate(): void
    {
        $u = User::factory()->create();
        $d = $this->draft($u);
        $new = $this->patchJson('/drafts/'.$d['id'], ['revision' => 1, 'payload' => ['title' => 'Newer tab']])->assertOk()->json();
        $this->patchJson('/drafts/'.$d['id'], ['revision' => 1, 'payload' => ['title' => 'Old tab']])->assertConflict();
        $this->assertSame('Newer tab', PortalDraft::find($d['id'])->payload['title']);
        $key = (string) Str::uuid();
        $photo = $this->photo($u, $new, $key);
        $retry = $this->photo($u, $new, $key);
        $this->assertSame($photo['revision'], $retry['revision']);
        $this->assertCount(1, $retry['photos']);
        $this->deleteJson('/drafts/'.$d['id'].'/photos/'.$photo['photos'][0]['id'], ['revision' => 1])->assertConflict();
        $this->deleteJson('/drafts/'.$d['id'].'/photos/'.$photo['photos'][0]['id'], ['revision' => $photo['revision']])->assertOk()->assertJsonCount(0, 'photos');
    }

    public function test_limit_and_expiry_do_not_count_inactive_drafts(): void
    {
        $u = User::factory()->create();
        for ($i = 0; $i < 10; $i++) {
            $this->draft($u);
        }
        $this->postJson('/drafts', ['type' => 'finding', 'payload' => ['title' => 'Eleventh']])->assertUnprocessable();
        Carbon::setTestNow(now()->addDays(8));
        $this->getJson('/drafts')->assertJsonCount(0, 'items');
        $this->assertSame(10, app(DraftService::class)->expire());
        $this->draft($u);
    }

    public function test_midnight_and_vehicle_versions_require_new_inspection_without_losing_purpose(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-10-02 16:59:00', 'UTC'));
        $u = User::factory()->create();
        $v = $this->vehicle($u);
        $d = $this->draft($u, 'vehicle', $v->id, ['purpose' => 'Visit warehouse', 'inspection_metadata' => ['notes' => 'Keep this note', 'odometer' => 1200], 'answers' => ['tyres' => 'ok'], 'fitness' => ['rest' => 'gt6'], 'conclusion' => 'fit', 'consent' => ['unit' => true]]);
        $d = $this->photo($u, $d);
        $old = $d['revision'];
        Carbon::setTestNow(now()->addMinutes(2));
        $fresh = $this->getJson('/drafts/'.$d['id'])->assertOk()->assertJsonPath('invalidated', true)->assertJsonCount(0, 'photos')->json();
        $this->assertGreaterThan($old, $fresh['revision']);
        $this->assertSame('Visit warehouse', $fresh['payload']['purpose']);
        $this->assertSame('Keep this note', $fresh['payload']['inspection_metadata']['notes']);
        $this->assertArrayNotHasKey('fitness', $fresh['payload']);
        $this->assertArrayNotHasKey('answers', $fresh['payload']);
        $v->increment('version');
        $this->patchJson('/drafts/'.$d['id'], ['revision' => $fresh['revision'], 'payload' => ['purpose' => 'Unsafe reuse']])->assertConflict();
    }

    public function test_case_submission_atomically_adopts_original_evidence_and_retry_returns_same_case(): void
    {
        $u = User::factory()->create();
        $team = Team::create(['code' => 'GA', 'name' => 'General Affairs']);
        $data = ['kind' => 'finding', 'title' => 'Floor hazard', 'description' => 'A loose tile needs repair', 'team_id' => $team->id];
        $d = $this->photo($u, $this->draft($u, payload: $data));
        $a = Attachment::find($d['photos'][0]['id']);
        $path = $a->path;
        $hash = $a->sha256;
        $submit = [...$data, 'draft_id' => $d['id'], 'draft_revision' => $d['revision']];
        $first = $this->post('/cases', $submit)->assertRedirect();
        $url = $first->headers->get('Location');
        $this->post('/cases', $submit)->assertRedirect($url);
        $this->assertSame(1, CaseRecord::count());
        $this->assertSame('submitted', PortalDraft::find($d['id'])->state);
        $a->refresh();
        $this->assertSame('case', $a->owner_type);
        $this->assertSame($path, $a->path);
        $this->assertSame($hash, hash_file('sha256', Storage::disk('local')->path($path)));
        Carbon::setTestNow(now()->addDays(8));
        app(DraftService::class)->expire();
        Storage::disk('local')->assertExists($path);
    }

    public function test_failed_final_submission_retains_draft_and_photo(): void
    {
        $u = User::factory()->create();
        $d = $this->photo($u, $this->draft($u));
        $this->postJson('/cases', ['kind' => 'finding', 'title' => 'x', 'description' => 'bad', 'draft_id' => $d['id'], 'draft_revision' => $d['revision']])->assertUnprocessable();
        $this->assertSame('active', PortalDraft::find($d['id'])->state);
        $this->assertSame('draft', Attachment::find($d['photos'][0]['id'])->owner_type);
        $this->assertSame(0, CaseRecord::count());
    }

    public function test_private_copy_keeps_original_bytes_on_independent_paths(): void
    {
        $u = User::factory()->create();
        $d = $this->photo($u, $this->draft($u));
        $first = Attachment::find($d['photos'][0]['id']);
        $copy = $this->postJson('/drafts', ['type' => 'finding', 'payload' => ['title' => 'My unsaved version'], 'copy_from' => $d['id']])->assertCreated()->json();
        $second = Attachment::find($copy['photos'][0]['id']);
        $this->assertNotSame($first->path, $second->path);
        $this->assertSame($first->sha256, $second->sha256);
        $this->deleteJson('/drafts/'.$d['id'], ['revision' => $d['revision']])->assertOk();
        Storage::disk('local')->assertExists($second->path);
    }

    public function test_resolution_resume_checks_pic_and_final_result_stays_open_until_reporter_accepts(): void
    {
        $reporter = User::factory()->create();
        $pic = User::factory()->create();
        $other = User::factory()->create();
        $team = Team::create(['code' => 'GA', 'name' => 'General Affairs']);
        $team->users()->attach([$pic->id, $other->id]);
        $s = app(CaseService::class);
        $c = $s->create($reporter, ['kind' => 'finding', 'title' => 'Unsafe area', 'description' => 'Needs attention', 'team_id' => $team->id], [UploadedFile::fake()->image('before.jpg')]);
        $s->assign($pic, $c, $pic->id);
        $d = $this->photo($pic, $this->draft($pic, 'resolution', $c->id, ['resolution' => 'Area repaired and inspected']));
        $this->post('/cases/'.$c->id.'/resolve', ['resolution' => 'Area repaired and inspected', 'draft_id' => $d['id'], 'draft_revision' => $d['revision']])->assertRedirect();
        $c->refresh();
        $this->assertSame('open', $c->status);
        $this->assertSame('awaiting_verification', $c->stage);
        $this->post('/cases/'.$c->id.'/resolve', ['resolution' => 'Area repaired and inspected', 'draft_id' => $d['id'], 'draft_revision' => $d['revision']])->assertRedirect();
        $this->assertSame(1, $c->events()->where('action', 'resolved')->count());
        $this->actingAs($other)->postJson('/drafts', ['type' => 'resolution', 'parent_id' => $c->id, 'payload' => ['resolution' => 'Unauthorized']])->assertForbidden();
    }

    public function test_upload_validation_and_vehicle_stale_submission_keep_evidence(): void
    {
        $u = User::factory()->create();
        $v = $this->vehicle($u);
        $d = $this->draft($u, 'vehicle', $v->id);
        $this->postJson('/drafts/'.$d['id'].'/photos', ['revision' => $d['revision'], 'client_key' => (string) Str::uuid(), 'photo' => UploadedFile::fake()->create('unsafe.svg', 20, 'image/svg+xml')])->assertUnprocessable();
        $d = $this->photo($u, $d);
        $v->increment('version');
        $service = app(DraftService::class);
        try {
            $service->consume($u, $d['id'], $d['revision'], 'vehicle', $v->id, fn () => '/should-not-run');
            $this->fail('Stale inspection accepted');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('draft', $e->errors());
        }
        $this->assertSame('active', PortalDraft::find($d['id'])->state);
        $this->assertSame('draft', Attachment::find($d['photos'][0]['id'])->owner_type);
    }

    public function test_photo_optional_it_resolution_draft_is_consumed_once_and_findings_keep_draft_after_rejection(): void
    {
        $pic = User::factory()->create();
        $reporter = User::factory()->create();
        $team = Team::create(['code' => 'IT', 'name' => 'IT']);
        $team->users()->attach($pic);
        $service = app(CaseService::class);
        foreach (['it', 'finding'] as $kind) {
            $case = $service->create($reporter, ['kind' => $kind, 'title' => 'Resolution proof', 'description' => 'Test result', 'team_id' => $team->id], [UploadedFile::fake()->image('before.jpg')]);
            $service->assign($pic, $case, $pic->id);
            $draft = $this->draft($pic, 'resolution', $case->id, ['resolution' => 'dah selesai ya']);
            $data = ['resolution' => 'dah selesai ya', 'draft_id' => $draft['id'], 'draft_revision' => $draft['revision']];
            $url = '/cases/'.$case->id.'/resolve';
            if ($kind === 'finding') {
                $this->post($url, $data)->assertSessionHasErrors('action');
                $this->assertSame('in_progress', $case->fresh()->stage);
                $this->assertSame('active', PortalDraft::findOrFail($draft['id'])->state);
                $draft = $this->photo($pic, $draft);
                $data['draft_revision'] = $draft['revision'];
            }
            $this->post($url, $data)->assertRedirect()->assertSessionHasNoErrors();
            $this->assertSame('open', $case->fresh()->status);
            $this->assertSame('awaiting_verification', $case->fresh()->stage);
            $this->post($url, $data)->assertRedirect()->assertSessionHasNoErrors();
            $this->assertSame(1, $case->events()->where('action', 'resolved')->count());
            $this->assertSame('submitted', PortalDraft::findOrFail($draft['id'])->state);
        }
    }
}
