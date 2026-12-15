<?php

namespace Tests\Feature;

use App\Models\Attachment;
use App\Models\AuditEvent;
use App\Models\TransferProof;
use App\Models\User;
use App\Support\Organization;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TransferProofTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Storage::fake('local');
    }

    private function ar(): User
    {
        return User::factory()->create(['role_code' => 'AR_OFFICER', 'department' => 'ADM']);
    }

    private function pdf(string $name = 'bukti.pdf', string $text = 'a'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, "%PDF-1.4\n".$text);
    }

    private function payload(array $overrides = []): array
    {
        return [...['sales_name' => 'Sales fiktif', 'customer_name' => 'PT Customer Fiktif', 'transferred_on' => now('Asia/Jakarta')->toDateString(), 'payer_name' => 'CV Pengirim Fiktif', 'destination_bank' => 'Bank Contoh', 'destination_account' => '000111 Rekening contoh', 'purpose' => 'Pelunasan faktur contoh', 'posting_detail' => 'TRF contoh', 'attachments' => [$this->pdf()], 'submission_key' => (string) Str::uuid()], ...$overrides];
    }

    private function stored(User $user, array $overrides = []): TransferProof
    {
        $this->actingAs($user)->post('/bukti-transfer', $this->payload($overrides))->assertSessionHasNoErrors();

        return TransferProof::latest('id')->firstOrFail();
    }

    public function test_only_the_ar_officer_opens_saves_changes_or_downloads(): void
    {
        $proof = $this->stored($this->ar());
        $file = $proof->attachments()->firstOrFail();
        foreach (array_diff([...array_keys(Organization::roles())], ['AR_OFFICER']) as $role) {
            $this->actingAs(User::factory()->create(['role_code' => $role, 'capabilities' => Organization::CAPABILITIES]));
            foreach (['/bukti-transfer', '/bukti-transfer/baru', '/bukti-transfer/'.$proof->id, '/bukti-transfer/'.$proof->id.'/ubah', '/attachments/'.$file->id] as $path) {
                $this->assertSame(403, $this->get($path)->status(), $role.' '.$path);
            }
            $this->post('/bukti-transfer', $this->payload())->assertForbidden();
            $this->patch('/bukti-transfer/'.$proof->id, $this->payload(['revision' => 1]))->assertForbidden();
        }
        $this->assertDatabaseCount('transfer_proofs', 1);
        // A later AR Officer continues the same storage.
        $this->actingAs($this->ar())->get('/bukti-transfer')->assertOk()->assertInertia(fn (Assert $p) => $p->where('records.total', 1));
        $this->get('/attachments/'.$file->id)->assertOk();
    }

    public function test_guests_are_sent_to_sign_in(): void
    {
        $this->get('/bukti-transfer')->assertRedirect('/masuk');
    }

    public function test_the_form_offers_today_in_wib_and_the_date_can_differ_from_the_input_day(): void
    {
        $this->travelTo(Carbon::parse('2026-12-15 18:30:00', 'UTC'));
        $this->actingAs($this->ar())->get('/bukti-transfer/baru')->assertInertia(fn (Assert $p) => $p->component('TransferProofForm')->where('today', '2026-12-16')->where('record', null));
        $this->post('/bukti-transfer', $this->payload(['transferred_on' => '2026-12-17']))->assertSessionHasErrors(['transferred_on' => 'Tanggal transfer tidak boleh setelah hari ini.']);
        $this->post('/bukti-transfer', $this->payload(['transferred_on' => '2026-12-01']))->assertSessionHasNoErrors();
        $proof = TransferProof::firstOrFail();
        $this->assertSame('2026-12-01', $proof->transferred_on->toDateString());
        $this->assertSame('2026-12-15', $proof->created_at->toDateString());
    }

    public function test_required_fields_and_attachment_rules(): void
    {
        $this->actingAs($this->ar());
        $this->post('/bukti-transfer', ['submission_key' => (string) Str::uuid()])->assertSessionHasErrors(['sales_name' => 'Nama sales wajib diisi.', 'customer_name', 'transferred_on', 'destination_bank', 'destination_account', 'purpose', 'attachments' => 'Lampirkan minimal satu bukti transfer.']);
        $this->post('/bukti-transfer', $this->payload(['attachments' => [UploadedFile::fake()->createWithContent('bukti.html', '<script>1</script>')]]))->assertSessionHasErrors('attachments.0');
        $this->post('/bukti-transfer', $this->payload(['attachments' => [UploadedFile::fake()->create('besar.pdf', 10241, 'application/pdf')]]))->assertSessionHasErrors('attachments.0');
        $this->post('/bukti-transfer', $this->payload(['attachments' => array_map(fn ($i) => $this->pdf($i.'.pdf'), range(1, 9))]))->assertSessionHasErrors('attachments');
        $this->assertDatabaseCount('transfer_proofs', 0);
        $this->assertSame([], Storage::disk('local')->allFiles());
        $this->post('/bukti-transfer', $this->payload(['payer_name' => '', 'posting_detail' => '']))->assertSessionHasNoErrors();
    }

    public function test_a_repeated_submission_is_saved_once_and_changed_content_is_refused(): void
    {
        $payload = $this->payload();
        $proof = $this->stored($this->ar(), $payload);
        $this->post('/bukti-transfer', $payload)->assertRedirect('/bukti-transfer/'.$proof->id)->assertSessionHasNoErrors();
        $this->post('/bukti-transfer', [...$payload, 'purpose' => 'Lain'])->assertSessionHasErrors('action');
        $this->post('/bukti-transfer', [...$payload, 'attachments' => [$this->pdf('lain.pdf', 'b')]])->assertSessionHasErrors('action');
        $this->assertDatabaseCount('transfer_proofs', 1);
        $this->assertDatabaseCount('attachments', 1);
        $this->assertCount(1, Storage::disk('local')->allFiles());
    }

    public function test_search_covers_every_text_field_and_filters_narrow_the_list(): void
    {
        $ar = $this->ar();
        $today = now('Asia/Jakarta');
        $this->stored($ar, ['sales_name' => 'Andi', 'customer_name' => 'PT Alfa', 'destination_bank' => 'Bank Satu', 'transferred_on' => $today->toDateString()]);
        $this->stored($ar, ['sales_name' => 'Budi', 'customer_name' => 'PT Beta', 'payer_name' => 'Pihak Ketiga', 'destination_bank' => 'Bank Dua', 'destination_account' => '999', 'purpose' => 'Uang muka 50%', 'posting_detail' => 'REF-77', 'transferred_on' => $today->copy()->subDays(10)->toDateString()]);
        $total = fn (string $query, int $count) => $this->get('/bukti-transfer?'.$query)->assertOk()->assertInertia(fn (Assert $p) => $p->where('records.total', $count));
        foreach (['budi', 'beta', 'ketiga', 'bank dua', '999', '50%25', 'ref-77'] as $term) {
            $total('q='.$term, 1);
        }
        $total('q=%25', 1);
        $total('q=_', 0);
        $total('sales=Andi', 1);
        $total('bank=Bank+Dua', 1);
        $total('sales=Andi&bank=Bank+Dua', 0);
        $total('from='.$today->copy()->subDay()->toDateString(), 1);
        $total('until='.$today->copy()->subDays(10)->toDateString(), 1);
        $this->get('/bukti-transfer')->assertInertia(fn (Assert $p) => $p->where('records.data.0.customer_name', 'PT Alfa')->where('records.data.0.attachments_count', 1)->where('sales', ['Andi', 'Budi'])->where('banks', ['Bank Dua', 'Bank Satu'])->missing('records.data.0.submission_key'));
        $this->get('/bukti-transfer?from=2026-02-02&until=2026-02-01')->assertSessionHasErrors('until');
    }

    public function test_a_change_keeps_the_old_values_in_the_audit_and_removed_files_stop_being_served(): void
    {
        $ar = $this->ar();
        $proof = $this->stored($ar);
        $old = $proof->attachments()->firstOrFail();
        $change = fn (array $x) => collect($this->payload())->except('attachments', 'submission_key')->merge($x)->all();
        $this->patch('/bukti-transfer/'.$proof->id, $change(['revision' => 1, 'remove' => [$old->id]]))->assertSessionHasErrors(['attachments' => 'Lampirkan minimal satu bukti transfer.']);
        $this->get('/attachments/'.$old->id)->assertOk();
        $this->patch('/bukti-transfer/'.$proof->id, $change(['revision' => 1, 'sales_name' => 'Sales baru', 'remove' => [$old->id], 'attachments' => [$this->pdf('baru.pdf', 'b')]]))->assertRedirect('/bukti-transfer/'.$proof->id)->assertSessionHasNoErrors();
        $this->assertSame(['baru.pdf'], $proof->attachments()->pluck('original_name')->all());
        $this->get('/attachments/'.$old->id)->assertForbidden();
        Storage::disk('local')->assertExists($old->path);
        $audit = AuditEvent::where('action', 'transfer_proof.updated')->firstOrFail();
        $this->assertSame(['sales_name' => 'Sales fiktif'], $audit->data['before']);
        $this->assertSame([$old->id], $audit->data['removed_attachments']);
        // The first tab still holds revision 1: nothing may be overwritten.
        $this->patch('/bukti-transfer/'.$proof->id, $change(['revision' => 1, 'sales_name' => 'Tab lama']))->assertSessionHasErrors('revision');
        $this->assertSame('Sales baru', $proof->fresh()->sales_name);
        // Files of another record cannot be removed through this one.
        $other = $this->stored($ar);
        $this->patch('/bukti-transfer/'.$proof->id, $change(['revision' => 2, 'remove' => [$other->attachments()->value('id')]]))->assertSessionHasNoErrors();
        $this->assertSame(0, Attachment::where('phase', 'removed')->where('owner_id', $other->id)->count());
    }

    public function test_the_migration_rolls_back_and_applies_again(): void
    {
        $migration = require database_path('migrations/2026_12_15_000019_create_transfer_proofs.php');
        $migration->down();
        $this->assertFalse(Schema::hasTable('transfer_proofs'));
        $migration->up();
        $this->assertTrue(Schema::hasTable('transfer_proofs'));
    }
}
