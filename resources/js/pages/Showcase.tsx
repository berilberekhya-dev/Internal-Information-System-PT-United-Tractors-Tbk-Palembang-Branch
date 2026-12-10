import ActiveFilters from '../components/ActiveFilters';
import {Head,Link,router,useRemember} from '@inertiajs/react';
import {useState} from 'react';
import {Plus,Search,SlidersHorizontal,LoaderCircle} from 'lucide-react';
import {PageHeading,Panel,Empty,PaginationLinks} from '../components/UI';
import ShowcaseCard from '../components/ShowcaseCard';
import {t} from '../lib/i18n';
import {label} from '../lib/display';
import type {Achievement,Pagination} from '../types';
export default function Showcase({records,filters,departments,canManage}:{records:Pagination<Achievement>;filters:{q?:string;department?:string;kind?:string};departments:string[];canManage:boolean}){
 const [search,setSearch]=useRemember(filters.q??'','showcase-search');
 const [filtersOpen,setFiltersOpen]=useRemember(false,'showcase-filters-open');
 const [busy,setBusy]=useState(false);
 const activeFilters=[filters.department,filters.kind?label(filters.kind):''].filter(Boolean);
 const apply=(next:Record<string,string>)=>router.get('/showcase',{...filters,q:search,...next},{preserveState:true,preserveScroll:true,onStart:()=>setBusy(true),onFinish:()=>setBusy(false)});
 return <><Head title={t('Pelatihan & pencapaian')}/><PageHeading title={t('Pelatihan & pencapaian')} description={t('Pelatihan dan pencapaian rekan lintas departemen.')} action={canManage?<Link className="button primary" href="/showcase/create"><Plus size={18}/>{t('Tambah pencapaian')}</Link>:undefined}/>
 <form className="showcase-search" aria-busy={busy} onSubmit={e=>{e.preventDefault();apply({q:search});}}><input type="search" className="input" aria-label={t('Cari pegawai atau pencapaian')} placeholder={t('Cari nama / judul')} value={search} onChange={e=>setSearch(e.target.value)}/><button className="button search-submit" disabled={busy} aria-label={t('Cari')}>{busy?<LoaderCircle size={19} className="spin"/>:<Search size={19}/>}</button><button type="button" className="button filter-toggle" aria-expanded={filtersOpen} aria-controls="showcase-filter-panel" onClick={()=>setFiltersOpen(v=>!v)}><SlidersHorizontal size={18}/>{t('Filter')}{activeFilters.length>0&&<span className="filter-count">{activeFilters.length}</span>}</button></form>
 <div id="showcase-filter-panel" className="showcase-filter-panel" hidden={!filtersOpen}><label><span>{t('Departemen')}</span><select className="input" aria-label={t('Filter departemen')} disabled={busy} value={filters.department??''} onChange={e=>apply({department:e.target.value})}><option value="">{t('Semua departemen')}</option>{departments.map(d=><option key={d}>{d}</option>)}</select></label><label><span>{t('Kategori')}</span><select className="input" aria-label={t('Filter kategori')} disabled={busy} value={filters.kind??''} onChange={e=>apply({kind:e.target.value})}><option value="">{t('Semua kategori')}</option>{['training','qualification','achievement'].map(k=><option key={k} value={k}>{label(k)}</option>)}</select></label>{activeFilters.length>0&&<button type="button" className="button" disabled={busy} onClick={()=>apply({department:'',kind:''})}>{t('Reset filter')}</button>}</div>
 <div className="showcase-results" aria-live="polite"><p className="result-count">{records.total} {t('pencapaian ditemukan')}</p><ActiveFilters items={[...(filters.q?[{key:'q',label:'Pencarian',value:filters.q}]:[]),...(filters.department?[{key:'department',label:'Departemen',value:filters.department}]:[]),...(filters.kind?[{key:'kind',label:'Kategori',value:label(filters.kind)}]:[])]} onRemove={key=>apply({[key]:''})} busy={busy}/></div>
 {records.data.length?<div className="showcase-grid">{records.data.map(r=><ShowcaseCard key={r.id} record={r} editor={canManage}/>)}</div>:<Panel><Empty title={t('Belum ada pencapaian yang ditampilkan')} body={canManage?t('Tambahkan data pegawai, lalu publikasikan agar terlihat di beranda.'):t('Data akan tampil setelah petugas memublikasikannya. Coba ubah filter bila pencarian tidak menemukan hasil.')}/></Panel>}<PaginationLinks page={records}/></>;
}
