<?php

namespace App\Http\Controllers;

use App\Models\TransferProof;
use App\Models\User;
use App\Services\AttachmentService;
use App\Services\AuditService;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** Penyimpanan Bukti Transfer (DEC-084): the AR Officer's own register, closed to every other account. */
class TransferProofController extends Controller
{
    private const MAX_FILES = 8;

    private const LABELS = ['sales_name' => 'Nama sales', 'customer_name' => 'Nama customer', 'transferred_on' => 'Tanggal transfer', 'payer_name' => 'Nama pengirim dana', 'destination_bank' => 'Bank tujuan', 'destination_account' => 'Rekening tujuan', 'purpose' => 'Tujuan pembayaran', 'posting_detail' => 'Rincian posting', 'attachments' => 'Lampiran', 'attachments.*' => 'Lampiran', 'from' => 'Transfer mulai', 'until' => 'Transfer sampai'];

    private function authorizeAr(Request $r): void
    {
        abort_unless($r->user()->managesTransferProofs(), 403);
    }

    private function labels(): array
    {
        return array_map(fn ($label) => UiText::translate($label), self::LABELS);
    }

    /** Values used before, offered as suggestions and filter choices. */
    private function known(string $column): array
    {
        return TransferProof::distinct()->orderBy($column)->pluck($column)->all();
    }

    public function index(Request $r)
    {
        $this->authorizeAr($r);
        $filters = array_filter($r->validate(['q' => 'nullable|string|max:200', 'sales' => 'nullable|string|max:200', 'bank' => 'nullable|string|max:100', 'from' => 'nullable|date_format:Y-m-d', 'until' => 'nullable|date_format:Y-m-d'.($r->filled('from') ? '|after_or_equal:from' : '')], [], $this->labels()), 'filled');
        $query = TransferProof::withCount('attachments');
        if (isset($filters['q'])) {
            $term = '%'.addcslashes($filters['q'], '%_\\').'%';
            $query->whereAny(['sales_name', 'customer_name', 'payer_name', 'destination_bank', 'destination_account', 'purpose', 'posting_detail'], 'ilike', $term);
        }
        $query->when($filters['sales'] ?? null, fn ($q, $v) => $q->where('sales_name', $v))
            ->when($filters['bank'] ?? null, fn ($q, $v) => $q->where('destination_bank', $v))
            ->when($filters['from'] ?? null, fn ($q, $v) => $q->where('transferred_on', '>=', $v))
            ->when($filters['until'] ?? null, fn ($q, $v) => $q->where('transferred_on', '<=', $v));

        return Inertia::render('TransferProofs', ['records' => $query->orderByDesc('transferred_on')->orderByDesc('id')->paginate(25)->withQueryString(), 'filters' => (object) $filters, 'sales' => $this->known('sales_name'), 'banks' => $this->known('destination_bank')]);
    }

    public function create(Request $r)
    {
        return $this->form($r);
    }

    public function edit(Request $r, TransferProof $proof)
    {
        return $this->form($r, $proof);
    }

    private function form(Request $r, ?TransferProof $proof = null)
    {
        $this->authorizeAr($r);

        return Inertia::render('TransferProofForm', ['record' => $proof?->load('attachments'), 'today' => $this->today(), 'maxFiles' => self::MAX_FILES, 'known' => ['sales_name' => $this->known('sales_name'), 'customer_name' => $this->known('customer_name'), 'destination_bank' => $this->known('destination_bank'), 'destination_account' => $this->known('destination_account')]]);
    }

    public function show(Request $r, TransferProof $proof)
    {
        $this->authorizeAr($r);

        return Inertia::render('TransferProofDetail', ['record' => $proof->load('attachments', 'creator:id,name')]);
    }

    private function today(): string
    {
        return now('Asia/Jakarta')->toDateString();
    }

    private function fields(Request $r, bool $creating): array
    {
        $fileType = UiText::translate('Lampiran harus PDF, JPG, PNG, atau WebP.');
        $fileSize = UiText::translate('Ukuran setiap lampiran paling besar 10 MB.');

        return $r->validate([
            'sales_name' => 'required|string|max:200', 'customer_name' => 'required|string|max:200',
            'transferred_on' => 'required|date_format:Y-m-d|before_or_equal:'.$this->today(),
            'payer_name' => 'nullable|string|max:200', 'destination_bank' => 'required|string|max:100',
            'destination_account' => 'required|string|max:200', 'purpose' => 'required|string|max:1000',
            'posting_detail' => 'nullable|string|max:5000',
            'attachments' => ($creating ? 'required' : 'nullable').'|array|max:'.self::MAX_FILES,
            'attachments.*' => 'file|mimes:pdf,jpg,jpeg,png,webp|max:10240',
        ], [
            'transferred_on.before_or_equal' => UiText::translate('Tanggal transfer tidak boleh setelah hari ini.'),
            'attachments.required' => UiText::translate('Lampirkan minimal satu bukti transfer.'),
            'attachments.*.mimes' => $fileType, 'attachments.*.file' => $fileType,
            'attachments.*.max' => $fileSize, 'attachments.*.uploaded' => $fileSize,
        ], $this->labels());
    }

    public function store(Request $r, AttachmentService $files)
    {
        $this->authorizeAr($r);
        $data = $this->fields($r, true);
        $key = $r->validate(['submission_key' => 'required|uuid'])['submission_key'];
        $uploads = $data['attachments'];
        unset($data['attachments']);
        $hash = hash('sha256', json_encode([$data, array_map(fn ($file) => hash_file('sha256', $file->getRealPath()), $uploads)]));
        $proof = $files->transaction(function () use ($r, $files, $data, $key, $uploads, $hash) {
            // Lock the owner before checking idempotency, including concurrent first submits.
            User::whereKey($r->user()->id)->lockForUpdate()->firstOrFail();
            $existing = TransferProof::where('created_by', $r->user()->id)->where('submission_key', $key)->first();
            if ($existing) {
                if ($existing->submission_hash !== $hash) {
                    throw ValidationException::withMessages(['action' => UiText::translate('Bukti ini sudah tersimpan dengan isian berbeda. Buka daftar dan ubah data yang sudah ada.')]);
                }

                return $existing;
            }
            $proof = TransferProof::create([...$data, 'submission_key' => $key, 'submission_hash' => $hash, 'created_by' => $r->user()->id]);
            $files->save($r->user(), 'transfer_proof', $proof->id, $uploads, 'transfer_proof');
            AuditService::record($r->user(), 'transfer_proof.created', $proof);

            return $proof;
        });

        return redirect('/bukti-transfer/'.$proof->id)->with('success', UiText::translate('Bukti transfer tersimpan.'));
    }

    public function update(Request $r, TransferProof $proof, AttachmentService $files)
    {
        $this->authorizeAr($r);
        $data = $this->fields($r, false);
        $extra = $r->validate(['revision' => 'required|integer', 'remove' => 'nullable|array', 'remove.*' => 'integer']);
        $uploads = $data['attachments'] ?? [];
        unset($data['attachments']);
        $files->transaction(function () use ($r, $files, $proof, $data, $extra, $uploads) {
            $proof = TransferProof::lockForUpdate()->findOrFail($proof->id);
            if ($proof->revision !== (int) $extra['revision']) {
                throw ValidationException::withMessages(['revision' => UiText::translate('Data ini sudah diubah di tempat lain.')]);
            }
            $removed = $proof->attachments()->whereIn('id', $extra['remove'] ?? [])->pluck('id')->all();
            $total = $proof->attachments()->count() - count($removed) + count($uploads);
            if ($total < 1 || $total > self::MAX_FILES) {
                throw ValidationException::withMessages(['attachments' => $total < 1 ? UiText::translate('Lampirkan minimal satu bukti transfer.') : str_replace(':max', (string) self::MAX_FILES, UiText::translate('Paling banyak :max lampiran.'))]);
            }
            $proof->fill($data);
            $before = array_intersect_key($proof->getRawOriginal(), $proof->getDirty());
            $proof->revision++;
            $proof->save();
            $proof->attachments()->whereIn('id', $removed)->update(['phase' => 'removed']);
            $files->save($r->user(), 'transfer_proof', $proof->id, $uploads, 'transfer_proof');
            AuditService::record($r->user(), 'transfer_proof.updated', $proof, ['before' => $before, 'removed_attachments' => $removed, 'added_attachments' => count($uploads)]);
        });

        return redirect('/bukti-transfer/'.$proof->id)->with('success', UiText::translate('Perubahan bukti transfer tersimpan.'));
    }
}
