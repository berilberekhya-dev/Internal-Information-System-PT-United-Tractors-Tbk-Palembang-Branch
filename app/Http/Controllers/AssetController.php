<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetClaim;
use App\Models\Stocktake;
use App\Models\StocktakeTarget;
use App\Models\User;
use App\Services\AssetService;
use App\Support\ListQuery;
use App\Support\UiText;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AssetController extends Controller
{
    public function index(Request $r)
    {
        $u = $r->user();
        $manage = $u->hasCapability('manage_assets');
        $filters = $r->validate(['scope' => 'nullable|in:mine,manage', 'q' => 'nullable|string|max:160', 'condition' => 'nullable|in:normal,suboptimal', 'material' => 'nullable|in:pc,laptop', 'claim_status' => 'nullable|in:pending,approved,rejected,stale']);
        $scope = $filters['scope'] ?? (($manage || $u->isHead()) ? 'manage' : 'mine');
        abort_unless($scope === 'mine' || $manage || $u->isHead(), 403);
        abort_if($r->filled('editor') && ! $manage, 403);
        $editorRecord = $r->filled('editor') && $r->filled('record') ? Asset::findOrFail($r->integer('record')) : null;
        $q = Asset::with(['user', 'pic'])->orderBy('asset_number');
        $claims = AssetClaim::with(['user', 'asset'])->oldest();
        if ($scope === 'mine') {
            $q->where(fn ($row) => $row->where('user_id', $u->id)->orWhere('pic_id', $u->id));
            $claims->where('user_id', $u->id);
        }
        ListQuery::search($q, $r, ['asset_number', 'serial_number', 'brand', 'location', 'external_name'], ['user' => ['name', 'employee_id'], 'pic' => ['name']]);
        ListQuery::search($claims, $r, ['asset_number', 'serial_number'], ['user' => ['name', 'employee_id']]);
        foreach (['condition', 'material'] as $field) {
            if ($r->filled($field)) {
                $q->where($field, $r->input($field));
            }
        }
        if ($r->filled('claim_status')) {
            $claims->where('status', $r->input('claim_status'));
        }
        $page = $claims->paginate(25, ['*'], 'claims_page')->withQueryString();

        return Inertia::render('Assets', ['editorRecord' => $editorRecord, 'assets' => $q->paginate(25, ['*'], 'assets_page')->withQueryString(), 'claims' => $page->items(), 'claimsPage' => $page, 'scope' => $scope, 'filters' => $filters, 'canOverview' => $manage || $u->isHead(), 'canManage' => $manage, 'users' => $manage && $r->filled('editor') ? User::where('active', true)->orderBy('name')->get(['id', 'name', 'employee_id']) : []]);
    }

    public function claim(Request $r, AssetService $s)
    {
        $d = $r->validate(['asset_number' => 'required|string|max:100', 'serial_number' => 'required|string|max:160']);
        $c = $s->claim($r->user(), $d['asset_number'], $d['serial_number']);

        return back()->with('success', $c->status === 'approved' ? UiText::translate('Perangkat telah dialokasikan.') : UiText::translate('Permintaan dikirim ke IT Officer.'));
    }

    public function decide(Request $r, AssetClaim $assetClaim, AssetService $s)
    {
        $d = $r->validate(['accepted' => 'required|boolean', 'reason' => 'required|string|min:3|max:2000']);
        $s->decide($r->user(), $assetClaim, (bool) $d['accepted'], $d['reason']);

        return back()->with('success', UiText::translate('Verifikasi alokasi tercatat.'));
    }

    public function stocktakes(Request $r)
    {
        $u = $r->user();
        $manage = $u->hasCapability('manage_assets');
        $overview = $manage || $u->isHead();
        $filters = $r->validate(['q' => 'nullable|string|max:160', 'period' => 'nullable|in:active,upcoming,ended']);
        $visible = function ($q) use ($u, $overview) {
            if (! $overview) {
                $q->whereHas('asset', fn ($a) => $a->where(fn ($row) => $row->where('user_id', $u->id)->orWhere('pic_id', $u->id)));
            }
        };
        $q = Stocktake::withCount(['targets' => $visible, 'targets as confirmed_count' => function ($q) use ($visible) {
            $visible($q);
            $q->whereNotNull('confirmed_at');
        }])->latest();
        if (! $overview) {
            $q->whereHas('targets', $visible);
        }
        ListQuery::search($q, $r, ['title']);
        $today = now('Asia/Jakarta')->toDateString();
        if ($r->input('period') === 'active') {
            $q->whereDate('starts_on', '<=', $today)->whereDate('ends_on', '>=', $today);
        }
        if ($r->input('period') === 'upcoming') {
            $q->whereDate('starts_on', '>', $today);
        }
        if ($r->input('period') === 'ended') {
            $q->whereDate('ends_on', '<', $today);
        }
        $page = $q->paginate(10)->withQueryString();
        $editor = $r->input('editor') === 'stocktake';
        abort_if($editor && ! $manage, 403);

        return Inertia::render('Stocktakes', ['campaigns' => $page->items(), 'campaignsPage' => $page, 'filters' => $filters, 'canManage' => $manage, 'assets' => $manage && $editor ? Asset::orderBy('asset_number')->get() : []]);
    }

    public function stocktakeDetail(Request $r, Stocktake $stocktake)
    {
        $u = $r->user();
        $manage = $u->hasCapability('manage_assets');
        $overview = $manage || $u->isHead();
        $filters = $r->validate(['q' => 'nullable|string|max:160', 'confirmation' => 'nullable|in:pending,confirmed']);
        $visible = StocktakeTarget::where('stocktake_id', $stocktake->id);
        if (! $overview) {
            $visible->whereHas('asset', fn ($a) => $a->where(fn ($row) => $row->where('user_id', $u->id)->orWhere('pic_id', $u->id)));
        }
        abort_unless($overview || (clone $visible)->exists(), 403);
        $stocktake->setAttribute('targets_count', (clone $visible)->count());
        $stocktake->setAttribute('confirmed_count', (clone $visible)->whereNotNull('confirmed_at')->count());
        $q = $visible->with(['asset.user', 'asset.pic'])->orderBy('id');
        ListQuery::search($q, $r, [], ['asset' => ['asset_number', 'serial_number', 'brand']]);
        if ($r->input('confirmation') === 'confirmed') {
            $q->whereNotNull('confirmed_at');
        }
        if ($r->input('confirmation') === 'pending') {
            $q->whereNull('confirmed_at');
        }

        return Inertia::render('StocktakeDetail', ['campaign' => $stocktake, 'targets' => $q->paginate(25)->withQueryString(), 'filters' => $filters, 'canManage' => $manage]);
    }

    public function createStocktake(Request $r, AssetService $s)
    {
        $d = $r->validate(['title' => 'required|string|max:160', 'starts_on' => 'required|date_format:Y-m-d', 'ends_on' => 'required|date_format:Y-m-d|after_or_equal:starts_on', 'asset_ids' => 'required|array|min:1', 'asset_ids.*' => 'required|distinct|exists:assets,id']);
        $s->createStocktake($r->user(), $d);

        return back()->with('success', UiText::translate('Kampanye stock taking dibuat.'));
    }

    public function confirm(Request $r, Stocktake $stocktake, AssetService $s)
    {
        $d = $r->validate(['asset_id' => 'required|exists:assets,id', 'condition' => 'required|in:normal,suboptimal', 'location' => 'required|string|max:160']);
        $s->confirm($r->user(), $stocktake, $d['asset_id'], $d['condition'], $d['location']);

        return back()->with('success', UiText::translate('Perangkat dikonfirmasi.'));
    }
}
