import {t} from '../lib/i18n';
import {useEffect,type ReactNode} from 'react';
import {Link,usePage} from '@inertiajs/react';
import {CircleCheck} from 'lucide-react';
import type {SharedProps} from '../types';
import {Waiting} from './ResponsiveRecords';
// DEC-067 detail summary: status, current step, who it waits on, age and the single primary action in one block.
// The action jumps to the panel that holds the decision and its evidence; on phones it is pinned above the bottom nav.
export default function RecordSummary({children,next,waitsOn,since,open=true,action,track}:{children:ReactNode;next:string;waitsOn?:string|null;since?:string|null;open?:boolean;action?:{label:string;target?:string;onClick?:()=>void}|null;track?:{href:string;label:string}}){
 // DEC-068: right after a submit, say what happens next, who decides and where to follow it.
 const submitted=usePage<SharedProps>().props.flash?.submitted&&track;
 const jump=()=>{if(action!.onClick)return action!.onClick();const target=document.getElementById(action!.target??'');if(!target)return;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});target.querySelector<HTMLElement>('button:not([disabled]),select,textarea,input')?.focus({preventScroll:true});};
 // DEC-068: links ending in #next (notifications, dashboard) land on the panel that holds the decision.
 useEffect(()=>{if(location.hash==='#next'&&action?.target)requestAnimationFrame(jump);},[]);
 return <section className="record-summary" aria-label={t('Ringkasan dan langkah berikutnya')}>{submitted&&<div className="summary-submitted" role="status"><CircleCheck size={20} aria-hidden="true"/><div><strong>{t('Terkirim')}</strong><span>{waitsOn?t('Berikutnya menunggu :name. Kamu mendapat notifikasi saat ada perubahan.',{name:waitsOn}):t('Kamu mendapat notifikasi saat ada perubahan.')}</span><Link href={track.href}>{t(track.label)}</Link></div></div>}<div className="summary-facts">{children}{waitsOn&&<span>{t('Menunggu')}: <strong>{waitsOn}</strong></span>}{since&&<Waiting since={since} open={open}/>}</div><p><strong>{t('Langkah berikutnya')}</strong><span>{next}</span></p>{action&&<div className="summary-action"><button type="button" className="button primary" onClick={jump}>{t(action.label)}</button></div>}</section>;
}
