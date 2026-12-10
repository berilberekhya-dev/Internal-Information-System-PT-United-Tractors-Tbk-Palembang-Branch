<!doctype html>
<html lang="{{ app()->getLocale() }}" data-font-size="{{ request()->attributes->get('portal_preferences')['font_size'] ?? 'medium' }}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f4c400"><link rel="icon" type="image/png" href="/branding/ut-icon.png"><title inertia>Portal Operasional UT Palembang</title>
<script>
(function(){var p={{ Illuminate\Support\Js::from(request()->attributes->get('portal_preferences', ['theme'=>'system','locale'=>'id','font_size'=>'medium'])) }};var dark=p.theme==='dark'||(p.theme==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';document.documentElement.style.colorScheme=dark?'dark':'light';})();
</script>
@php
    $vite = app(Illuminate\Foundation\Vite::class);
    $assetTags = (string) $vite(['resources/css/app.css', 'resources/js/app.tsx']);
    $pageRecovery = null;
    $recoveryImports = [];
    $retry = request()->query('_portal_retry');
    if (is_string($retry) && preg_match('/^[a-z0-9]{1,20}$/D', $retry) && ! $vite->isRunningHot() && is_file(public_path('build/manifest.json'))) {
        $manifest = json_decode(file_get_contents(public_path('build/manifest.json')), true);
        foreach ($manifest ?? [] as $key => $chunk) {
            if (str_ends_with($chunk['file'] ?? '', '.js')) {
                $asset = $vite->asset($key);
                $recoveryImports[$asset] = $asset.'?portal_retry='.$retry;
            }
        }
        $component = data_get($page, 'component');
        $entry = 'resources/js/pages/'.$component.'.tsx';
        if (isset($manifest[$entry])) {
            $pageRecovery = ['component' => $component, 'url' => $vite->asset($entry).'?portal_retry='.$retry];
        }
        $appAsset = $vite->asset('resources/js/app.tsx');
        $assetTags = str_replace('src="'.e($appAsset).'"', 'src="'.e($appAsset.'?portal_retry='.$retry).'"', $assetTags);
    }
@endphp
@if($recoveryImports)
<script type="importmap">{!! Illuminate\Support\Js::encode(['imports' => $recoveryImports]) !!}</script>
@endif
@viteReactRefresh
{!! $assetTags !!}
@if($pageRecovery)
<script type="application/json" id="portal-recovery-module">{!! Illuminate\Support\Js::encode($pageRecovery) !!}</script>
@endif
@inertiaHead
</head><body>
@php
    // DEC-066: the boot screen already has the shape of what is loading.
    $bootComponent = (string) data_get($page, 'component');
    $bootPublic = $bootComponent === 'Login' || str_starts_with($bootComponent, 'Public/');
    $bootShell = ! $bootPublic && data_get($page, 'props.auth.user') && ! in_array($bootComponent, ['Error', 'Gate'], true);
    $bootKind = match (true) {
        in_array($bootComponent, ['Home', 'Dashboard', 'Services', 'Showcase', 'Information', 'Department'], true) => 'cards',
        in_array($bootComponent, ['Settings', 'Profile'], true) || (bool) preg_match('/(Form|Create)$/', $bootComponent) => 'form',
        str_ends_with($bootComponent, 'Detail') => 'detail',
        default => 'list',
    };
@endphp
<div id="portal-boot-status" class="portal-boot" role="status" aria-live="polite">
<div class="portal-boot-loading">
<p class="{{ $bootPublic || $bootShell ? 'sr-only' : 'boot-text' }}">{{ App\Support\UiText::translate('Sedang membuka portal…') }}</p>
@if($bootPublic)
<div class="boot-splash" aria-hidden="true"><div class="entry-content"><div class="entry-brand"><div class="entry-mark"><svg class="entry-ring" viewBox="0 0 100 100" focusable="false"><circle class="entry-ring-track" cx="50" cy="50" r="47"/></svg><span class="entry-emblem"><span class="image-frame ut-logo-frame ut-mark-frame"><img class="ut-logo ut-mark" src="/branding/ut-icon.png" alt="" width="100" height="100"></span></span></div><div class="entry-wordmark"><strong>UNITED TRACTORS</strong><span>member of <b>ASTRA</b></span></div></div><p class="entry-tagline">Terbang Melesat, Lanjakke Nian!</p></div></div>
@elseif($bootShell)
<div class="boot-shell" aria-hidden="true"><div class="boot-sidebar"><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i></div><div class="boot-main"><div class="boot-top"><i class="skeleton"></i></div>@include('partials.page-skeleton', ['kind' => $bootKind])</div></div>
@endif
</div>
<div id="portal-boot-recovery" class="boot-recovery" hidden>
<h1>{{ App\Support\UiText::translate('Halaman belum dapat dimuat') }}</h1>
<p>{{ App\Support\UiText::translate('Periksa koneksi, lalu coba lagi. Draft yang sudah tersimpan tetap dapat dilanjutkan dari beranda.') }}</p>
<button type="button" onclick="var url=new window.URL(window.location.href);url.searchParams.set('_portal_retry',Date.now().toString(36));window.location.replace(url.href)" style="min-height:44px;padding:10px 18px;font:inherit;cursor:pointer">{{ App\Support\UiText::translate('Coba lagi') }}</button>
</div>
</div>
@inertia
<script>
(function(){
 function recover(){var s=document.getElementById('portal-boot-status'),r=document.getElementById('portal-boot-recovery');if(!s||!r)return;s.firstElementChild.hidden=true;r.hidden=false;s.setAttribute('role','alert');}
 window.addEventListener('error',function(e){if(e.target&&e.target.tagName==='SCRIPT'&&e.target.type==='module')recover();},true);
 window.setTimeout(recover,8000);
})();
</script>
</body></html>

