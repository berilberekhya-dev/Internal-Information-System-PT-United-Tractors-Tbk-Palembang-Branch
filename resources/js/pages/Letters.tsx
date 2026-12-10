import ActiveFilters from '../components/ActiveFilters';
import {Head,Link,router,useForm} from '@inertiajs/react';
import {useState} from 'react';
import {Plus} from 'lucide-react';
import {PageHeading,Panel,Field,Errors,Empty,PaginationLinks,Modal,Badge} from '../components/UI';
import ResponsiveRecords from '../components/ResponsiveRecords';
import {LetterFields,letterValues,letterTypes,letterDepartments,type LetterRecord} from '../components/LetterFields';
import {t} from '../lib/i18n';
import {date,formatDay} from '../lib/display';
import type {Pagination} from '../types';
export type {LetterRecord} from '../components/LetterFields';
async function latestLetter(id:number):Promise<LetterRecord>{const response=await fetch('/letters/'+id,{headers:{Accept:'application/json'}});if(!response.ok)throw Error('Unavailable');return (await response.json()).record;}
export function LetterEditor({record,onClose}:{record:LetterRecord;onClose:()=>void}){
 const [remote,setRemote]=useState<LetterRecord|null>(null);const latest=remote&&remote.revision>record.revision?remote:record;
 const f=useForm({...letterValues(record),revision:record.revision,reason:''});
 const load=async()=>{try{const fresh=await latestLetter(record.id);setRemote(fresh);const values={...letterValues(fresh),revision:fresh.revision,reason:''};f.setData(values);f.setDefaults(values);f.clearErrors();}catch{f.setError('reason',t('Koneksi gagal. Isian tetap tersedia.'));}};
 const refresh=async()=>{try{setRemote(await latestLetter(record.id));}catch{/* Keep the editable snapshot and errors available. */}};
 const save=()=>{if(f.processing)return;f.transform(({letter_type,...data})=>data);f.patch('/letters/'+record.id,{preserveScroll:true,onSuccess:onClose,onError:refresh});};
 return <Modal open dirty={f.isDirty} onClose={()=>{if(!f.processing)onClose();}} title={t('Koreksi surat')} footer={<><button className="button" disabled={f.processing} onClick={onClose}>{t('Batal')}</button><button className="button primary" disabled={f.processing||!!latest.voided_at} onClick={save}>{t(f.processing?'Menyimpan':'Simpan')}</button></>}>
 <Errors errors={f.errors}/><p><strong>{record.number}</strong></p><p>{t('Jenis dan tahun nomor tetap. Untuk menggantinya, batalkan lalu buat register baru.')}</p>
 {(latest.revision!==f.data.revision||!!(f.errors as Record<string,string>).action)&&<div className="notice" role="alert"><p>{t('Surat berubah di perangkat lain. Isian Anda tetap tersedia.')}</p><button className="button" onClick={load}>{t('Muat versi terbaru')}</button></div>}
 {latest.voided_at&&<p role="alert">{t('Surat sudah dibatalkan.')}</p>}
 <LetterFields data={f.data} set={(k,v)=>f.setData(k,v)} errors={f.errors} editing legacy={!record.automatic_number}/>
 <Field label={t('Alasan koreksi')} name="reason" required error={f.errors.reason}><textarea minLength={3} maxLength={2000} value={f.data.reason} onChange={e=>f.setData('reason',e.target.value)}/></Field>
 </Modal>;
}
export function LetterVoid({record,onClose}:{record:LetterRecord;onClose:()=>void}){
 const [remote,setRemote]=useState<LetterRecord|null>(null);const f=useForm({revision:record.revision,reason:''});
 const reload=async()=>{try{const fresh=await latestLetter(record.id);setRemote(fresh);f.setData('revision',fresh.revision);f.clearErrors();}catch{f.setError('reason',t('Koneksi gagal. Isian tetap tersedia.'));}};
 return <Modal open dirty={f.isDirty} title={t('Batalkan surat')} onClose={()=>{if(!f.processing)onClose();}} footer={<><button className="button" disabled={f.processing} onClick={onClose}>{t('Batal')}</button><button className="button danger" disabled={f.processing||!!(remote??record).voided_at} onClick={()=>f.post('/letters/'+record.id+'/void',{preserveScroll:true,onSuccess:onClose})}>{t('Konfirmasi pembatalan')}</button></>}>
 <Errors errors={f.errors}/>{(f.errors as Record<string,string>).action&&<button className="button" onClick={reload}>{t('Muat versi terbaru')}</button>}{(remote??record).voided_at&&<p role="alert">{t('Surat sudah dibatalkan.')}</p>}<p><strong>{record.number}</strong></p><p>{t('Nomor dan histori tetap tersimpan setelah pembatalan. Nomor tidak dipakai ulang.')}</p>
 <Field label={t('Alasan pembatalan')} name="reason" required error={f.errors.reason}><textarea value={f.data.reason} minLength={3} maxLength={2000} onChange={e=>f.setData('reason',e.target.value)}/></Field></Modal>;
}
type Filters={q?:string;year?:string;type?:string;department?:string;status?:string;from?:string;until?:string};
export default function Letters({records,filters,canManage,canReadAll,registered}:{records:Pagination<LetterRecord>;filters:Filters;canManage:boolean;canReadAll:boolean;registered?:{id:number;number:string}|null}){
 const [editing,setEditing]=useState<LetterRecord|null>(null),[voiding,setVoiding]=useState<LetterRecord|null>(null),[copied,setCopied]=useState(false);
 const search=useForm({q:filters.q??'',year:filters.year??'',type:filters.type??'',department:filters.department??'',status:filters.status??''});
 const currentEdit=records.data.find(r=>r.id===editing?.id)??editing,currentVoid=records.data.find(r=>r.id===voiding?.id)??voiding;
 const status=(r:LetterRecord)=><><Badge value={r.voided_at?'cancelled':'approved'}>{t(r.voided_at?'Dibatalkan':'Tercatat')}</Badge>{!r.automatic_number&&<small className="muted">{t('Register lama')}</small>}</>;
 const unknown=(v:string|null|undefined)=>v||t('Belum tercatat');
 return <><Head title={t('Register nomor surat keluar')}/><PageHeading title={t('Register nomor surat keluar')} description={t(canReadAll?'Seluruh pengajuan surat keluar cabang.':'Pengajuan surat keluar dari akun Anda.')} action={<Link className="button primary" href="/letters/create"><Plus size={18}/>{t('Tambah register')}</Link>}/>
 {registered&&<Panel><div className="panel-body stack" role="status"><strong>{registered.number}</strong><div className="filter-actions"><button className="button" onClick={async()=>{try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(registered.number);}else{const input=document.createElement('textarea');input.value=registered.number;document.body.append(input);input.select();if(!document.execCommand('copy'))throw Error();input.remove();}setCopied(true);}catch{setCopied(false);}}}>{t(copied?'Nomor disalin':'Salin nomor')}</button><Link className="button" href={'/letters/'+registered.id}>{t('Lihat detail')}</Link></div></div></Panel>}
 <Panel><form className="panel-body form-grid" onSubmit={e=>{e.preventDefault();search.get('/letters',{preserveState:true});}}>
 <Field label={t('Cari nomor, pemohon, perihal atau tujuan')}><input value={search.data.q} maxLength={200} onChange={e=>search.setData('q',e.target.value)}/></Field>
 <Field label={t('Tahun surat')}><input type="number" min={1} max={9999} value={search.data.year} onChange={e=>search.setData('year',e.target.value)}/></Field>
 <Field label={t('Jenis surat')}><select value={search.data.type} onChange={e=>search.setData('type',e.target.value)}><option value="">{t('Semua')}</option>{letterTypes.map(v=><option key={v}>{v}</option>)}</select></Field>
 <Field label={t('Departemen')}><select value={search.data.department} onChange={e=>search.setData('department',e.target.value)}><option value="">{t('Semua')}</option>{letterDepartments.map(v=><option key={v}>{v}</option>)}</select></Field>
 <Field label={t('Status')}><select value={search.data.status} onChange={e=>search.setData('status',e.target.value)}><option value="">{t('Semua')}</option><option value="active">{t('Tercatat')}</option><option value="voided">{t('Dibatalkan')}</option><option value="legacy">{t('Register lama')}</option></select></Field>
 <div className="filter-actions"><button className="button" disabled={search.processing}>{t('Terapkan filter')}</button><Link className="button" href="/letters">{t('Reset filter')}</Link></div><Errors errors={search.errors}/></form></Panel>
 <ActiveFilters items={Object.entries(filters).filter(([,v])=>!!v).map(([key,value])=>({key,label:t(({q:'Pencarian',year:'Tahun surat',type:'Jenis surat',department:'Departemen',status:'Status',from:'Dari tanggal',until:'Sampai tanggal'} as Record<string,string>)[key]??key),value:String(value)}))} onRemove={key=>router.get('/letters',{...filters,[key]:''})}/>
 <p className="result-count">{t(':count hasil ditemukan',{count:records.total})}</p>
 <Panel className="letter-register">{records.data.length?<ResponsiveRecords records={records.data} getKey={r=>r.id} label={t('Register nomor surat keluar')} title={r=>r.number}
 columns={[{label:t('Waktu pengajuan'),size:'compact',render:r=>date(r.created_at)},{label:t('Nama pemohon'),size:'identity',render:r=>unknown(r.applicant_name)},{label:t('Departemen'),size:'compact',render:r=>unknown(r.department)},{label:t('Tujuan surat'),size:'text',render:r=>r.recipient},{label:t('Tanggal surat'),size:'compact',render:r=>formatDay(r.on)},{label:t('Perihal surat'),size:'text',render:r=>r.subject},{label:t('Jenis surat'),size:'compact',render:r=>unknown(r.letter_type)},{label:t('Nomor surat'),size:'identity',render:r=><strong>{r.number}</strong>},{label:t('Status'),size:'compact',render:status}]}
 fields={r=>[{label:t('Nama pemohon'),value:unknown(r.applicant_name)},{label:t('Perihal surat'),value:r.subject},{label:t('Tanggal surat'),value:formatDay(r.on)},{label:t('Status'),value:status(r)},{label:t('Waktu pengajuan'),value:date(r.created_at),priority:'secondary'},{label:t('Departemen'),value:unknown(r.department),priority:'secondary'},{label:t('Tujuan surat'),value:r.recipient,priority:'secondary'},{label:t('Jenis surat'),value:unknown(r.letter_type),priority:'secondary'}]}
 actions={r=><><Link className="button" href={'/letters/'+r.id}>{t('Lihat detail')}</Link>{canManage&&!r.voided_at&&<><button className="button" onClick={()=>setEditing(r)}>{t('Edit')}</button><button className="button danger" onClick={()=>setVoiding(r)}>{t('Batalkan')}</button></>}</>}/>:<Empty title={t('Belum ada surat tercatat')}/>}<PaginationLinks page={records}/></Panel>
 {currentEdit&&<LetterEditor record={currentEdit} onClose={()=>setEditing(null)}/>}
 {currentVoid&&<LetterVoid record={currentVoid} onClose={()=>setVoiding(null)}/>}
 </>;
}
