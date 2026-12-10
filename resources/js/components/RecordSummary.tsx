import {t} from '../lib/i18n';
import type {ReactNode} from 'react';
import {Waiting} from './ResponsiveRecords';
// DEC-067 detail summary: status, current step, who it waits on, age and the single primary action in one block.
// The action jumps to the panel that holds the decision and its evidence; on phones it is pinned above the bottom nav.
export default function RecordSummary({children,next,waitsOn,since,open=true,action}:{children:ReactNode;next:string;waitsOn?:string|null;since?:string|null;open?:boolean;action?:{label:string;target:string}|null}){
 const jump=()=>{const target=document.getElementById(action!.target);if(!target)return;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});target.querySelector<HTMLElement>('button:not([disabled]),select,textarea,input')?.focus({preventScroll:true});};
 return <section className="record-summary" aria-label={t('Ringkasan dan langkah berikutnya')}><div className="summary-facts">{children}{waitsOn&&<span>{t('Menunggu')}: <strong>{waitsOn}</strong></span>}{since&&<Waiting since={since} open={open}/>}</div><p><strong>{t('Langkah berikutnya')}</strong><span>{next}</span></p>{action&&<div className="summary-action"><button type="button" className="button primary" onClick={jump}>{t(action.label)}</button></div>}</section>;
}
