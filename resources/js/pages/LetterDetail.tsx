import RecordSummary from '../components/RecordSummary';
import {Head} from '@inertiajs/react';
import {useState} from 'react';
import {BackToList,PageHeading,Panel} from '../components/UI';
import {LetterEditor,LetterVoid,type LetterRecord} from './Letters';
import {t} from '../lib/i18n';
import {date,formatDay} from '../lib/display';
const labels={applicant_name:'Nama pemohon',department:'Departemen',on:'Tanggal surat',subject:'Perihal surat',recipient:'Tujuan surat',letter_type:'Jenis surat',number:'Nomor surat'};
export default function LetterDetail({record:r,canManage}:{record:LetterRecord;canManage:boolean}){
 const [edit,setEdit]=useState(false),[voiding,setVoiding]=useState(false);
 return <><Head title={r.number}/><BackToList/><PageHeading title={r.number} description={t('Register nomor surat keluar')} action={canManage&&!r.voided_at&&<div className="filter-actions"><button className="button" onClick={()=>setEdit(true)}>{t('Koreksi surat')}</button><button className="button danger" onClick={()=>setVoiding(true)}>{t('Batalkan surat')}</button></div>}/>
 <RecordSummary next={t(canManage&&!r.voided_at?'Catat koreksi atau pembatalan dengan alasan.':'Baca register dan riwayat perubahan surat.')}><strong>{r.number}</strong><span>{t(r.voided_at?'Dibatalkan':'Tercatat')}</span>{!r.automatic_number&&<span>{t('Register lama')}</span>}</RecordSummary>
 <Panel><dl className="detail-list">{Object.entries(labels).map(([key,label])=><div key={key}><dt>{t(label)}</dt><dd>{key==='on'?formatDay(r.on):String(r[key as keyof LetterRecord]||t('Belum tercatat'))}</dd></div>)}<div><dt>{t('Waktu pengajuan')}</dt><dd>{date(r.created_at)}</dd></div>{r.void_reason&&<div><dt>{t('Alasan pembatalan')}</dt><dd>{r.void_reason}</dd></div>}</dl></Panel>
 <Panel title={t('Riwayat perubahan')}><div className="panel-body history-list">{r.events?.map(e=><article key={e.id}><strong>{t({created:'Dicatat',corrected:'Dikoreksi',voided:'Dibatalkan'}[e.action]??e.action)}</strong><p>{e.actor?.name??t('Belum tercatat')} · {date(e.created_at)}</p>{e.reason&&<p>{e.reason}</p>}<details><summary>{t('Rincian perubahan')}</summary><LetterChange snapshot={e.snapshot}/></details></article>)}</div></Panel>
 {edit&&<LetterEditor record={r} onClose={()=>setEdit(false)}/>} {voiding&&<LetterVoid record={r} onClose={()=>setVoiding(false)}/>}</>;
}
function LetterChange({snapshot}:{snapshot:unknown}){
 const data=snapshot as Partial<LetterRecord>&{before?:Partial<LetterRecord>|null;after?:Partial<LetterRecord>};const after=data.after??data,before=data.before;
 return <dl className="detail-list">{Object.entries(labels).filter(([key])=>!before||before[key as keyof LetterRecord]!==after[key as keyof LetterRecord]).map(([key,label])=><div key={key}><dt>{t(label)}</dt><dd>{before&&<><span className="muted">{key==='on'?formatDay(String(before.on)):String(before[key as keyof LetterRecord]??t('Belum tercatat'))}</span> → </>}{key==='on'?formatDay(String(after.on)):String(after[key as keyof LetterRecord]??t('Belum tercatat'))}</dd></div>)}</dl>;
}
