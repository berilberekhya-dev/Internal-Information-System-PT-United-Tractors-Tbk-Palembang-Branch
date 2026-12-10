<?php

namespace App\Services;

use App\Models\Asset;
use App\Models\AssetClaim;
use App\Models\Stocktake;
use App\Models\StocktakeTarget;
use App\Models\User;
use App\Support\InspectionCatalog;
use App\Support\UiText;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AssetService
{
    public function __construct(private EventService $events) {}

    private function fail(string $m): never
    {
        throw ValidationException::withMessages(['action' => $m]);
    }

    public function claim(User $u, string $number, string $serial): AssetClaim
    {
        return DB::transaction(function () use ($u, $number, $serial) {
            $asset = Asset::where('asset_number', $number)->where('serial_number', $serial)->lockForUpdate()->first();
            $prior = AssetClaim::where('user_id', $u->id)->where('asset_number', $number)->where('serial_number', $serial)->where('status', 'pending')->first();
            if ($prior) {
                return $prior;
            }
            $claim = AssetClaim::create(['asset_id' => $asset?->id, 'user_id' => $u->id, 'asset_number' => $number, 'serial_number' => $serial, 'snapshot_version' => $asset?->version]);
            if ($asset && (! $asset->user_id && ! $asset->external_name || $asset->user_id === $u->id)) {
                $asset->update(['user_id' => $u->id, 'external_name' => null, 'external_position' => null, 'external_organization' => null, 'version' => $asset->version + 1]);
                $claim->update(['status' => 'approved', 'decided_at' => now(), 'reason' => UiText::translate('Pencocokan aset tanpa konflik')]);
                AuditService::record($u, 'asset.allocated', $asset, ['claim_id' => $claim->id, 'user_id' => $u->id]);
            } else {
                $ids = User::where('active', true)->get()->filter(fn ($a) => $a->hasCapability('manage_assets'))->pluck('id');
                $this->events->notify($ids, 'asset.claim:'.$claim->id, 'Alokasi perlu diverifikasi', $number, '/assets');
            }
            AuditService::record($u, 'asset.claimed', $claim);

            return $claim->fresh();
        }, 3);
    }

    public function decide(User $u, AssetClaim $claim, bool $approved, string $reason): void
    {
        abort_unless($u->hasCapability('manage_assets'), 403);
        $result = DB::transaction(function () use ($u, $claim, $approved, $reason) {
            $asset = Asset::where('asset_number', $claim->asset_number)->where('serial_number', $claim->serial_number)->lockForUpdate()->first();
            $c = AssetClaim::lockForUpdate()->findOrFail($claim->id);
            if ($c->status === ($approved ? 'approved' : 'rejected')) {
                return null;
            }
            if ($c->status !== 'pending') {
                return UiText::translate('Permintaan tidak lagi menunggu verifikasi.');
            }
            if ($approved) {
                if (! $asset) {
                    return UiText::translate('Daftarkan/cocokkan master aset terlebih dahulu.');
                }
                if ($c->asset_id && $c->snapshot_version !== $asset->version) {
                    $c->update(['status' => 'stale']);

                    return UiText::translate('Alokasi sudah berubah. Pegawai perlu mengajukan ulang.');
                }
                if (! $c->user->active) {
                    return UiText::translate('Akun pengguna tidak aktif.');
                }
                $previous = ['user_id' => $asset->user_id, 'external_name' => $asset->external_name, 'pic_id' => $asset->pic_id];
                $asset->update(['user_id' => $c->user_id, 'external_name' => null, 'external_position' => null, 'external_organization' => null, 'version' => $asset->version + 1]);
                AuditService::record($u, 'asset.transferred', $asset, ['previous' => $previous, 'user_id' => $c->user_id, 'claim_id' => $c->id]);
            }
            $c->update(['asset_id' => $asset?->id, 'status' => $approved ? 'approved' : 'rejected', 'decided_by' => $u->id, 'decided_at' => now(), 'reason' => $reason]);
            AuditService::record($u, 'asset.claim_decided', $c, ['accepted' => $approved, 'reason' => $reason]);
            $this->events->notify([$c->user_id], 'asset.decided:'.$c->id, 'Alokasi '.($approved ? 'disetujui' : 'ditolak'), $c->asset_number, '/assets');

            return null;
        }, 3);
        if ($result) {
            $this->fail($result);
        }
    }

    public function createStocktake(User $u, array $data): Stocktake
    {
        abort_unless($u->hasCapability('manage_assets'), 403);

        return DB::transaction(function () use ($u, $data) {
            $s = Stocktake::create([...collect($data)->only(['title', 'starts_on', 'ends_on'])->all(), 'created_by' => $u->id]);
            foreach (array_unique($data['asset_ids']) as $id) {
                $s->targets()->create(['asset_id' => $id]);
            }
            AuditService::record($u, 'stocktake.created', $s, ['target_count' => count(array_unique($data['asset_ids']))]);

            return $s;
        });
    }

    public function confirm(User $u, Stocktake $s, int $assetId, string $condition, string $location): void
    {
        DB::transaction(function () use ($u, $s, $assetId, $condition, $location) {
            $asset = Asset::lockForUpdate()->findOrFail($assetId);
            abort_unless($u->hasCapability('manage_assets') || $asset->user_id === $u->id || $asset->pic_id === $u->id, 403);
            $target = StocktakeTarget::where('stocktake_id', $s->id)->where('asset_id', $assetId)->lockForUpdate()->firstOrFail();
            $day = InspectionCatalog::day();
            if ($day < $s->starts_on->format('Y-m-d') || $day > $s->ends_on->format('Y-m-d')) {
                $this->fail(UiText::translate('Kampanye belum aktif atau sudah berakhir.'));
            }
            if ($target->confirmed_at) {
                return;
            }
            $target->update(['confirmed_by' => $u->id, 'confirmed_at' => now(), 'snapshot' => ['asset_number' => $asset->asset_number, 'serial_number' => $asset->serial_number, 'user_id' => $asset->user_id, 'external_name' => $asset->external_name, 'pic_id' => $asset->pic_id, 'condition' => $condition, 'location' => $location]]);
            $asset->update(['condition' => $condition, 'location' => $location]);
            AuditService::record($u, 'stocktake.confirmed', $target, ['asset_id' => $asset->id]);
        }, 3);
    }
}
