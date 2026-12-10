<?php

namespace App\Http\Controllers;

use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\DraftService;
use App\Services\VehicleService;
use App\Support\Access;
use App\Support\InspectionCatalog;
use App\Support\UiText;
use Illuminate\Http\Request;
use Inertia\Inertia;

class VehicleController extends Controller
{
    public static function rules(bool $new = true): array
    {
        return [...($new ? ['vehicle_id' => 'required|exists:vehicles,id', 'submission_key' => 'required|uuid'] : []),
            'inspection_day' => 'nullable|date_format:Y-m-d', 'purpose' => 'required|string|min:5|max:2000', 'snapshot_version' => 'required|integer|min:0', 'inspection_kind' => 'required|in:full,quick',
            'inspection_metadata' => 'required|array', 'inspection_metadata.odometer' => 'required|integer|min:0|max:9999999', 'inspection_metadata.last_service_odometer' => 'nullable|integer|min:0|lte:inspection_metadata.odometer', 'inspection_metadata.notes' => 'nullable|string|max:2000', 'answers' => 'required|array', 'fitness' => 'required|array', 'conclusion' => 'required|in:fit,unfit', 'consent' => 'required|array', 'consent_locale' => 'nullable|in:id,en',
            'draft_id' => 'nullable|integer|min:1', 'draft_revision' => 'required_with:draft_id|nullable|integer|min:1', 'photos' => 'required_without:draft_id|nullable|array|min:1|max:8', 'photos.*' => 'required|image|mimes:jpg,jpeg,png,webp|max:10240'];
    }

    public function index(Request $r)
    {
        $r->validate(['q' => 'nullable|string|max:160', 'status' => 'nullable|in:pending,approved,rejected,held,stale,cancelled', 'scope' => 'nullable|in:approvals,mine', 'sort' => 'nullable|in:oldest,newest']);
        $u = $r->user();
        $q = VehicleRequest::with(['vehicle.approver', 'user', 'guestApplicant', 'decider'])->latest();
        if (! $u->isHead() && ! $u->hasCapability('manage_vehicles') && ! $u->hasCapability('view_security')) {
            $isGa = $u->teams()->where('code', 'GA')->exists();
            $q->where(fn ($q) => $q->where('user_id', $u->id)->orWhereHas('vehicle', fn ($v) => $v->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id))->when($isGa, fn ($q) => $q->orWhere('status', 'held')));
        }
        if ($r->input('scope') === 'mine') {
            $q->where('user_id', $u->id);
        }
        // DEC-067: the approval queue reads oldest first unless the user picks another order.
        if (($r->input('sort') ?? ($r->input('scope') === 'approvals' ? 'oldest' : 'newest')) === 'oldest') {
            $q->reorder()->oldest()->orderBy('id');
        }
        if ($r->input('scope') === 'approvals') {
            $q->whereHas('vehicle', fn ($v) => $v->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id));
        }
        if ($r->filled('q')) {
            $q->whereHas('vehicle', fn ($v) => $v->where('plate', 'ilike', '%'.str_replace(['%', '_'], ['\\%', '\\_'], $r->input('q')).'%'));
        }
        if ($r->filled('status')) {
            $q->where('status', $r->input('status'));
        }

        return Inertia::render('Vehicles', ['vehicles' => Vehicle::inPortal()->where('active', true)->with(['borrower', 'guestBorrower', 'approver'])->orderBy('plate')->get(),
            'requests' => $q->paginate(25)->withQueryString(), 'filters' => $r->only('status', 'scope', 'q', 'sort'), 'canManage' => $u->hasCapability('manage_vehicles')]);
    }

    public function inspection(Request $r, Vehicle $vehicle)
    {
        $vehicle->ensureInPortal();
        abort_unless($vehicle->active, 404);
        $kind = InspectionCatalog::kind($vehicle);

        return response()->json(['vehicle' => $vehicle->load('holder', 'approver'), 'kind' => $kind, 'day' => InspectionCatalog::day(), 'fields' => InspectionCatalog::fields($kind, $vehicle), 'consent' => InspectionCatalog::CONSENT]);
    }

    public function create(Request $r, Vehicle $vehicle)
    {
        $vehicle->ensureInPortal();
        abort_unless($vehicle->active, 404);
        $kind = InspectionCatalog::kind($vehicle);

        return Inertia::render('VehicleForm', ['vehicle' => $vehicle->load('holder', 'approver'), 'kind' => $kind, 'fields' => InspectionCatalog::fields($kind, $vehicle), 'consent' => InspectionCatalog::CONSENT, 'requestRecord' => null, 'operationalDay' => InspectionCatalog::day(), 'draft' => app(DraftService::class)->forPage($r->user(), $r->input('draft'), 'vehicle', $vehicle->id)]);
    }

    public function store(Request $r, VehicleService $service)
    {
        $data = $r->validate($this->rules());
        if (! empty($data['draft_id'])) {
            $url = app(DraftService::class)->consume($r->user(), $data['draft_id'], $data['draft_revision'], 'vehicle', (int) $data['vehicle_id'], function ($saved) use ($r, $service, $data) {
                $photos = [...$saved, ...$r->file('photos', [])];
                abort_if(count($photos) > 8, 422);

                return '/vehicle-requests/'.$service->submit($r->user(), $data, $photos)->id;
            });

            return redirect($url)->with('submitted', true)->with('success', UiText::translate('Pengajuan tercatat.'));
        }
        $record = $service->submit($r->user(), $data, $r->file('photos', []));

        return redirect('/vehicle-requests/'.$record->id)->with('submitted', true)->with('success', $record->status === 'held' ? UiText::translate('Pengajuan ditahan untuk tindak lanjut.') : UiText::translate('Pengajuan tercatat.'));
    }

    public function show(Request $r, VehicleRequest $vehicleRequest)
    {
        $record = $vehicleRequest->load(['vehicle', 'user', 'guestApplicant', 'decider', 'attachments', 'revisions']);
        abort_unless(Access::vehicle($r->user(), $record), 403);
        $u = $r->user();

        $available = $record->vehicle->kind === 'shared' && $record->vehicle->portal_enabled;

        return Inertia::render('VehicleDetail', ['record' => $record, 'canDecide' => $available && in_array($u->id, [$record->vehicle->approver_id, $record->vehicle->backup_approver_id], true) && $record->status === 'pending',
            'canRefresh' => $available && $u->id === $record->user_id && in_array($record->status, ['pending', 'held', 'stale'], true), 'borrowerNrp' => $record->borrowerIdentity()?->employee_id, 'labels' => InspectionCatalog::ITEMS + InspectionCatalog::QUICK]);
    }

    public function refreshForm(Request $r, VehicleRequest $vehicleRequest)
    {
        abort_unless($vehicleRequest->user_id === $r->user()->id && in_array($vehicleRequest->status, ['pending', 'held', 'stale'], true), 403);
        $v = $vehicleRequest->vehicle;
        $v->ensureInPortal();
        $kind = InspectionCatalog::kind($v);

        return Inertia::render('VehicleForm', ['vehicle' => $v->load('holder', 'approver'), 'kind' => $kind, 'fields' => InspectionCatalog::fields($kind, $v), 'consent' => InspectionCatalog::CONSENT, 'requestRecord' => $vehicleRequest, 'operationalDay' => InspectionCatalog::day(), 'draft' => app(DraftService::class)->forPage($r->user(), $r->input('draft'), 'vehicle_refresh', $vehicleRequest->id)]);
    }

    public function refresh(Request $r, VehicleRequest $vehicleRequest, VehicleService $service)
    {
        $data = $r->validate($this->rules(false));
        if (! empty($data['draft_id'])) {
            $url = app(DraftService::class)->consume($r->user(), $data['draft_id'], $data['draft_revision'], 'vehicle_refresh', $vehicleRequest->id, function ($saved) use ($r, $service, $vehicleRequest, $data) {
                $photos = [...$saved, ...$r->file('photos', [])];
                abort_if(count($photos) > 8, 422);
                $service->refresh($r->user(), $vehicleRequest, $data, $photos);

                return '/vehicle-requests/'.$vehicleRequest->id;
            });

            return redirect($url)->with('success', UiText::translate('Pemeriksaan diperbarui.'));
        }
        $service->refresh($r->user(), $vehicleRequest, $data, $r->file('photos', []));

        return redirect('/vehicle-requests/'.$vehicleRequest->id)->with('success', UiText::translate('Pemeriksaan diperbarui.'));
    }

    public function approve(Request $r, VehicleRequest $vehicleRequest, VehicleService $s)
    {
        $s->decide($r->user(), $vehicleRequest, true, null);

        return back()->with('success', UiText::translate('Izin tercatat; tanggung jawab telah berpindah.'));
    }

    public function reject(Request $r, VehicleRequest $vehicleRequest, VehicleService $s)
    {
        $d = $r->validate(['reason' => 'required|string|min:3|max:2000']);
        $s->decide($r->user(), $vehicleRequest, false, $d['reason']);

        return back()->with('success', UiText::translate('Keputusan tercatat.'));
    }

    public function cancel(Request $r, VehicleRequest $vehicleRequest, VehicleService $s)
    {
        $s->cancel($r->user(), $vehicleRequest);

        return back()->with('success', UiText::translate('Pengajuan dibatalkan.'));
    }

    public function security(Request $r)
    {
        abort_unless($r->user()->hasCapability('view_security') || $r->user()->isHead(), 403);
        $q = Vehicle::inPortal()->with(['borrower', 'guestBorrower', 'currentRequest.user', 'currentRequest.guestApplicant', 'currentRequest.decider', 'latestRequest.user', 'latestRequest.guestApplicant'])->where('active', true);
        if ($r->filled('search')) {
            $q->where('plate', 'ilike', '%'.str_replace(['%', '_'], ['\\%', '\\_'], $r->string('search')).'%');
        }
        $payload = ['vehicles' => $q->orderBy('plate')->get(), 'checkedAt' => now()->toIso8601String(), 'day' => InspectionCatalog::day(), 'search' => $r->input('search', '')];

        return $r->expectsJson() ? response()->json($payload) : Inertia::render('Security', $payload);
    }
}
