import {Link,router,useRemember} from '@inertiajs/react';
import {useState,useEffect} from 'react';import {Search,SlidersHorizontal,CircleHelp} from 'lucide-react';import {t} from '../lib/i18n';
type Filter={name:string;label:string;options:{value:string;label:string}[]};
export default function ListToolbar({href,filters:rawFilters={},controls=[],total,label='Cari',placeholder='Cari',preserveKeys=[]}:{href:string;filters?:Record<string,string|undefined>;controls?:Filter[];total:number;label?:string;placeholder?:string;preserveKeys?:string[]}){
 const filters=Object.fromEntries(Object.entries(rawFilters));
 const [q,setQ]=useRemember(filters.q??'','query:'+href+':'+label+':'+(filters.scope??'')),[expanded,setExpanded]=useRemember(false,'filters:'+href+':'+label),[busy,setBusy]=useState(false);
 useEffect(()=>setQ(filters.q??''),[filters.q]);
 const selected=controls.filter(c=>Boolean(filters[c.name]));
 const apply=(next:Record<string,string>)=>{const values:Record<string,string|undefined>={...filters,q,...next};delete values.page;router.get(href,values,{preserveState:true,preserveScroll:true,onStart:()=>setBusy(true),onFinish:()=>setBusy(false)});};
 const reset=()=>{setQ('');const kept=Object.fromEntries(preserveKeys.map(key=>[key,filters[key]??'']));router.get(href,kept,{preserveState:true,preserveScroll:true,onStart:()=>setBusy(true),onFinish:()=>setBusy(false)});};
 return <section className="list-toolbar" aria-busy={busy}><form className="list-search" onSubmit={e=>{e.preventDefault();apply({});}}><input className="input" aria-label={t(label)} placeholder={t(placeholder)} value={q} onChange={e=>setQ(e.target.value)}/><button className="button" type="submit" disabled={busy} aria-label={t('Cari')}><Search size={20}/></button>{controls.length>0&&<button className="button" type="button" aria-label={t('Filter')} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><SlidersHorizontal size={18}/>{t('Filter')}{selected.length>0&&<span className="filter-count">{selected.length}</span>}</button>}</form>
 {expanded&&<div className="list-filters">{controls.map(c=><label key={c.name}>{t(c.label)}<select className="input" aria-label={t(c.label)} value={filters[c.name]??''} onChange={e=>apply({[c.name]:e.target.value})} disabled={busy}><option value="">{t('Semua')}</option>{c.options.map(o=><option key={o.value} value={o.value}>{t(o.label)}</option>)}</select></label>)}<button className="button" type="button" onClick={reset} disabled={busy}>{t('Reset filter')}</button></div>}
 {(selected.length>0||filters.q)&&<div className="active-filter-summary filter-chips" aria-label={t('Filter aktif')}>{filters.q&&<button type="button" className="button small" disabled={busy} onClick={()=>{setQ('');apply({q:''});}}>{t('Pencarian')}: {filters.q} ×</button>}{selected.map(c=><button type="button" className="button small" key={c.name} disabled={busy} aria-label={t('Hapus filter')+': '+t(c.label)} onClick={()=>apply({[c.name]:''})}>{t(c.label)}: {t(c.options.find(o=>o.value===filters[c.name])?.label??filters[c.name]!)} ×</button>)}</div>}
 <p className="result-count" role="status">{busy?t('Memuat…'):t(':count hasil ditemukan',{count:total})}</p></section>;
}
// DEC-067: help is open on the first visit of a page, then stays a small toggle (remembered per page in this browser).
export function ContextHelp({children}:{children:React.ReactNode}){
 const key='ut-help-seen:'+location.pathname,session='ut-help-open:'+location.pathname;
 // Open on the first visit and keep that state for the rest of the browser session, so returning to the list does not shift its scroll position.
 const [open]=useState(()=>{try{const first=!localStorage.getItem(key);if(first)sessionStorage.setItem(session,'1');return first||sessionStorage.getItem(session)==='1';}catch{return false;}});
 useEffect(()=>{try{localStorage.setItem(key,'1');}catch{/* optional */}},[key]);
 const toggle=(e:React.SyntheticEvent<HTMLDetailsElement>)=>{try{sessionStorage.setItem(session,e.currentTarget.open?'1':'0');}catch{/* optional */}};
 return <details className="context-help" open={open||undefined} onToggle={toggle}><summary><CircleHelp size={16} aria-hidden="true"/>{t('Panduan singkat')}</summary><div>{children}</div></details>;
}
/** One segmented control for the list scope (mine/team/all), optionally followed by a kind filter. */
export function SegmentedNav({label,items,children}:{label:string;items:{href:string;label:string;active:boolean}[];children?:React.ReactNode}){
 return <div className="list-scope"><nav className="segmented" aria-label={t(label)}>{items.map(i=><Link key={i.href} href={i.href} aria-current={i.active?'page':undefined} className={i.active?'active':undefined}>{t(i.label)}</Link>)}</nav>{children}</div>;
}
