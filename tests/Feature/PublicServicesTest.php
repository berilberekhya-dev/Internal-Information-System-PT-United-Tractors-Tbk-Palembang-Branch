<?php

namespace Tests\Feature;

use App\Models\CaseRecord;
use App\Models\FeedbackReport;
use App\Models\GateDevice;
use App\Models\GateGuard;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Support\InspectionCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Page;
use Tests\TestCase;

class PublicServicesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        config(['public_services.simulation' => true, 'portal.demo' => true]);
        Storage::fake('local');
        Queue::fake();
    }

    private function verify(string $email, bool $profile = true): void
    {
        $response = $this->post('/public/identity/code', ['email' => $email, 'profile' => $profile,
            'name' => $profile ? 'Pegawai QA Baru' : null, 'employee_id' => $profile ? 'QA-010' : null]);
        $response->assertRedirect('/public/identity');
        $code = session('public_challenge.simulation_code');
        $this->assertMatchesRegularExpression('/^[0-9]{6}$/', $code);
        $this->post('/public/identity/verify', ['code' => $code])->assertRedirect();
    }

    public function test_landing_and_mailbox_verification_are_separate_from_portal_auth(): void
    {
        $this->get('/')->assertInertia(fn (Page $page) => $page->component('Public/Landing')->has('services', 5)->where('auth.user', null));
        $this->get('/public/services/it')->assertRedirect('/public/identity');
        $this->get('/public/identity')->assertInertia(fn (Page $page) => $page->component('Public/Identity')->where('requireProfile', true));
        $this->postJson('/public/identity/code', ['email' => 'real@gmail.com'])->assertUnprocessable();
        $this->postJson('/public/identity/code', ['email' => 'test@example.test', 'profile' => true])->assertJsonValidationErrors(['name', 'employee_id']);
        $this->post('/public/identity/code', ['email' => 'test@example.test', 'profile' => true, 'name' => 'Pegawai Baru QA', 'employee_id' => 'QA-310']);
        $code = session('public_challenge.simulation_code');
        $this->postJson('/public/identity/verify', ['code' => $code === '999999' ? '000000' : '999999'])->assertUnprocessable();
        $this->post('/public/identity/verify', ['code' => $code])->assertRedirect('/public/services/it');
        $this->postJson('/public/identity/verify', ['code' => $code])->assertUnprocessable();
        $this->assertGuest();
        $this->assertDatabaseCount('guest_applicants', 1);
        $this->get('/beranda')->assertRedirect('/masuk');
        $this->get('/surat')->assertRedirect('/masuk');
        $this->post('/public/identity/end')->assertRedirect('/');
        $this->get('/public/requests')->assertRedirect('/public/identity');
    }

    public function test_case_and_finding_share_internal_queue_but_respect_mailbox_ownership(): void
    {
        $it = Team::create(['code' => 'IT', 'name' => 'IT']);
        $ga = Team::create(['code' => 'GA', 'name' => 'GA']);
        $pic = User::factory()->create();
        $pic->teams()->attach($it);
        $this->verify('first@example.test');
        $draft = $this->postJson('/public/drafts', ['type' => 'it', 'payload' => ['title' => 'Komputer QA']])->assertCreated()->json();
        $payload = ['title' => 'Komputer QA', 'description' => 'Komputer tidak bisa boot.', 'device_type' => 'PC',
            'draft_id' => $draft['id'], 'draft_revision' => $draft['revision'], 'submission_key' => Str::uuid()->toString()];
        $this->post('/public/services/it', $payload)->assertRedirect();
        $ticket = CaseRecord::where('kind', 'it')->sole();
        $this->post('/public/services/it', $payload)->assertRedirect('/public/requests/it/'.$ticket->id);
        $this->assertSame($it->id, $ticket->team_id);
        $this->assertDatabaseCount('case_records', 1);
        $finding = ['title' => 'Lantai QA', 'description' => 'Lantai licin di lokasi QA.', 'location' => 'Gudang QA',
            'team_id' => $ga->id, 'submission_key' => Str::uuid()->toString()];
        $this->postJson('/public/services/finding', $finding)->assertJsonValidationErrors('action');
        $this->post('/public/services/finding', [...$finding, 'photos' => [UploadedFile::fake()->image('finding.jpg')]])->assertRedirect();
        $file = CaseRecord::where('kind', 'finding')->sole()->attachments()->sole();
        $this->get('/public/attachments/'.$file->id)->assertOk();
        $this->actingAs($pic)->post('/cases/'.$ticket->id.'/assign', ['pic_id' => $pic->id])->assertRedirect();
        $this->post('/cases/'.$ticket->id.'/resolve', ['resolution' => 'Komputer sudah dapat digunakan.'])->assertRedirect();
        $this->post('/public/cases/'.$ticket->id.'/verify', ['accepted' => false, 'reason' => 'Periksa kembali koneksi.'])->assertRedirect();
        $this->assertSame('open', $ticket->fresh()->status);
        $this->post('/cases/'.$ticket->id.'/resolve', ['resolution' => 'Koneksi jaringan sudah diperbaiki.'])->assertRedirect();
        $this->post('/public/cases/'.$ticket->id.'/verify', ['accepted' => true])->assertRedirect();
        $this->assertSame('close', $ticket->fresh()->status);
        $this->assertDatabaseHas('guest_notices', ['guest_applicant_id' => $ticket->guest_applicant_id, 'title' => 'Hasil laporan menunggu verifikasi']);
        $this->verify('second@example.test');
        $this->get('/public/requests/it/'.$ticket->id)->assertNotFound();
        $this->get('/public/attachments/'.$file->id)->assertNotFound();
        $this->postJson('/public/cases/'.$ticket->id.'/verify', ['accepted' => true])->assertNotFound();
        $this->verify('first@example.test', false);
        $this->get('/public/requests/it/'.$ticket->id)->assertInertia(fn (Page $page) => $page->component('Public/RequestDetail')->where('record.status', 'close'));
    }

    public function test_guest_feedback_is_visible_to_manager_and_own_mailbox_only(): void
    {
        $this->verify('feedback@example.test');
        $payload = ['type' => 'bug', 'title' => 'Uji feedback', 'description' => 'Uraian untuk pengujian.',
            'expected_result' => 'Harapan pengujian', 'page' => '/', 'submission_key' => Str::uuid()->toString()];
        $this->post('/public/services/feedback', $payload)->assertRedirect();
        $report = FeedbackReport::sole();
        $this->post('/public/services/feedback', $payload)->assertRedirect('/public/requests/feedback/'.$report->id);
        $this->post('/public/feedback/'.$report->id.'/comments', ['body' => 'Tambahan dari pemohon QA', 'submission_key' => Str::uuid()->toString()])->assertRedirect();
        $this->actingAs(User::factory()->create())->get('/feedback/'.$report->id)->assertForbidden();
        $manager = User::factory()->create(['role_code' => 'DEVELOPER']);
        $this->actingAs($manager)->get('/feedback/'.$report->id)->assertInertia(fn (Page $page) => $page->where('record.guest_applicant.name', 'Pegawai QA Baru')->missing('record.guest_applicant.email'));
        $this->post('/feedback/'.$report->id.'/status', ['status' => 'ready_for_test', 'revision' => $report->revision, 'note' => 'Coba ulangi pengujian.'])->assertRedirect();
        $this->get('/public/requests/feedback/'.$report->id)->assertInertia(fn (Page $page) => $page->where('record.status', 'ready_for_test')->has('record.comments', 1));
    }

    public function test_guest_vehicle_approval_and_gate_require_the_exact_request_and_identity_match(): void
    {
        $this->verify('driver@example.test');
        $approver = User::factory()->create();
        $vehicle = Vehicle::create(['plate' => 'BG QA 777', 'name' => 'Unit QA fiktif', 'kind' => 'shared',
            'approver_id' => $approver->id, 'gate_position' => 'inside', 'optional_equipment' => []]);
        $kind = InspectionCatalog::kind($vehicle);
        $data = ['vehicle_id' => $vehicle->id, 'submission_key' => Str::uuid()->toString(), 'purpose' => 'Perjalanan pengujian',
            'inspection_kind' => $kind, 'inspection_day' => InspectionCatalog::day(), 'snapshot_version' => $vehicle->version ?? 1,
            'inspection_metadata' => ['odometer' => 500], 'answers' => array_fill_keys(array_column(InspectionCatalog::fields($kind, $vehicle), 'key'), 'ok'),
            'fitness' => ['no_drowsy_medication' => true, 'no_concentration_issue' => true, 'healthy' => true, 'driver_ready' => true, 'rest' => 'gt6'],
            'conclusion' => 'fit', 'consent' => ['unit' => true, 'fitness' => true, 'risk' => true]];
        $data['snapshot_version'] = $vehicle->refresh()->version;
        $this->post('/public/vehicles/requests', [...$data, 'photos' => [UploadedFile::fake()->image('qa-unit.jpg')]])->assertRedirect();
        $request = VehicleRequest::sole();
        $this->postJson('/public/vehicles/requests/'.$request->id.'/proof')->assertUnprocessable();
        $this->actingAs($approver)->get('/vehicle-requests/'.$request->id)->assertInertia(fn (Page $page) => $page->where('borrowerNrp', 'QA-010'));
        $this->post('/vehicle-requests/'.$request->id.'/approve')->assertRedirect();
        $this->assertSame('approved', $request->fresh()->status);
        $proofPath = '/public/vehicles/requests/'.$request->id.'/proof';
        $code = $this->postJson($proofPath)->assertOk()->json('code');

        $device = 'qa-'.Str::random(60);
        GateDevice::create(['name' => 'Pos QA', 'token_hash' => hash('sha256', $device), 'paired_at' => now()]);
        $guard = GateGuard::create(['name' => 'Petugas QA', 'pin_hash' => Hash::make('194725'), 'active' => true]);
        $this->withSession(['gate_device_token' => $device])->postJson('/gate/shift', ['guard_id' => $guard->id, 'pin' => '194725'])->assertOk();
        $checked = $this->postJson('/gate/inspect', ['code' => $code])->assertOk()->assertJsonPath('employee_id', 'QA-010')->json();
        $crossing = ['vehicle_id' => $vehicle->id, 'version' => $checked['version'], 'code' => $code, 'submission_key' => Str::uuid()->toString()];
        $this->postJson('/gate/crossing', [...$crossing, 'action' => 'deny_exit', 'denial' => 'identity'])->assertOk()->assertJsonPath('event.result', 'denied');
        $this->assertSame('inside', $vehicle->fresh()->gate_position);
        $this->postJson('/gate/inspect', ['code' => $code])->assertUnprocessable();
        $this->verify('impostor@example.test');
        $this->postJson($proofPath)->assertNotFound();
        $this->verify('driver@example.test', false);
        $newCode = $this->postJson($proofPath)->assertOk()->json('code');
        $exit = [...$crossing, 'action' => 'exit', 'code' => $newCode, 'submission_key' => Str::uuid()->toString(), 'identity_confirmed' => true, 'plate_confirmed' => true];
        $this->postJson('/gate/crossing', $exit)->assertOk();
        $this->postJson('/gate/crossing', $exit)->assertOk();
        $this->postJson($proofPath)->assertUnprocessable();
        $this->postJson('/gate/crossing', ['vehicle_id' => $vehicle->id, 'version' => $vehicle->fresh()->gate_version, 'action' => 'entry', 'submission_key' => Str::uuid()])->assertOk();
        $this->assertSame($request->guest_applicant_id, $vehicle->fresh()->guest_borrower_id);
        $this->assertNull($vehicle->fresh()->current_borrower_id);
    }

    public function test_the_front_page_is_the_carousel_and_the_interactive_variant_shows_the_same_five_services(): void
    {
        $this->get('/')->assertInertia(fn ($page) => $page->component('Public/Landing')->has('services', 5));
        $this->get('/?tampilan=main')->assertInertia(fn ($page) => $page->component('Public/LandingPlay')->has('services', 5));
        $this->get('/?tampilan=lain')->assertInertia(fn ($page) => $page->component('Public/Landing'));
        // A signed-in person goes home from /, but can still look at a named front page.
        $this->actingAs(User::factory()->create())->get('/')->assertRedirect('/beranda');
        $this->get('/?tampilan=biasa')->assertInertia(fn ($page) => $page->component('Public/Landing'));
        $this->get('/?tampilan=loket')->assertInertia(fn ($page) => $page->component('Public/Landing'));
    }

    public function test_the_public_addresses_hand_over_to_the_existing_pages(): void
    {
        foreach (['/ajukan/tiket-it' => '/public/services/it', '/ajukan/temuan' => '/public/services/finding', '/ajukan/pinjam-kendaraan' => '/public/services/vehicle',
            '/ajukan/surat-tugas' => '/public/services/surat-tugas', '/ajukan/feedback' => '/public/services/feedback', '/lacak' => '/public/requests'] as $from => $to) {
            $this->get($from)->assertRedirect($to);
        }
        $this->get('/ajukan/lain')->assertNotFound();
    }
}
