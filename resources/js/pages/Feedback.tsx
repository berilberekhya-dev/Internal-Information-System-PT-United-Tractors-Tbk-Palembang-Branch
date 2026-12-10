import ActiveFilters from '../components/ActiveFilters';
import {Head,Link,router} from '@inertiajs/react';
import {PageHeading,Field,PaginationLinks,Empty} from '../components/UI';
import FeedbackStatus from '../components/FeedbackStatus';
import ResponsiveRecords from '../components/ResponsiveRecords';
import {date} from '../lib/display';
import {t} from '../lib/i18n';
import type {FeedbackReport,Pagination} from '../types';
export default function Feedback({records,filters,counts,statuses,types,canManage,reporters,pages}:{records:Pagination<FeedbackReport>;filters:Record<string,string>;counts:Record<string,number>;statuses:Record<string,string>;types:Record<string,string>;canManage:boolean;reporters:{id:number;name:string}[];pages:Record<string,string>}){
 const {q:_search,...visibleFilters}=filters;
 const visit=(updates:Record<string,string>)=>router.get('/feedback',{...visibleFilters,...updates},{preserveState:true,preserveScroll:true});
 const exportUrl=(format:string)=>'/feedback/export?'+new URLSearchParams({...visibleFilters,format});
 const pageLabel=(page:string)=>t(pages[page]??page);
 return <div className="feedback-page">
  <Head title={t('Feedback & Bug')}/>
  <PageHeading title={t('Feedback & Bug')} description={t('Laporkan kendala, bagikan ide, dan ikuti tindak lanjut prepilot.')} action={<Link className="button primary" href="/feedback/create">{t('Kirim feedback')}</Link>}/>
  <div className="feedback-status-tabs" role="group" aria-label={t('Filter status')}>
   <button type="button" className={'button '+(!filters.status?'primary':'')} aria-pressed={!filters.status} onClick={()=>visit({status:''})}>{t('Semua')} <span>({Object.values(counts).reduce((a,n)=>a+Number(n),0)})</span></button>
   {Object.entries(statuses).map(([key,text])=><button type="button" key={key} data-status={key} className="button feedback-status" aria-pressed={filters.status===key} onClick={()=>visit({status:key})}>{text} <span>({counts[key]??0})</span></button>)}
  </div>
  <section className="panel feedback-list">
   <div className="feedback-filters">
    <div className="form-grid">
     <Field label={t('Jenis')}><select value={filters.type??''} onChange={e=>visit({type:e.target.value})}><option value="">{t('Semua')}</option>{Object.entries(types).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></Field>
     <Field label={t('Pelapor')}><select value={filters.reporter??''} onChange={e=>visit({reporter:e.target.value})}><option value="">{t('Semua')}</option>{reporters.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
     <Field label={t('Halaman / modul')}><select value={filters.page??''} onChange={e=>visit({page:e.target.value})}><option value="">{t('Semua')}</option>{Object.entries(pages).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select></Field>
    </div>
    <div className="feedback-actions">
     <button className="button" type="button" onClick={()=>router.get('/feedback')}>{t('Reset filter')}</button>
     {canManage&&<><button className="button" type="button" onClick={()=>visit({archived:filters.archived==='1'?'0':'1'})}>{t(filters.archived==='1'?'Laporan aktif':'Lihat arsip')}</button><a className="button" href={exportUrl('md')}>{t('Ekspor Markdown')}</a><a className="button" href={exportUrl('csv')}>{t('Ekspor CSV')}</a></>}
    </div>
   </div>
   <ActiveFilters items={Object.entries(visibleFilters).filter(([key,value])=>['type','reporter','page','status'].includes(key)&&!!value).map(([key,value])=>({key,label:({type:'Jenis',reporter:'Pelapor',page:'Halaman / modul',status:'Status'} as Record<string,string>)[key],value:key==='page'?pageLabel(value):key==='reporter'?reporters.find(r=>String(r.id)===value)?.name??value:key==='type'?t(types[value]??value):statuses[value]??value}))} onRemove={key=>visit({[key]:''})}/>
   {records.data.length?<ResponsiveRecords records={records.data} getKey={r=>r.id} label={t('Daftar feedback')} title={r=><Link href={'/feedback/'+r.id}>FB-{r.id} · {r.title}</Link>}
    columns={[{label:t('Tanggal'),render:r=>date(r.created_at)},{label:t('Jenis'),render:r=>t(types[r.type])},{label:t('Status'),render:r=><FeedbackStatus status={r.status} label={statuses[r.status]}/>},{label:t('Pesan'),render:r=><Link href={'/feedback/'+r.id}>FB-{r.id} · {r.title}</Link>},{label:t('Pelapor'),render:r=>r.reporter?.name??r.guest_applicant?.name??'—'},{label:t('Halaman / modul'),render:r=>pageLabel(r.page)}]}
    fields={r=>[{label:t('Jenis'),value:t(types[r.type])},{label:t('Status'),value:<FeedbackStatus status={r.status} label={statuses[r.status]}/>},{label:t('Pelapor'),value:r.reporter?.name??r.guest_applicant?.name??'—'},{label:t('Tanggal'),value:date(r.created_at)},{label:t('Halaman / modul'),value:pageLabel(r.page)},{label:t('Uraian'),value:r.description,priority:'secondary'}]}
    actions={r=><Link href={'/feedback/'+r.id} className="button">{t('Lihat detail')}</Link>}/>:<Empty title={t('Belum ada feedback')} body={t('Kirim laporan pertama atau ubah filter.')}/>}
   <PaginationLinks page={records}/>
  </section>
 </div>;
}
