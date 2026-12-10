import {Head,router,useForm} from '@inertiajs/react';
import {useRef,useState} from 'react';
import {Errors,FullPageForm,Modal} from '../components/UI';
import {LetterFields,emptyLetter,typeDescriptions} from '../components/LetterFields';
import {t} from '../lib/i18n';
import {formatDay} from '../lib/display';
import {uuid} from '../lib/uuid';
export default function LetterCreate(){
 const [key]=useState(uuid),[confirm,setConfirm]=useState(false),[requestError,setRequestError]=useState('');const timer=useRef<ReturnType<typeof setTimeout>|null>(null);const sending=useRef(false),fields=useRef<HTMLDivElement>(null);
 const f=useForm({...emptyLetter,submission_key:key});
 const validate=()=>{const controls=fields.current?.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea');for(const c of controls??[]){if(!c.reportValidity())return;}f.clearErrors();setRequestError('');setConfirm(true);};
 const submit=()=>{if(sending.current)return;sending.current=true;f.post('/letters',{onStart:()=>{timer.current=setTimeout(()=>{setRequestError(t('Waktu tunggu habis. Isian tetap tersedia. Coba lagi dengan pengajuan yang sama.'));f.cancel();},45000);},onNetworkError:()=>{setRequestError(t('Koneksi gagal. Isian tetap tersedia. Coba lagi dengan pengajuan yang sama.'));return false;},onHttpException:()=>{setRequestError(t('Server belum dapat memproses pengajuan. Isian tetap tersedia untuk dicoba lagi.'));return false;},onSuccess:()=>{window.dispatchEvent(new Event('portal:management-saved'));},onError:()=>setConfirm(false),onFinish:()=>{if(timer.current)clearTimeout(timer.current);sending.current=false;setConfirm(false);}});};
 return <><Head title={t('Tambah register surat keluar')}/><FullPageForm title={t('Tambah register surat keluar')} dirty={f.isDirty} busy={f.processing} onClose={()=>router.visit('/letters')} footer={<><button type="button" className="button" disabled={f.processing} onClick={()=>router.visit('/letters')}>{t('Batal')}</button><button type="button" className="button primary" disabled={f.processing} onClick={validate}>{t('Daftarkan surat')}</button></>}>
 <p>{t('Isi data surat. Nomor otomatis diterbitkan setelah Anda mengonfirmasi pengajuan.')}</p>
 <p><strong>{t('Format nomor')}</strong>: JENIS/NOMOR/1300-A/TAHUN</p>
 <Errors errors={{...f.errors,action:requestError}}/><div ref={fields}><LetterFields data={f.data} set={(k,v)=>f.setData(k,v)} errors={f.errors}/></div>
 <details><summary>{t('Panduan jenis surat')}</summary><dl className="detail-list">{Object.entries(typeDescriptions).map(([code,text])=><div key={code}><dt>{code}</dt><dd>{t(text)}</dd></div>)}</dl></details>
 </FullPageForm>
 <Modal open={confirm} guardChanges={false} title={t('Daftarkan surat ini?')} onClose={()=>{if(!f.processing)setConfirm(false);}} footer={<><button className="button" disabled={f.processing} onClick={()=>setConfirm(false)}>{t('Batal')}</button><button className="button primary" disabled={f.processing} onClick={submit}>{t(f.processing?'Menyimpan':'Daftarkan surat')}</button></>}>
 <p>{t('Nomor otomatis diterbitkan setelah konfirmasi. Jenis dan tahun nomor tidak dapat diubah setelah terbit.')}</p>
 <dl className="detail-list">{([['Nama pemohon',f.data.applicant_name],['Departemen',f.data.department],['Tujuan surat',f.data.recipient],['Tanggal surat',f.data.on?formatDay(f.data.on):'—'],['Perihal surat',f.data.subject],['Jenis surat',f.data.letter_type]]).map(([label,value])=><div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
 </Modal></>;
}
