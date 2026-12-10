import {t} from '../../lib/i18n';
import {Head, Link} from '@inertiajs/react';
import {ArrowRight} from 'lucide-react';
import {Badge, Empty, PageHeading, PaginationLinks, Panel} from '../../components/UI';
import {date} from '../../lib/display';
import type {Pagination} from '../../types';
import {reference, type Service} from './request-labels';
import type {Services} from './Landing';
import PublicShell from './Shell';

type Item = {id: number; title: string; status: string; date: string};
type Draft = {id: number; type: string; title: string|null; url: string};
export default function Requests({services, kind, records, drafts}: {services: Services; kind: Service; records: Pagination<Item>; drafts: Draft[]}) {
    return <PublicShell>
        <Head title="Cek pengajuan saya"/>
        <Link className="text-link" href="/">← Layanan</Link>
        <PageHeading title="Cek pengajuan saya" description="Lihat status dan tindak lanjut pengajuan dari email yang sudah diverifikasi."/>
        <nav className="public-section-tabs" aria-label="Pilih jenis pengajuan">
            {Object.entries(services).map(([key, [name]]) => <Link className={'button '+(kind===key ? 'primary' : '')} aria-current={kind===key?'page':undefined} key={key} href={'/public/requests?kind='+key}>{name}</Link>)}
        </nav>
        <Panel title={services[kind][0]}>
            {records.data.length ? <div className="panel-body stack"><ul className="public-records">{records.data.map(record => <li key={record.id}>
                <Link href={'/public/requests/'+kind+'/'+record.id}><small>{reference(kind, record.id)} · {date(record.date)}</small>
                    <strong>{record.title}</strong><Badge value={record.status}/><ArrowRight aria-hidden="true" size={18}/></Link>
            </li>)}</ul><PaginationLinks page={records}/></div> : <Empty title={t("Belum ada pengajuan untuk layanan ini")} body={t("Ajukan layanan dari halaman depan, lalu pantau statusnya di sini.")}/>}
        </Panel>
        {drafts.length > 0 && <Panel title="Lanjutkan draft"><ul className="public-records panel-body">{drafts.map(draft => <li key={draft.id}>
            <Link href={draft.url}><strong>{draft.title || services[draft.type==='vehicle_refresh'?'vehicle':draft.type]?.[0] || 'Lanjutkan draft'}</strong><ArrowRight size={18}/></Link>
        </li>)}</ul></Panel>}
    </PublicShell>;
}
