<?php

namespace App\Services;

use App\Models\CaseRecord;
use App\Models\GuestApplicant;
use App\Models\PortalDraft;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Support\Access;
use App\Support\InspectionCatalog;
use App\Support\UiText;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class DraftService
{
    public function check(User|GuestApplicant $u, string $type, ?int $parent): ?Vehicle
    {
        abort_if($u instanceof User && (! $u->active || $u->must_change_password), 403);
        abort_if($u instanceof GuestApplicant && $type === 'resolution', 403);
        if ($type === 'vehicle') {
            $v = Vehicle::findOrFail($parent);
            $v->ensureInPortal();
            abort_unless($v->active, 403);

            return $v;
        }
        if ($type === 'vehicle_refresh') {
            $r = VehicleRequest::findOrFail($parent);
            $r->vehicle->ensureInPortal();
            abort_unless(GuestApplicant::owns($u, $r, 'user_id') && in_array($r->status, ['pending', 'held', 'stale'], true) && $r->vehicle->active, 403);

            return $r->vehicle;
        }
        if ($type === 'resolution') {
            $c = CaseRecord::findOrFail($parent);
            abort_unless(Access::caseWork($u, $c) && $c->pic_id === $u->id && $c->status === 'open' && $c->stage === 'in_progress', 403);
        } else {
            abort_unless(in_array($type, ($u instanceof GuestApplicant ? ['finding', 'it', 'feedback'] : ['finding', 'it']), true) && $parent === null, 422);
        }

        return null;
    }

    public function owned(User|GuestApplicant $u, PortalDraft $d, bool $active = true): void
    {
        abort_unless(GuestApplicant::owns($u, $d, 'user_id'), 403);
        if ($active) {
            abort_if($d->state !== 'active' || $d->expires_at->isPast(), 410);
            $this->check($u, $d->type, $d->parent_id);
        }
    }

    public function revision(PortalDraft $d, int $revision): void
    {
        abort_unless($revision === $d->revision, 409, UiText::translate('Draft berubah di tab lain. Muat versi terbaru atau simpan salinan.'));
    }

    public function payload(array $data): array
    {
        unset($data['consent'],$data['photos'],$data['draft_id'],$data['draft_revision']);
        abort_if(strlen(json_encode($data)) > 65536, 422);

        return $data;
    }

    public function context(?Vehicle $v): ?array
    {
        return $v ? ['vehicle_id' => $v->id, 'version' => $v->version, 'day' => InspectionCatalog::day()] : null;
    }

    public function touch(PortalDraft $d): void
    {
        $d->revision++;
        $d->expires_at = now()->addDays(7);
        $d->save();
    }

    public function invalidate(PortalDraft $d, ?Vehicle $v): bool
    {
        if (! $v || $d->context === $this->context($v)) {
            return false;
        }
        $old = $d->payload;
        $d->payload = ['purpose' => $old['purpose'] ?? '', 'inspection_metadata' => ['notes' => $old['inspection_metadata']['notes'] ?? '']];
        $d->context = $this->context($v);
        $this->removePhotos($d);
        $this->touch($d);

        return true;
    }

    public function removePhotos(PortalDraft $d): void
    {
        $paths = $d->photos()->pluck('path')->all();
        $d->photos()->delete();
        DB::afterCommit(fn () => Storage::disk('local')->delete($paths));
    }

    public function create(User|GuestApplicant $u, string $type, ?int $parent, array $payload, ?int $copyFrom = null): PortalDraft
    {
        $attachments = app(AttachmentService::class);

        return $attachments->transaction(function () use ($u, $type, $parent, $payload, $copyFrom, $attachments) {
            $u->newQuery()->whereKey($u->id)->lockForUpdate()->firstOrFail();
            $v = $this->check($u, $type, $parent);
            if (GuestApplicant::byOwner(PortalDraft::query(), $u, 'user_id')->where('state', 'active')->where('expires_at', '>', now())->count() >= 10) {
                throw ValidationException::withMessages(['draft' => UiText::translate('Maksimal 10 draft aktif. Hapus draft yang tidak dibutuhkan.')]);
            }
            // New/copy vehicle drafts cannot assert a stale inspection context.
            $data = $this->payload($payload);
            if ($v && ((isset($data['snapshot_version']) && (int) $data['snapshot_version'] !== $v->version) || ($data['inspection_day'] ?? InspectionCatalog::day()) !== InspectionCatalog::day())) {
                $data = ['purpose' => $data['purpose'] ?? '', 'inspection_metadata' => ['notes' => $data['inspection_metadata']['notes'] ?? '']];
            }
            $created = PortalDraft::create([...GuestApplicant::ownerColumns($u, 'user_id'), 'type' => $type, 'parent_id' => $parent, 'payload' => $data, 'context' => $this->context($v), 'expires_at' => now()->addDays(7), 'revision' => 1, 'state' => 'active']);
            if ($copyFrom) {
                $source = PortalDraft::whereKey($copyFrom)->lockForUpdate()->firstOrFail();
                $this->owned($u, $source);
                abort_unless($source->type === $type && $source->parent_id === $parent, 422);
                // Independent file paths keep expiry/deletion of either copy away from the other.
                if ($source->context === $created->context) {
                    $files = $source->photos()->get()->map(fn ($a) => new UploadedFile(Storage::disk('local')->path($a->path), $a->original_name, $a->mime, null, true))->all();
                    $attachments->save($u, 'draft', $created->id, $files, 'draft:copy');
                }
            }

            return $created;
        });
    }

    public function present(PortalDraft $d, bool $invalidated = false): array
    {
        return [...$d->toArray(), 'photos' => $d->photos()->get()->toArray(), 'invalidated' => $invalidated, 'resume_url' => $this->resumeUrl($d)];
    }

    public function resumeUrl(PortalDraft $d): string
    {
        $url = match ($d->type) {
            'vehicle' => '/vehicles/'.$d->parent_id.'/request',
            'vehicle_refresh' => '/vehicle-requests/'.$d->parent_id.'/refresh',
            'resolution' => '/cases/'.$d->parent_id,
            default => '/cases/create?kind='.$d->type
        };

        if ($d->guest_applicant_id) {
            $url = match ($d->type) {
                'vehicle' => '/public/vehicles/'.$d->parent_id.'/request',
                'vehicle_refresh' => '/public/vehicles/requests/'.$d->parent_id.'/refresh',
                default => '/public/services/'.$d->type,
            };
        }

        return $url.(str_contains($url, '?') ? '&' : '?').'draft='.$d->id;
    }

    public function forPage(User|GuestApplicant $u, mixed $id, string $type, ?int $parent): ?array
    {
        if (! $id) {
            return null;
        }

        return DB::transaction(function () use ($u, $id, $type, $parent) {
            $d = PortalDraft::whereKey($id)->lockForUpdate()->firstOrFail();
            $this->owned($u, $d);
            abort_unless($d->type === $type && $d->parent_id === $parent, 422);
            $changed = $this->invalidate($d, $this->check($u, $type, $parent));

            return $this->present($d, $changed);
        });
    }

    public function consume(User|GuestApplicant $u, int $id, int $revision, string $type, ?int $parent, callable $callback): string
    {
        return app(AttachmentService::class)->transaction(function () use ($u, $id, $revision, $type, $parent, $callback) {
            $d = PortalDraft::whereKey($id)->lockForUpdate()->firstOrFail();
            $this->owned($u, $d, false);
            abort_unless($d->type === $type && $d->parent_id === $parent, 422);
            if ($d->state === 'submitted') {
                return $d->result_url;
            }
            $this->owned($u, $d);
            $this->revision($d, $revision);
            $v = $this->check($u, $type, $parent);
            if ($v && $d->context !== $this->context($v)) {
                throw ValidationException::withMessages(['draft' => UiText::translate('Kondisi kendaraan atau tanggal berubah. Buka kembali draft untuk pemeriksaan baru.')]);
            }
            $url = $callback($d->photos()->get()->all());
            // A retried operational submission may return existing history without adopting new draft photos.
            $this->removePhotos($d);
            $d->update(['state' => 'submitted', 'payload' => [], 'result_url' => $url, 'revision' => $d->revision + 1]);

            return $url;
        });
    }

    public function expire(): int
    {
        $count = 0;
        PortalDraft::where('state', 'active')->where('expires_at', '<=', now())->orderBy('id')->chunkById(100, function ($items) use (&$count) {
            foreach ($items as $item) {
                DB::transaction(function () use ($item, &$count) {
                    $d = PortalDraft::whereKey($item->id)->lockForUpdate()->first();
                    if ($d && $d->state === 'active' && $d->expires_at->isPast()) {
                        $this->removePhotos($d);
                        $d->update(['state' => 'expired', 'payload' => []]);
                        $count++;
                    }
                });
            }
        });

        return $count;
    }
}
