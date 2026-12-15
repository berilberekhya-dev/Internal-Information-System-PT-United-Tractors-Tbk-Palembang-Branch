import {t} from '../lib/i18n';

type Kind = 'cards'|'form'|'detail'|'list';

/** Picks the skeleton shape from the destination path; same shapes as resources/views/partials/page-skeleton.blade.php. */
export function skeletonKind(href: string): Kind {
    const path = new URL(href, location.origin).pathname;
    if (/^\/(beranda|layanan|showcase|information|dasbor|departments\/[^/]+)$/.test(path)) return 'cards';
    if (/^\/(pengaturan|profile|bantuan)$|\/(create|edit|new|baru|ubah|request|inspection)$/.test(path)) return 'form';
    if (/\/(\d+|ST-[\w-]+)$/.test(path)) return 'detail';
    return 'list';
}

const bars = (count: number) => Array.from({length: count}, (_, i) => <i className="skeleton" key={i}/>);
const rows = (count: number) => <div className="skeleton-surface skeleton-list" aria-hidden="true">
    {Array.from({length: count}, (_, i) => <div className="skeleton-row" key={i}>{bars(2)}</div>)}
</div>;

export default function PageSkeleton({href, offset = 0}: {href: string; offset?: number}) {
    const kind = skeletonKind(href);
    return <div className="page-skeleton" data-kind={kind} style={offset ? {marginTop: offset} : undefined}>
        <p className="sr-only" role="status">{t('Memuat halaman…')}</p>
        <div className="skeleton-heading" aria-hidden="true">{bars(3)}</div>
        {kind === 'cards' && <>
            <div className="skeleton-cards" aria-hidden="true">
                {Array.from({length: 4}, (_, i) => <div className="skeleton-surface skeleton-card" key={i}>{bars(3)}</div>)}
            </div>
            {rows(3)}
        </>}
        {kind === 'form' && <div className="skeleton-surface skeleton-form" aria-hidden="true">
            {Array.from({length: 4}, (_, i) => <div className="skeleton-field" key={i}>{bars(2)}</div>)}
        </div>}
        {kind === 'detail' && <>
            <div className="skeleton-surface skeleton-summary" aria-hidden="true">{bars(4)}</div>
            {rows(3)}
        </>}
        {kind === 'list' && <>
            <i className="skeleton skeleton-toolbar" aria-hidden="true"/>
            {rows(6)}
        </>}
    </div>;
}
