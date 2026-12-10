import {useForm} from '@inertiajs/react';
import {useEffect,useRef,useState} from 'react';
import {Send} from 'lucide-react';
import {t} from '../lib/i18n';
import {useDraft,type DraftRecord} from '../lib/drafts';
import {Panel,Field,Errors} from './UI';
import {DraftStatus,PhotoUpload} from './DraftControls';

export default function CaseResolution({recordId,kind,initial}:{recordId:number;kind:'finding'|'it';initial:DraftRecord|null}){
 const form=useForm({resolution:String(initial?.payload.resolution??''),photos:[] as File[]});
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const sending=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const draft=useDraft({type:'resolution',parentId:recordId,data:form.data,initial,restore:p=>form.setData({resolution:String(p.resolution??''),photos:[]})});
 useEffect(()=>()=>{clearTimeout(timer.current);},[]);
 const submit=async()=>{
  if(sending.current)return;
  setError('');form.clearErrors();
  const text=form.data.resolution.trim();
  if(text.length<5||text.length>5000){form.setError('resolution',t('Tuliskan pekerjaan yang diselesaikan sepanjang 5–5.000 karakter.'));return;}
  if(kind!=='it'&&!draft.record?.photos.length&&!draft.pendingPhotos.length){setError(t('Bukti hasil pekerjaan wajib dilampirkan.'));return;}
  sending.current=true;setBusy(true);
  const stop=()=>{clearTimeout(timer.current);sending.current=false;setBusy(false);};
  try{
   const target='/cases/'+recordId+'/resolve',reference=await draft.prepare(target);
   form.transform(data=>({...data,...reference}));
   form.post(target,{
    forceFormData:true,
    onCancelToken:token=>{timer.current=setTimeout(()=>{setError(t('Pengiriman belum dapat dikonfirmasi. Periksa koneksi lalu coba lagi.'));token.cancel();stop();},30000);},
    onSuccess:()=>draft.finish(),onCancel:stop,onFinish:stop,
   });
  }catch(e){setError((e as Error).message);stop();}
 };
 return <Panel title={t('Kirim hasil pekerjaan')}><form className="panel-body stack" onSubmit={e=>{e.preventDefault();void submit();}}>
  <p>{t('Pelapor akan memeriksa hasil sebelum laporan ditutup.')}</p>
  <DraftStatus draft={draft}/><Errors errors={{...form.errors,...(error?{action:error}:{})}}/>
  <Field name="resolution" required error={form.errors.resolution} label={t('Pekerjaan yang diselesaikan')} hint={t('Minimal 5 karakter.')}><textarea value={form.data.resolution} onChange={e=>form.setData('resolution',e.target.value)} maxLength={5000}/></Field>
  <PhotoUpload draft={draft} label={t(kind==='it'?'Foto hasil pekerjaan (opsional)':'Foto hasil pekerjaan (wajib)')}/>
  <button className="button primary" type="submit" disabled={busy||draft.uploading||draft.status==='conflict'} aria-busy={busy}><Send size={18}/>{busy?t('Mengirim…'):t('Kirim untuk verifikasi')}</button>
 </form></Panel>;
}
