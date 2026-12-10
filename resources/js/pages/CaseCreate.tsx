import {Head,Link,useForm} from '@inertiajs/react';
import {useState} from 'react';
import {Send} from 'lucide-react';
import {t} from '../lib/i18n';
import {PageHeading,Panel,Field,Errors,BackToList} from '../components/UI';
import {DraftStatus,PhotoUpload} from '../components/DraftControls';
import {useDraft,type DraftRecord} from '../lib/drafts';
import {uuid} from '../lib/uuid';
import type {Team} from '../types';

const deviceTypes=['PC','Notebook','Printer','PDT','UPS','Monitor','Smartphone'] as const;
const defaults={kind:'',team_id:'',title:'',description:'',location:'',device_type:'',device_type_other:'',photos:[] as File[]};
function draftFields(payload:Record<string,unknown>={},kind:string){
 return {...defaults,kind,
  team_id:String(payload.team_id??''),title:String(payload.title??''),
  description:String(payload.description??''),location:String(payload.location??''),
  device_type:kind==='it'?String(payload.device_type??''):'',
  device_type_other:kind==='it'?String(payload.device_type_other??''):''};
}

export default function CaseCreate({kind,teams,draft:initial,guest=false}:{kind:string;teams:Pick<Team,'id'|'name'>[];draft:DraftRecord|null;guest?:boolean}){
 const [submissionKey]=useState(()=>String(initial?.payload.submission_key??uuid()));
 const target=guest?'/public/services/'+kind:'/cases';
 const form=useForm(draftFields(initial?.payload,kind));
 const [error,setError]=useState(''),[submitting,setSubmitting]=useState(false);
 const draft=useDraft({type:kind,publicDraft:guest,data:{...form.data,...(guest?{submission_key:submissionKey}:{})},initial,restore:p=>form.setData(draftFields(p,kind))});
 const submit=async()=>{
  setError('');
  if(!form.data.title||!form.data.description||(kind==='finding'&&!draft.record?.photos.length)){
   setError(t('Lengkapi judul, deskripsi dan foto yang diwajibkan.'));return;
  }
  setSubmitting(true);
  try{
   const reference=await draft.prepare(target);
   form.transform(data=>({...data,...reference,...(guest?{submission_key:submissionKey}:{})}));
   form.post(target,{forceFormData:true,onSuccess:()=>draft.finish(),onFinish:()=>setSubmitting(false),onNetworkError:()=>setError(t('Koneksi terputus. Coba kirim lagi.'))});
  }catch(e){setError((e as Error).message);setSubmitting(false);}
 };
 return <>
  {guest?<Link className="text-link" href="/">← Layanan</Link>:<BackToList/>}<Head title={kind==='it'?t('Buat tiket IT'):t('Laporkan temuan')}/>
  <PageHeading eyebrow={t('Layanan bersama')} title={kind==='it'?t('Buat tiket IT'):t('Laporkan temuan')}
   description={kind==='it'?t('Jelaskan kendala perangkat Anda. Tim IT akan menindaklanjuti dan meminta Anda memeriksa hasilnya.'):t('Sertakan lokasi dan foto yang jelas. Laporan tetap terbuka hingga Anda menerima hasil penyelesaian.')}/>
  <div className="journey-form"><DraftStatus draft={draft} guest={guest}/><Errors errors={{...form.errors,...(error?{action:error}:{})}}/>
   <Panel title={t(kind==='it'?'Kendala yang membutuhkan bantuan':'Temuan yang perlu ditindaklanjuti')}><form className="panel-body stack" onSubmit={e=>{e.preventDefault();void submit();}}>
    <Field name="title" error={form.errors.title} label={t('Judul')} required>
     <input value={form.data.title} onChange={e=>form.setData('title',e.target.value)} maxLength={160}/>
    </Field>
    <Field name="description" error={form.errors.description} label={t('Deskripsi')} hint={t('Apa yang terjadi dan bantuan apa yang Anda butuhkan?')} required>
     <textarea value={form.data.description} onChange={e=>form.setData('description',e.target.value)} maxLength={5000}/>
    </Field>
    <Field name="location" error={form.errors.location} label={t('Lokasi')} required={guest&&kind==='finding'}>
     <input value={form.data.location} onChange={e=>form.setData('location',e.target.value)} maxLength={160}/>
    </Field>
    {kind==='finding'?
     <Field name="team_id" error={form.errors.team_id} label={t('Tim tujuan')}>
      <select value={form.data.team_id} onChange={e=>form.setData('team_id',e.target.value)}><option value="">{t('Pilih tim')}</option>{teams.map(team=><option value={team.id} key={team.id}>{team.name}</option>)}</select>
     </Field>:
     <>
      <Field name="device_type" error={form.errors.device_type} label={t('Jenis Perangkat')} required>
       <select value={form.data.device_type} onChange={e=>{const value=e.target.value;form.setData(data=>({...data,device_type:value,device_type_other:value==='other'?data.device_type_other:''}));}}>
        <option value="">{t('Pilih jenis perangkat')}</option>
        {deviceTypes.map(type=><option value={type} key={type}>{type}</option>)}
        <option value="other">{t('Lainnya (isi sendiri)')}</option>
       </select>
      </Field>
      {form.data.device_type==='other'&&<Field name="device_type_other" error={form.errors.device_type_other} label={t('Tulis jenis perangkat')} required>
       <input value={form.data.device_type_other} onChange={e=>form.setData('device_type_other',e.target.value)} maxLength={100}/>
      </Field>}
     </>}
    <PhotoUpload guest={guest} draft={draft} label={kind==='it'?t('Foto (opsional)'):t('Foto (wajib)')}/>
    <button className="button primary" disabled={submitting||draft.uploading||draft.status==='conflict'} type="submit" aria-busy={submitting}><Send size={18}/>{submitting?t('Mengirim…'):t(kind==='it'?'Kirim tiket IT':'Kirim laporan')}</button>
   </form></Panel>
  </div>
 </>;
}
