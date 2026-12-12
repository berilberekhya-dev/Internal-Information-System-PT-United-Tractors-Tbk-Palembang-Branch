import type {ReactNode} from 'react';
import {t} from '../lib/i18n';
import {Link} from '@inertiajs/react';
import {age,overdue} from '../lib/display';
type Field={label:string;value:ReactNode;priority?:'primary'|'secondary'};
type Column<T>={label:string;render:(record:T)=>ReactNode;size?:'compact'|'identity'|'text'};
// href (DEC-067, UXA-11): the whole row/card opens the record; the first cell/title carries the real link for keyboard and screen readers.
export default function ResponsiveRecords<T>({records,getKey,columns,title,fields,actions,label,href}:{records:T[];getKey:(r:T)=>string|number;columns:Column<T>[];title:(r:T)=>ReactNode;fields:(r:T)=>Field[];actions?:(r:T)=>ReactNode;label:string;href?:(r:T)=>string}){
 const renderFields=(items:Field[])=> <dl>{items.map((f,i)=><div key={i}><dt>{f.label}</dt><dd>{f.value??'—'}</dd></div>)}</dl>;
 return <div className="responsive-records" role="group" aria-label={label}><div className="record-table-wrap"><table><caption className="sr-only">{label}</caption><thead><tr>{columns.map((c,i)=><th key={i} scope="col" data-size={c.size}><div className="record-cell">{c.label}</div></th>)}{actions&&<th scope="col"><span className="sr-only">{t('Tindakan')}</span></th>}</tr></thead><tbody>{records.map(r=><tr key={getKey(r)} className={href?'row-link':undefined}>{columns.map((c,i)=><td key={i} data-size={c.size}><div className="record-cell">{href&&i===0?<Link href={href(r)} className="row-link-target">{c.render(r)}</Link>:c.render(r)}</div></td>)}{actions&&<td><div className="table-actions">{actions(r)}</div></td>}</tr>)}</tbody></table></div><div className="record-cards">{records.map(r=>{
  const items=fields(r),secondary=items.filter(f=>f.priority==='secondary');
  return <article className={'record-card'+(href?' row-link':'')} key={getKey(r)}><h3>{href?<Link href={href(r)} className="row-link-target">{title(r)}</Link>:title(r)}</h3>{renderFields(items.filter(f=>f.priority!=='secondary'))}{secondary.length>0&&<details className="record-more"><summary>{t('Informasi lainnya')}<span className="sr-only">: {title(r)}</span></summary>{renderFields(secondary)}</details>}{actions&&<div className="record-card-actions">{actions(r)}</div>}</article>;
 })}</div></div>;
}

/** Waiting time next to a status; open items past the DEC-067 cue are highlighted. */
export function Waiting({since,open=true,bare=false}:{since:string|null|undefined;open?:boolean;bare?:boolean}){if(!since)return null;const late=open&&overdue(since);return <span className={'wait'+(late?' overdue':'')}>{!bare&&t(open?'Menunggu':'Umur')+' '}{age(since)}{late&&<span className="sr-only"> · {t('lebih dari 3 hari')}</span>}</span>;}
