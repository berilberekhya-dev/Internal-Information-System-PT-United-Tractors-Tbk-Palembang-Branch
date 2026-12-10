import type {ReactNode} from 'react';
import {t} from '../lib/i18n';
type Field={label:string;value:ReactNode;priority?:'primary'|'secondary'};
type Column<T>={label:string;render:(record:T)=>ReactNode;size?:'compact'|'identity'|'text'};
export default function ResponsiveRecords<T>({records,getKey,columns,title,fields,actions,label}:{records:T[];getKey:(r:T)=>string|number;columns:Column<T>[];title:(r:T)=>ReactNode;fields:(r:T)=>Field[];actions?:(r:T)=>ReactNode;label:string}){
 const renderFields=(items:Field[])=> <dl>{items.map((f,i)=><div key={i}><dt>{f.label}</dt><dd>{f.value??'—'}</dd></div>)}</dl>;
 return <div className="responsive-records" aria-label={label}><div className="record-table-wrap"><table><caption className="sr-only">{label}</caption><thead><tr>{columns.map((c,i)=><th key={i} scope="col" data-size={c.size}><div className="record-cell">{c.label}</div></th>)}{actions&&<th scope="col"><span className="sr-only">{t('Tindakan')}</span></th>}</tr></thead><tbody>{records.map(r=><tr key={getKey(r)}>{columns.map((c,i)=><td key={i} data-size={c.size}><div className="record-cell">{c.render(r)}</div></td>)}{actions&&<td><div className="table-actions">{actions(r)}</div></td>}</tr>)}</tbody></table></div><div className="record-cards">{records.map(r=>{
  const items=fields(r),secondary=items.filter(f=>f.priority==='secondary');
  return <article className="record-card" key={getKey(r)}><h3>{title(r)}</h3>{renderFields(items.filter(f=>f.priority!=='secondary'))}{secondary.length>0&&<details className="record-more"><summary>{t('Informasi lainnya')}<span className="sr-only">: {title(r)}</span></summary>{renderFields(secondary)}</details>}{actions&&<div className="record-card-actions">{actions(r)}</div>}</article>;
 })}</div></div>;
}
