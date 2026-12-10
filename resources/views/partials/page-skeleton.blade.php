{{-- DEC-066: same markup as resources/js/components/PageSkeleton.tsx so boot and in-app waits look alike. --}}
<div class="page-skeleton" data-kind="{{ $kind }}" aria-hidden="true">
<div class="skeleton-heading"><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i></div>
@if($kind === 'cards')
<div class="skeleton-cards">@for($i = 0; $i < 4; $i++)<div class="skeleton-surface skeleton-card"><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i></div>@endfor</div>
<div class="skeleton-surface skeleton-list">@for($i = 0; $i < 3; $i++)<div class="skeleton-row"><i class="skeleton"></i><i class="skeleton"></i></div>@endfor</div>
@elseif($kind === 'form')
<div class="skeleton-surface skeleton-form">@for($i = 0; $i < 4; $i++)<div class="skeleton-field"><i class="skeleton"></i><i class="skeleton"></i></div>@endfor</div>
@elseif($kind === 'detail')
<div class="skeleton-surface skeleton-summary"><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i><i class="skeleton"></i></div>
<div class="skeleton-surface skeleton-list">@for($i = 0; $i < 3; $i++)<div class="skeleton-row"><i class="skeleton"></i><i class="skeleton"></i></div>@endfor</div>
@else
<i class="skeleton skeleton-toolbar"></i>
<div class="skeleton-surface skeleton-list">@for($i = 0; $i < 6; $i++)<div class="skeleton-row"><i class="skeleton"></i><i class="skeleton"></i></div>@endfor</div>
@endif
</div>
