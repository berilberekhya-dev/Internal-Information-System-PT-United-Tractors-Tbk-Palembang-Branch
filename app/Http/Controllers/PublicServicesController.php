<?php

namespace App\Http\Controllers;

use App\Http\Middleware\GuestSession;
use App\Models\Attachment;
use App\Models\CaseRecord;
use App\Models\FeedbackComment;
use App\Models\FeedbackReport;
use App\Models\GuestApplicant;
use App\Models\PortalDraft;
use App\Models\Team;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\CaseService;
use App\Services\DraftService;
use App\Services\FeedbackService;
use App\Services\GateService;
use App\Services\VehicleService;
use App\Support\InspectionCatalog;
use App\Support\PublicSession;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class PublicServicesController extends Controller
{
    public const SERVICES = [
        'it' => ['Tiket Pengaduan IT', 'Laporkan kendala perangkat dan minta bantuan tim IT.', 'ticket'],
        'vehicle' => ['Pinjam Kendaraan', 'Ajukan pemakaian kendaraan bersama dan buka bukti izin di pos.', 'vehicle'],
        'feedback' => ['Feedback & Bug', 'Sampaikan ide atau laporkan kendala penggunaan portal.', 'feedback'],
        'surat-tugas' => ['Pengajuan Surat Tugas', 'Ajukan surat tugas perjalanan dinas dan pantau persetujuannya.', 'surat-tugas'],
        'finding' => ['Temuan di Lapangan', 'Laporkan temuan di area kerja untuk ditindaklanjuti.', 'finding'],
    ];

    public function landing(Request $r)
    {
        // A staff login in another tab must not hijack an applicant tab that returns to the public home.
        $fromPublic = str_starts_with((string) parse_url((string) $r->headers->get('referer'), PHP_URL_PATH), '/public/');
        // Asking for a named front page (?tampilan=) is a deliberate look, so a signed-in person gets it too (DEC-083).
        if ($r->user() && ! PublicSession::active($r) && ! $fromPublic && ! $r->filled('tampilan')) {
            return redirect('/beranda');
        }

        // The carousel stays the front page; ?tampilan=main opens the same five services as a small playground (DEC-080).
        return Inertia::render($r->query('tampilan') === 'main' ? 'Public/LandingPlay' : 'Public/Landing', ['services' => self::SERVICES]);
    }

    private function models(string $kind): array
    {
        return match ($kind) {
            'it', 'finding' => [CaseRecord::where('kind', $kind), 'title'],
            'feedback' => [FeedbackReport::whereNull('archived_at'), 'title'],
            'vehicle' => [VehicleRequest::query(), 'purpose'],
            default => abort(404),
        };
    }

    public function index(Request $r, DraftService $drafts)
    {
        $owners = GuestApplicant::where('email_key', GuestSession::key($r))->select('id');
        $kind = $r->validate(['kind' => ['nullable', Rule::in(array_keys(self::SERVICES))]])['kind'] ?? 'it';
        if ($kind === 'surat-tugas') {
            return redirect('/public/st/history');
        }
        [$query, $title] = $this->models($kind);
        $records = $query->whereIn('guest_applicant_id', $owners)->latest('id')->paginate(15, ['id', $title, 'status', 'created_at'])->withQueryString()
            ->through(fn ($row) => ['id' => $row->id, 'title' => $row->{$title}, 'status' => $row->status, 'date' => $row->created_at]);
        $saved = PortalDraft::whereIn('guest_applicant_id', $owners)->where('state', 'active')->where('expires_at', '>', now())->latest()->get()
            ->map(fn ($draft) => ['id' => $draft->id, 'type' => $draft->type, 'title' => $draft->payload['title'] ?? $draft->payload['purpose'] ?? null, 'url' => $drafts->resumeUrl($draft)]);

        return Inertia::render('Public/Requests', ['services' => self::SERVICES, 'kind' => $kind, 'records' => $records, 'drafts' => $saved]);
    }

    private function draftOwner(Request $r): ?GuestApplicant
    {
        if ($id = $r->integer('draft') ?: $r->integer('draft_id')) {
            return GuestSession::owner($r, PortalDraft::findOrFail($id)->guest_applicant_id);
        }

        return GuestSession::applicant($r);
    }

    private function identify(Request $r)
    {
        $r->session()->put('public_return', $r->getRequestUri());

        return redirect('/public/identity');
    }

    public function create(Request $r, string $kind, DraftService $drafts)
    {
        abort_unless(isset(self::SERVICES[$kind]), 404);
        $person = $this->draftOwner($r);
        if (! $person) {
            return $this->identify($r);
        }
        if ($kind === 'vehicle') {
            return Inertia::render('Public/Vehicles', ['vehicles' => Vehicle::inPortal()->where('active', true)->orderBy('plate')->get(['id', 'name', 'plate'])]);
        }
        $draft = $drafts->forPage($person, $r->input('draft'), $kind, null);
        if ($kind === 'feedback') {
            return Inertia::render('Public/FeedbackForm', ['draft' => $draft, 'types' => FeedbackReport::TYPES, 'pages' => $this->feedbackPages()]);
        }

        return Inertia::render('Public/CaseForm', ['kind' => $kind, 'draft' => $draft,
            'teams' => Team::whereIn('code', ['GA', 'K3'])->orderBy('name')->get(['id', 'name'])]);
    }

    private function feedbackPages(): array
    {
        return ['/' => 'Halaman depan', ...array_map(fn ($service) => $service[0], array_combine(
            array_map(fn ($key) => '/public/services/'.$key, array_keys(self::SERVICES)),
            array_values(self::SERVICES)
        )), 'other' => 'Lainnya'];
    }

    public function store(Request $r, string $kind, CaseService $cases, FeedbackService $feedback)
    {
        abort_unless(in_array($kind, ['it', 'finding', 'feedback'], true), 404);
        $person = $this->draftOwner($r);
        abort_unless($person, 403);
        if ($kind === 'feedback') {
            $data = [...FeedbackController::content($r, false, $this->feedbackPages()), ...$r->validate($this->draftRules())];
            unset($data['steps'], $data['actual_result'], $data['scenario_code']);
        } else {
            $r->merge(['kind' => $kind]);
            $rules = CaseController::submissionRules();
            $rules['team_id'] = $kind === 'finding' ? ['required', Rule::exists('teams', 'id')->whereIn('code', ['GA', 'K3'])] : 'prohibited';
            $data = $r->validate([...$rules, 'submission_key' => 'required|uuid', 'asset_id' => 'prohibited',
                'location' => $kind === 'finding' ? 'required|string|max:160' : 'nullable|string|max:160']);
        }

        return $this->submit($r, $person, $data, $kind, null, $kind === 'feedback' ? 5 : 8, function (array $photos) use ($kind, $person, $data, $cases, $feedback) {
            $record = $kind === 'feedback' ? $feedback->create($person, collect($data)->except('draft_id', 'draft_revision')->all(), $photos, 'public')
                : $cases->create($person, $data, $photos);

            return '/public/requests/'.$kind.'/'.$record->id;
        });
    }

    private function draftRules(): array
    {
        return ['draft_id' => 'nullable|integer|min:1', 'draft_revision' => 'required_with:draft_id|nullable|integer|min:1'];
    }

    private function submit(Request $r, GuestApplicant $person, array $data, string $type, ?int $parent, int $limit, callable $save)
    {
        $submit = function (array $saved) use ($r, $save, $limit) {
            $photos = [...$saved, ...$r->file('photos', [])];
            abort_if(count($photos) > $limit, 422);

            return $save($photos);
        };
        $url = isset($data['draft_id'])
            ? app(DraftService::class)->consume($person, $data['draft_id'], $data['draft_revision'], $type, $parent, $submit)
            : $submit([]);

        return redirect($url)->with('success', 'Pengajuan tercatat.');
    }

    public function vehicleForm(Request $r, Vehicle $vehicle)
    {
        $person = $this->draftOwner($r);

        return $person ? $this->renderVehicle($r, $person, $vehicle, null) : $this->identify($r);
    }

    public function storeVehicle(Request $r, VehicleService $service)
    {
        $data = $r->validate(VehicleController::rules());
        $person = $this->draftOwner($r);
        abort_unless($person, 403);

        return $this->submit($r, $person, $data, 'vehicle', (int) $data['vehicle_id'], 8,
            fn ($photos) => '/public/requests/vehicle/'.$service->submit($person, $data, $photos)->id);
    }

    private function renderVehicle(Request $r, GuestApplicant $person, Vehicle $vehicle, ?VehicleRequest $record)
    {
        $vehicle->ensureInPortal();
        abort_unless($vehicle->active, 404);
        $kind = InspectionCatalog::kind($vehicle);

        return Inertia::render('Public/VehicleForm', ['vehicle' => $vehicle->only(['id', 'plate', 'name', 'version', 'condition']),
            'kind' => $kind, 'fields' => InspectionCatalog::fields($kind, $vehicle), 'consent' => InspectionCatalog::CONSENT,
            'applicant' => $person->only(['name', 'employee_id']), 'requestRecord' => $record?->only(['id', 'purpose']),
            'operationalDay' => InspectionCatalog::day(),
            'draft' => app(DraftService::class)->forPage($person, $r->input('draft'), $record ? 'vehicle_refresh' : 'vehicle', $record?->id ?? $vehicle->id)]);
    }

    public function refreshForm(Request $r, VehicleRequest $vehicleRequest)
    {
        $person = GuestSession::owner($r, $vehicleRequest->guest_applicant_id);
        abort_unless(in_array($vehicleRequest->status, ['pending', 'held', 'stale'], true), 403);

        return $this->renderVehicle($r, $person, $vehicleRequest->vehicle, $vehicleRequest);
    }

    public function refreshVehicle(Request $r, VehicleRequest $vehicleRequest, VehicleService $service)
    {
        $person = GuestSession::owner($r, $vehicleRequest->guest_applicant_id);
        $data = $r->validate(VehicleController::rules(false));

        return $this->submit($r, $person, $data, 'vehicle_refresh', $vehicleRequest->id, 8, function ($photos) use ($service, $person, $vehicleRequest, $data) {
            $service->refresh($person, $vehicleRequest, $data, $photos);

            return '/public/requests/vehicle/'.$vehicleRequest->id;
        });
    }

    public function show(Request $r, string $kind, int $id)
    {
        [$query, $title] = $this->models($kind);
        $record = $query->findOrFail($id);
        GuestSession::owner($r, $record->guest_applicant_id);
        $properties = match ($kind) {
            'it', 'finding' => $record->only(['description', 'resolution', 'stage', 'location', 'device_type', 'device_type_other']),
            'feedback' => [...$record->only(['description', 'expected_result']), 'comments' => $record->comments()->with(['author', 'guestApplicant', 'attachments'])->get()->map(fn ($comment) => [
                ...$comment->only(['id', 'body', 'created_at']), 'author' => $comment->guestApplicant ? 'Pemohon' : $comment->author?->name,
                'attachments' => $this->photos($comment),
            ])],
            'vehicle' => [...$record->only(['purpose', 'inspection_on', 'decision_reason', 'permit_revoked_at', 'permit_revocation_reason']),
                'plate' => $record->vehicle->plate, 'vehicleName' => $record->vehicle->name,
                'refreshable' => $record->vehicle->portal_enabled && $record->vehicle->active && in_array($record->status, ['pending', 'held', 'stale'], true),
                'cancellable' => in_array($record->status, ['pending', 'held', 'stale'], true) || ($record->status === 'approved'
                    && ! $record->permit_revoked_at && $record->vehicle->current_request_id === $record->id && $record->vehicle->gate_position === 'inside'),
                'permitted' => ! $record->permit_revoked_at && $record->status === 'approved' && $record->vehicle->current_request_id === $record->id && $record->vehicle->gate_position === 'inside'
                    && $record->vehicle->active && $record->vehicle->portal_enabled && $record->vehicle->condition === 'normal'
                    && $record->vehicle->valid_p2h_on?->format('Y-m-d') === InspectionCatalog::day()
                    && $record->inspection_on->format('Y-m-d') === InspectionCatalog::day()],
        };

        return Inertia::render('Public/RequestDetail', ['kind' => $kind, 'service' => self::SERVICES[$kind][0],
            'record' => [...$record->only(['id', 'status', 'created_at']), 'title' => $record->{$title}, 'attachments' => $this->photos($record), ...$properties]]);
    }

    private function photos(Model $record): array
    {
        return $record->attachments->map(fn ($photo) => $photo->only(['id', 'original_name', 'mime', 'phase']))->all();
    }

    public function verifyCase(Request $r, CaseRecord $caseRecord, CaseService $cases)
    {
        $person = GuestSession::owner($r, $caseRecord->guest_applicant_id);
        $data = $r->validate(['accepted' => 'required|boolean', 'reason' => 'nullable|string|max:2000']);
        $cases->verify($person, $caseRecord, $data['accepted'], $data['reason'] ?? null);

        return back()->with('success', 'Verifikasi tercatat.');
    }

    public function comment(Request $r, FeedbackReport $feedback, FeedbackService $service)
    {
        $person = GuestSession::owner($r, $feedback->guest_applicant_id);
        $data = $r->validate(['body' => 'required|string|min:3|max:5000', 'submission_key' => 'required|uuid', 'photos' => 'nullable|array|max:5',
            'photos.*' => 'required|image|mimes:jpg,jpeg,png,webp|max:10240']);
        $service->comment($person, $feedback, $data, $r->file('photos', []));

        return back()->with('success', 'Komentar tersimpan.');
    }

    public function cancel(Request $r, VehicleRequest $vehicleRequest, VehicleService $service, GateService $gate)
    {
        $person = GuestSession::owner($r, $vehicleRequest->guest_applicant_id);
        if ($vehicleRequest->status === 'approved') {
            $gate->revoke($person, $vehicleRequest, 'Peminjam membatalkan rencana keberangkatan.');
        } else {
            $service->cancel($person, $vehicleRequest);
        }

        return back()->with('success', 'Pembatalan tercatat.');
    }

    public function proof(Request $r, VehicleRequest $vehicleRequest, GateService $service)
    {
        $person = GuestSession::owner($r, $vehicleRequest->guest_applicant_id);

        return response()->json($service->issue($person, $vehicleRequest));
    }

    public function attachment(Request $r, Attachment $attachment)
    {
        $record = match ($attachment->owner_type) {
            'case' => CaseRecord::find($attachment->owner_id),
            'vehicle_request' => VehicleRequest::find($attachment->owner_id),
            'feedback' => FeedbackReport::whereNull('archived_at')->find($attachment->owner_id),
            'feedback_comment' => FeedbackComment::find($attachment->owner_id)?->report()->whereNull('archived_at')->first(),
            'draft' => PortalDraft::where('state', 'active')->where('expires_at', '>', now())->find($attachment->owner_id),
            default => null,
        };
        GuestSession::owner($r, $record?->guest_applicant_id);
        abort_unless(Str::startsWith($attachment->mime, 'image/') && Storage::disk('local')->exists($attachment->path), 404);

        return Storage::disk('local')->response($attachment->path, $attachment->original_name, ['X-Content-Type-Options' => 'nosniff']);
    }
}
