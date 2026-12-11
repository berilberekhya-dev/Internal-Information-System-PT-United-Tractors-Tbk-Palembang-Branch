<?php

namespace Tests\Feature;

use App\Models\Letter;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OutgoingLettersTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function payload(array $overrides = []): array
    {
        return [...['applicant_name' => 'Pemohon fiktif', 'department' => 'ADM', 'recipient' => 'Penerima fiktif', 'on' => '2026-12-31', 'subject' => 'Surat QA', 'letter_type' => 'LUT', 'submission_key' => (string) Str::uuid()], ...$overrides];
    }

    public function test_global_sequences_follow_letter_year_and_all_departments_and_types(): void
    {
        $u = User::factory()->create();
        foreach (['LUT', 'MEMO', 'SK', 'SP', 'SD'] as $i => $type) {
            $this->actingAs($u)->post('/letters', $this->payload(['letter_type' => $type, 'department' => ['ADM', 'PARTS', 'SERVICE', 'OTHERS'][$i % 4]]))->assertRedirect('/surat')->assertSessionHasNoErrors();
            $this->assertDatabaseHas('letters', ['number' => $type.'/'.($i + 1).'/1300-A/2026', 'created_by' => $u->id]);
        }
        $this->post('/letters', $this->payload(['on' => '2027-01-01']))->assertSessionHasNoErrors();
        $this->assertDatabaseHas('letters', ['number' => 'LUT/1/1300-A/2027']);
        $this->post('/letters', $this->payload(['on' => '2026-01-01']))->assertSessionHasNoErrors();
        $this->assertDatabaseHas('letters', ['number' => 'LUT/6/1300-A/2026']);
    }

    public function test_idempotency_reuses_original_and_rejects_changed_payload(): void
    {
        $u = User::factory()->create();
        $payload = $this->payload();
        $this->actingAs($u)->post('/letters', $payload)->assertSessionHasNoErrors();
        $this->post('/letters', $payload)->assertSessionHasNoErrors();
        $this->assertDatabaseCount('letters', 1);
        $this->assertDatabaseCount('letter_events', 1);
        $this->post('/letters', [...$payload, 'subject' => 'Changed'])->assertSessionHasErrors('action');
        $this->assertDatabaseCount('letters', 1);
    }

    public function test_only_secretary_and_adh_read_all_and_only_secretary_can_change(): void
    {
        $owner = User::factory()->create();
        $data = $this->payload(['applicant_name' => 'Secretary']);
        $this->actingAs($owner)->post('/letters', $data)->assertSessionHasNoErrors();
        $letter = Letter::firstOrFail();
        foreach (['SECRETARY', 'ADH', 'BM', 'PDH', 'SDH', 'SUPERADMIN', 'DEVELOPER', 'IT_OFFICER'] as $role) {
            $user = User::factory()->create(['role_code' => $role, 'capabilities' => ['manage_letters']]);
            $all = in_array($role, ['SECRETARY', 'ADH']);
            $this->actingAs($user)->get('/surat')->assertOk()->assertInertia(fn (Assert $p) => $p->where('canReadAll', $all)->where('canManage', $role === 'SECRETARY')->where('records.total', $all ? 1 : 0));
            $this->get('/surat/'.$letter->id)->assertStatus($all ? 200 : 403);
            $this->getJson('/surat/'.$letter->id)->assertStatus($all ? 200 : 403);
            $this->get('/surat/baru')->assertOk();
            if ($role !== 'SECRETARY') {
                $this->patch('/letters/'.$letter->id, [])->assertForbidden();
                $this->post('/letters/'.$letter->id.'/void', [])->assertForbidden();
            }
        }
        $this->actingAs($owner)->get('/surat/'.$letter->id)->assertOk();
        $this->patch('/letters/'.$letter->id, [])->assertForbidden();
    }

    public function test_secretary_correction_conflict_cancellation_and_no_number_reuse(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u)->post('/letters', $this->payload())->assertSessionHasNoErrors();
        $l = Letter::firstOrFail();
        $s = User::factory()->create(['role_code' => 'SECRETARY']);
        $data = ['applicant_name' => 'Nama dikoreksi', 'department' => 'SERVICE', 'recipient' => 'Tujuan baru', 'on' => '2026-01-01', 'subject' => 'Perihal baru', 'revision' => 1, 'reason' => 'Perbaikan data'];
        $this->actingAs($s)->patch('/letters/'.$l->id, [...$data, 'on' => '2027-01-01'])->assertSessionHasErrors('on');
        $this->patch('/letters/'.$l->id, [...$data, 'letter_type' => 'MEMO'])->assertSessionHasErrors('letter_type');
        $this->patch('/letters/'.$l->id, $data)->assertSessionHasNoErrors();
        $this->assertSame($u->id, $l->fresh()->created_by);
        $this->patch('/letters/'.$l->id, $data)->assertSessionHasErrors('action');
        $this->post('/letters/'.$l->id.'/void', ['revision' => 2, 'reason' => 'Pembatalan QA'])->assertSessionHasNoErrors();
        $this->patch('/letters/'.$l->id, [...$data, 'revision' => 3])->assertSessionHasErrors('action');
        $this->assertSame(3, $l->events()->count());
        $this->actingAs($u)->post('/letters', $this->payload())->assertSessionHasNoErrors();
        $this->assertDatabaseHas('letters', ['number' => 'LUT/2/1300-A/2026']);
    }

    public function test_validation_and_filters_cannot_expand_owner_scope(): void
    {
        $u = User::factory()->create();
        $this->actingAs($u)->post('/letters', $this->payload(['department' => 'INVALID', 'letter_type' => 'lUt', 'number' => 'CUSTOM']))->assertSessionHasErrors(['department']);
        $this->post('/letters', $this->payload(['letter_type' => 'lUt']))->assertSessionHasErrors('letter_type');
        $this->post('/letters', $this->payload(['number' => 'CUSTOM']))->assertSessionHasErrors('number');
        $this->post('/letters', $this->payload(['subject' => '  ']))->assertSessionHasErrors('subject');
        $this->assertDatabaseCount('letter_counters', 0);
        $this->post('/letters', $this->payload())->assertSessionHasNoErrors();
        $other = User::factory()->create();
        $this->actingAs($other)->post('/letters', $this->payload(['department' => 'PARTS', 'letter_type' => 'MEMO']))->assertSessionHasNoErrors();
        $this->actingAs($u)->get('/surat?scope=all&q=QA&year=2026&type=LUT&department=ADM&status=active')->assertInertia(fn (Assert $p) => $p->where('records.total', 1));
        $this->get('/surat?department=PARTS')->assertInertia(fn (Assert $p) => $p->where('records.total', 0));
        $this->get('/surat?type=INVALID')->assertSessionHasErrors('type');
    }

    public function test_legacy_history_and_reservations_survive_additive_migration(): void
    {
        $u = User::factory()->create();
        $legacy = Letter::create(['number' => 'MEMO/9/1300-A/2026', 'normalized_number' => 'MEMO/9/1300-A/2026', 'on' => '2026-01-01', 'subject' => 'Legacy QA', 'recipient' => 'Legacy recipient', 'created_by' => $u->id]);
        // Reproduce the migration's reservation pass over existing manual data.
        $migration = require database_path('migrations/2026_10_22_000012_add_outgoing_letter_numbering.php');
        // A newer migration (work_items_v) reads these columns, so it goes first, as a real rollback would.
        $view = require database_path('migrations/2026_12_11_000016_create_work_items_view.php');
        $view->down();
        $migration->down();
        $migration->up();
        $view->up();
        $this->assertSame('MEMO/9/1300-A/2026', $legacy->fresh()->number);
        $this->assertNull($legacy->fresh()->applicant_name);
        $this->actingAs($u)->post('/letters', $this->payload())->assertSessionHasNoErrors();
        $this->assertDatabaseHas('letters', ['number' => 'LUT/10/1300-A/2026']);
        $this->assertSame(10, DB::table('letter_counters')->where('year', 2026)->value('last_number'));
    }

    public function test_dashboard_letters_are_five_latest_for_adh_only_with_stable_order(): void
    {
        $owner = User::factory()->create();
        $adh = User::factory()->create(['role_code' => 'ADH']);
        $this->actingAs($adh)->get('/dasbor')->assertInertia(fn (Assert $p) => $p->has('letters', 0));
        $this->actingAs($owner);
        for ($i = 0; $i < 7; $i++) {
            $this->post('/letters', $this->payload(['subject' => 'Dashboard '.$i]))->assertSessionHasNoErrors();
        }
        DB::table('letters')->update(['created_at' => '2026-10-22 01:00:00']);
        $last = Letter::latest('id')->firstOrFail();
        $last->update(['voided_at' => now(), 'void_reason' => 'QA cancelled']);
        $this->actingAs($adh)->get('/dasbor')->assertInertia(fn (Assert $p) => $p
            ->has('letters', 5)->where('letters.0.id', $last->id)->where('letters.4.id', $last->id - 4)
            ->where('letters.0.subject', 'Dashboard 6')->where('letters.0.voided_at', fn ($v) => $v !== null)
            ->missing('letters.0.created_by')->missing('letters.0.submission_key')->missing('letters.0.recipient'));
        foreach (['BM', 'PDH', 'SDH'] as $role) {
            $head = User::factory()->create(['role_code' => $role]);
            $this->actingAs($head)->get('/dasbor')->assertInertia(fn (Assert $p) => $p->missing('letters'));
        }
        $this->actingAs($owner)->get('/dasbor')->assertForbidden();
    }
}
