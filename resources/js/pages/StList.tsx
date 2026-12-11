import {Head,Link,router,usePoll} from '@inertiajs/react';
import {useState} from 'react';
import {Button,EmptyState,Field,Flag,Icon,StatusChip,WorkItemList,WorkItemRow,type Status} from '../components/portal';
import {PaginationLinks} from '../components/UI';
import {wibDate} from '../lib/format';
import {days,label,role,scope,type Mode,type StRecord} from '../lib/st';
import {t} from '../lib/i18n';
import type {Pagination} from '../types';

type Props={mode:Mode;records:Pagination<StRecord>;filters:Record<string,string>;counts:Record<string,number>;guest?:boolean;errors?:Record<string,string>};
// Count buttons double as filters (spec 03): [count key, button text, query parameter that carries it].
const CASHIER_COUNTS:[string,string,'status'|'urgency'][]=[['pending','Menunggu persetujuan','status'],['ready','Siap diproses','status'],['awaiting_cashout','Menunggu kas keluar','status'],['overdue','Lewat target','urgency'],['completed_week','Selesai 7 hari terakhir','status'],['rejected','Ditolak','status']];
const APPROVER_COUNTS:[string,string,'status'|'urgency'][]=[['pending','Menunggu persetujuan','status'],['approved','Disetujui','status'],['rejected','Ditolak','status'],['overdue','Lewat target','urgency'],['near','Dekat keberangkatan','urgency']];
const open=(r:StRecord)=>!['completed','not_applicable'].includes(r.execution);
const ageDay=(r:StRecord)=>{const d=(v:Date)=>Date.UTC(v.getUTCFullYear(),v.getUTCMonth(),v.getUTCDate());return Math.max(1,Math.round((d(new Date())-d(new Date(r.submitted_at)))/86400000)+1);};
const statusOf=(r:StRecord):Status=>r.approval==='rejected'?'ditolak':r.execution==='completed'?'selesai':r.approval==='pending'?'menunggu':'diproses';
const pendingStep=(r:StRecord)=>r.steps.find(s=>s.status==='pending');
const stage=(r:StRecord)=>{const s=pendingStep(r);return r.approval==='rejected'?t('Ditolak, pengajuan berhenti'):r.execution==='completed'?t('Administrasi selesai'):r.execution==='awaiting_cashout'?t('ST diproses, menunggu kas keluar'):r.execution==='ready'?t('Siap diproses Cashier'):s?t('Menunggu persetujuan :role (:n dari :total)',{role:role(s.role),n:r.steps.indexOf(s)+1,total:r.steps.length}):label(r.approval);};
const unfinished=(r:StRecord)=>r.approval==='rejected'||r.execution==='completed'?'—':r.execution==='awaiting_cashout'?t('Kas keluar'):r.execution==='ready'?t('ST diproses, kas keluar'):t('Persetujuan, ST diproses, kas keluar');
const holder=(r:StRecord)=>{const s=pendingStep(r);return s?s.assigned_name:r.execution==='ready'||r.execution==='awaiting_cashout'?t('Cashier'):'—';};
const lateDays=(r:StRecord)=>open(r)&&days(r.departure)<0?-days(r.departure):0;
const goes=(r:StRecord)=>{const n=days(r.departure);return n<0?'':n===0?t('Hari ini'):'H-'+n;};

export default function StList({mode,records,filters,counts,guest=false,errors={}}:Props){
    const base=scope(guest,mode), mine=mode==='mine', cashier=mode==='cashier';
    const [inputs,setInputs]=useState(filters);
    usePoll(15000,{only:['records','counts']});
    const title=t(mine?'Riwayat pengajuan saya':cashier?'Antrean Cashier':'Persetujuan Surat Tugas');
    const href=(r:StRecord)=>r.nomor?'/pekerjaan/'+r.nomor:base+'/'+r.id;
    const filtered=Object.keys(filters).some(k=>!['page','sort'].includes(k));
    const countButtons=mine?[]:cashier?CASHIER_COUNTS:APPROVER_COUNTS;
    const pressed=([key,,param]:[string,string,string])=>key==='completed_week'?filters.status==='completed_week':param==='urgency'?filters.urgency===key:filters.status===key;
    const input=(k:string,name:string,type='text')=><Field label={t(name)}><input type={type} value={inputs[k]??''} onChange={e=>setInputs({...inputs,[k]:e.target.value})}/></Field>;
    const select=(key:string,name:string,options:Record<string,string>)=><Field label={t(name)}><select value={inputs[key]??''} onChange={e=>setInputs({...inputs,[key]:e.target.value})}><option value="">{t('Semua')}</option>{Object.entries(options).map(([v,n])=><option value={v} key={v}>{t(n)}</option>)}</select></Field>;
    const departs=(r:StRecord)=>{const late=lateDays(r);return <>{wibDate(r.departure)} {late?<Flag kind="overdue" label={t('Lewat target :n hari',{n:late})}/>:<span className="ut-muted">{goes(r)}</span>}</>;};
    return <div className="ut-page ut-st-list"><Head title={title}/>
        <header className="ut-page-head ut-st-head"><h1 className="ut-page-title" tabIndex={-1}>{title}</h1>{mine&&<Button variant="primary" href={guest?'/public/st/new':'/layanan/surat-tugas/baru'}>{t('Ajukan Surat Tugas')}</Button>}</header>
        {countButtons.length>0&&<nav aria-label={t('Saring pengajuan')}><ul className="ut-st-counts">{countButtons.map(c=>{const [key,text,param]=c;const on=pressed(c);return <li key={key}>
            <Link className="ut-st-count" data-kind={key==='overdue'?'overdue':undefined} aria-current={on?'true':undefined} href={on?base:base+'?'+(key==='completed_week'?'status=completed_week':param+'='+key)}>
                {key==='overdue'&&counts[key]>0&&<Icon name="alarm-clock"/>}<span>{t(text)}</span><span className="ut-st-count-n">{counts[key]??0}</span></Link></li>;})}</ul></nav>}
        <form className="ut-block ut-st-filters" onSubmit={e=>{e.preventDefault();router.get(base,Object.fromEntries(Object.entries(inputs).filter(([,v])=>v!==''&&v!==undefined)));}}>
            {Object.values(errors).length>0&&<p className="ut-field-error" role="alert"><Icon name="circle-alert"/>{Object.values(errors)[0]}</p>}
            <div className="ut-st-search">{input('q',mine?'Nomor pengajuan':'Nama, NRP, atau nomor','search')}<Button type="submit" variant="secondary">{t('Terapkan')}</Button>{(filtered||inputs.q)&&<Button variant="quiet" href={base}>{t('Hapus filter')}</Button>}</div>
            <details open={filtered||undefined}><summary><Icon name="chevron-down"/>{t('Filter dan urutan')}</summary><div className="ut-st-filter-grid">
                {!mine&&<>{input('department','Departemen')}{select('stage','Tahap',{SUPERVISOR:'SPV',SDH:'SDH',PDH:'PDH',BM:'BM',ADH:'ADH'})}
                    {select('urgency','Urgensi',{overdue:label('overdue'),near:label('near'),delayed:label('delayed'),target:label('target')})}
                    {select('age','Umur',{'1':'Hari ke-1','2':'Hari ke-2','3':'Hari ke-3','4':'Hari ke-4 atau lebih'})}</>}
                {input('from','Berangkat mulai','date')}{input('to','Berangkat sampai','date')}
                {select('sort','Urutkan',cashier?{target:'Lewat target dulu',departure:'Keberangkatan terdekat',oldest:'Pengajuan terlama',newest:'Pengajuan terbaru'}:{departure:'Keberangkatan terdekat',oldest:'Pengajuan terlama',newest:'Pengajuan terbaru'})}
            </div></details>
        </form>
        {records.data.length?<>
            <p className="ut-muted ut-st-total">{t(':n pengajuan',{n:records.total})}</p>
            <div className="ut-st-table-wrap"><table className="ut-st-table"><caption className="sr-only">{title}</caption>
                <thead><tr>{['Nomor','Pemohon','Tujuan','Berangkat','Tahap','Belum selesai','Umur',cashier?'Proses':'Buka'].map(h=><th scope="col" key={h}>{t(h)}</th>)}</tr></thead>
                <tbody>{records.data.map(r=><tr key={r.id}>
                    <td className="ut-st-ref">{r.nomor??r.reference}</td>
                    <td><strong>{r.name}</strong><span className="ut-st-sub">{r.nrp} · {r.classification}</span></td>
                    <td>{r.destination}</td>
                    <td className="ut-st-when">{departs(r)}</td>
                    <td><StatusChip status={statusOf(r)}/><span className="ut-st-sub">{stage(r)}</span></td>
                    <td>{unfinished(r)}</td>
                    <td className="ut-st-age">{t('Hari ke-:n',{n:ageDay(r)})}</td>
                    <td><Button variant="quiet" href={href(r)} aria-label={(cashier?t('Proses'):t('Buka'))+' '+(r.nomor??r.reference)}>{cashier?t('Proses'):t('Buka')}</Button></td></tr>)}</tbody></table></div>
            <div className="ut-st-stack"><WorkItemList label={title}>{records.data.map(r=><WorkItemRow key={r.id} nomor={r.nomor??r.reference} type="surat-tugas" title={mine?t('Surat Tugas ke :place',{place:r.destination}):r.name+' · '+r.destination}
                stage={stage(r)} status={statusOf(r)} holder={holder(r)} myTurn={false} overdue={lateDays(r)?t('Lewat target :n hari',{n:lateDays(r)}):undefined}
                clock={[t('Hari ke-:n',{n:ageDay(r)}),t('Berangkat :date',{date:wibDate(r.departure)})+(goes(r)?' ('+goes(r)+')':'')]} href={href(r)}/>)}</WorkItemList></div>
            <PaginationLinks page={records}/></>
          :<EmptyState icon="briefcase-business" title={t(filtered?'Tidak ada pengajuan yang sesuai':cashier?'Tidak ada pengajuan yang siap diproses.':'Belum ada pengajuan')}
              text={t(filtered?'Ubah atau hapus filter untuk melihat pengajuan lain.':mine?'Ajukan Surat Tugas baru dari tombol di atas.':'Pengajuan baru muncul di sini begitu masuk ke cabang kamu.')}
              action={filtered?{label:t('Hapus filter'),href:base}:undefined}/>}
    </div>;
}
