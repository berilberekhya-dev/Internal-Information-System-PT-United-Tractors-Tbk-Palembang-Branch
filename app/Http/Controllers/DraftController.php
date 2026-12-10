<?php

namespace App\Http\Controllers;

use App\Http\Middleware\GuestSession;
use App\Models\Attachment;
use App\Models\GuestApplicant;
use App\Models\PortalDraft;
use App\Models\User;
use App\Models\VehicleRequest;
use App\Services\AttachmentService;
use App\Services\DraftService;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DraftController extends Controller
{
    private function owner(Request $request): User|GuestApplicant
    {
        if (! $request->is('public/*')) {
            return $request->user();
        }

        $draft = $request->route('draft') ?? PortalDraft::find($request->integer('copy_from'));
        if ($draft instanceof PortalDraft) {
            return GuestSession::owner($request, $draft->guest_applicant_id);
        }
        if ($request->input('type') === 'vehicle_refresh') {
            $record = VehicleRequest::findOrFail($request->integer('parent_id'));

            return GuestSession::owner($request, $record->guest_applicant_id);
        }

        return GuestSession::applicant($request) ?? abort(403);
    }

    public function index(Request $r, DraftService $s)
    {
        return response()->json(['items' => GuestApplicant::byOwner(PortalDraft::query(), $this->owner($r), 'user_id')->where('state', 'active')->where('expires_at', '>', now())->latest()->get()->map(fn ($d) => $s->present($d))]);
    }

    public function store(Request $r, DraftService $s)
    {
        $data = $r->validate(['type' => 'required|in:vehicle,vehicle_refresh,finding,it,resolution,feedback', 'parent_id' => 'nullable|integer|min:1', 'payload' => 'required|array', 'copy_from' => 'nullable|integer|min:1']);

        $draft = $s->create($this->owner($r), $data['type'], $data['parent_id'] ?? null, $data['payload'], $data['copy_from'] ?? null);
        $invalidated = $draft->context && ((isset($data['payload']['snapshot_version']) && (int) $data['payload']['snapshot_version'] !== $draft->context['version']) || (isset($data['payload']['inspection_day']) && $data['payload']['inspection_day'] !== $draft->context['day']));

        return response()->json($s->present($draft, (bool) $invalidated), 201);
    }

    public function show(Request $r, PortalDraft $draft, DraftService $s)
    {
        return DB::transaction(function () use ($r, $draft, $s) {
            $d = PortalDraft::whereKey($draft->id)->lockForUpdate()->firstOrFail();
            $s->owned($this->owner($r), $d);

            return response()->json($s->present($d, $s->invalidate($d, $s->check($this->owner($r), $d->type, $d->parent_id))));
        });
    }

    public function update(Request $r, PortalDraft $draft, DraftService $s)
    {
        $data = $r->validate(['revision' => 'required|integer|min:1', 'payload' => 'required|array']);

        return DB::transaction(function () use ($r, $draft, $s, $data) {
            $d = PortalDraft::whereKey($draft->id)->lockForUpdate()->firstOrFail();
            $s->owned($this->owner($r), $d);
            $s->revision($d, $data['revision']);
            if ($d->context !== $s->context($s->check($this->owner($r), $d->type, $d->parent_id))) {
                abort(409, UiText::translate('Tanggal atau kondisi kendaraan berubah. Lakukan pemeriksaan dan foto baru.'));
            }
            $d->payload = $s->payload($data['payload']);
            $s->touch($d);

            return response()->json($s->present($d));
        });
    }

    public function destroy(Request $r, PortalDraft $draft, DraftService $s)
    {
        $revision = $r->validate(['revision' => 'required|integer|min:1'])['revision'];

        return DB::transaction(function () use ($r, $draft, $s, $revision) {
            $d = PortalDraft::whereKey($draft->id)->lockForUpdate()->firstOrFail();
            $s->owned($this->owner($r), $d, false);
            abort_unless($d->state === 'active', 410);
            $s->revision($d, $revision);
            $s->removePhotos($d);
            $d->delete();

            return response()->json(['deleted' => true]);
        });
    }

    public function photo(Request $r, PortalDraft $draft, DraftService $s, AttachmentService $attachments)
    {
        $data = $r->validate(['revision' => 'required|integer|min:1', 'client_key' => 'required|uuid', 'photo' => 'required|image|mimes:jpg,jpeg,png,webp|max:10240']);

        return $attachments->transaction(function () use ($r, $draft, $s, $attachments, $data) {
            $d = PortalDraft::whereKey($draft->id)->lockForUpdate()->firstOrFail();
            $s->owned($this->owner($r), $d);
            if ($d->photos()->where('phase', 'draft:'.$data['client_key'])->exists()) {
                return response()->json($s->present($d));
            }
            $s->revision($d, $data['revision']);
            abort_unless($d->context === $s->context($s->check($this->owner($r), $d->type, $d->parent_id)), 409);
            abort_if($d->photos()->count() >= ($d->type === 'feedback' ? 5 : 8), 422);
            $attachments->save($this->owner($r), 'draft', $d->id, [$r->file('photo')], 'draft:'.$data['client_key']);
            $s->touch($d);

            return response()->json($s->present($d));
        });
    }

    public function deletePhoto(Request $r, PortalDraft $draft, Attachment $attachment, DraftService $s)
    {
        $revision = $r->validate(['revision' => 'required|integer|min:1'])['revision'];

        return DB::transaction(function () use ($r, $draft, $attachment, $s, $revision) {
            $d = PortalDraft::whereKey($draft->id)->lockForUpdate()->firstOrFail();
            $s->owned($this->owner($r), $d);
            $s->revision($d, $revision);
            abort_unless($attachment->owner_type === 'draft' && $attachment->owner_id === $d->id, 404);
            $path = $attachment->path;
            $attachment->delete();
            DB::afterCommit(fn () => Storage::disk('local')->delete($path));
            $s->touch($d);

            return response()->json($s->present($d));
        });
    }
}
