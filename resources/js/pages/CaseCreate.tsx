import {Head,Link,useForm} from '@inertiajs/react';
import {useState} from 'react';
import {Send} from 'lucide-react';
import {t} from '../lib/i18n';
import {PageHeading,Panel,Field,Errors,BackToList} from '../components/UI';
import {DraftStatus,PhotoUpload} from '../components/DraftControls';
import {useDraft,type DraftRecord} from '../lib/drafts';
import {uuid} from '../lib/uuid';
import AnswerReview from '../components/AnswerReview';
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
 const [error,setError]=useState(''),[submitting,setSubmitting]=useState(false),[local,setLocal]=useState<Record<string,string>>({}),[blurred,setBlurred]=useState<Record<string,string>>({});
 // The public door checks every answer on its own page before anything is sent; staff send straight from the form.
 const [reviewing,setReviewing]=useState(false);
 const draft=useDraft({type:kind,publicDraft:guest,data:{...form.data,...(guest?{submission_key:submissionKey}:{})},initial,restore:p=>form.setData(draftFields(p,kind))});
 // DEC-068: each field reports its own problem when left; the summary at the top lists all of them on submit.
 const check=()=>{const e:Record<string,string>={};if(!form.data.title.trim())e.title=t('Isi judul.');if(!form.data.description.trim())e.description=t('Isi deskripsi.');if(kind==='it'&&!form.data.device_type)e.device_type=t('Pilih jenis perangkat.');if(kind==='it'&&form.data.device_type==='other'&&!form.data.device_type_other.trim())e.device_type_other=t('Tulis jenis perangkat.');if(kind==='finding'&&!draft.record?.photos.length)e.photos=t('Tambahkan minimal 1 foto temuan.');return e;};
 const blur=(event:React.FocusEvent)=>{const name=(event.target as HTMLInputElement).name;if(!name||name==='photos')return;const message=check()[name];setBlurred(b=>{const n={...b};if(message)n[name]=message;else delete n[name];return n;});setLocal(l=>{if(!l[name]||message)return l;const n={...l};delete n[name];return n;});};
 const fieldError=(name:keyof typeof defaults)=>local[name]??blurred[name]??form.errors[name];
 const submit=async()=>{
  setError('');
  const problems=check();setLocal(problems);setBlurred({});if(Object.keys(problems).length){setReviewing(false);return;}
  if(guest&&!reviewing){setReviewing(true);return;}
  setSubmitting(true);
  try{
   const reference=await draft.prepare(target);
   form.transform(data=>({...data,...reference,...(guest?{submission_key:submissionKey}:{})}));
   form.post(target,{forceFormData:true,onSuccess:()=>draft.finish(),onError:()=>setReviewing(false),onFinish:()=>setSubmitting(false),onNetworkError:()=>setError(t('Koneksi terputus. Coba kirim lagi.'))});
  }catch(e){setError((e as Error).message);setSubmitting(false);}
 };
 const answers:[string,string][]=[[t('Judul'),form.data.title],[t('Deskripsi'),form.data.description],[t('Lokasi'),form.data.location],
  kind==='finding'?[t('Tim tujuan'),teams.find(team=>String(team.id)===form.data.team_id)?.name??'']:[t('Jenis Perangkat'),form.data.device_type==='other'?form.data.device_type_other:form.data.device_type],
  [t('Foto'),t(':n foto',{n:(draft.record?.photos.length??0)+form.data.photos.length})]];
 return <>
  {guest?<Link className="text-link" href="/">← Layanan</Link>:<BackToList/>}<Head title={kind==='it'?t('Buat tiket IT'):t('Laporkan temuan')}/>
  <PageHeading eyebrow={t('Layanan bersama')} title={kind==='it'?t('Buat tiket IT'):t('Laporkan temuan')}
   description={kind==='it'?t('Jelaskan kendala perangkat kamu. Tim IT akan menindaklanjuti dan meminta kamu memeriksa hasilnya.'):t('Sertakan lokasi dan foto yang jelas. Laporan tetap terbuka hingga kamu menerima hasil penyelesaian.')}/>
  <div className="journey-form"><DraftStatus draft={draft} guest={guest}/><Errors errors={{...form.errors,...local,...(error?{action:error}:{})}}/>
   {reviewing&&<AnswerReview items={answers} onBack={()=>setReviewing(false)} onSend={()=>void submit()} sending={submitting} send={t(kind==='it'?'Kirim tiket IT':'Kirim laporan')}/>}
   <div hidden={reviewing}><Panel title={t(kind==='it'?'Kendala yang membutuhkan bantuan':'Temuan yang perlu ditindaklanjuti')}><form className="panel-body stack" onBlur={blur} onSubmit={e=>{e.preventDefault();void submit();}}>
    <Field name="title" error={fieldError('title')} label={t('Judul')} required>
     <input value={form.data.title} onChange={e=>form.setData('title',e.target.value)} maxLength={160}/>
    </Field>
    <Field name="description" error={fieldError('description')} label={t('Deskripsi')} hint={t('Apa yang terjadi dan bantuan apa yang kamu butuhkan?')} required>
     <textarea value={form.data.description} onChange={e=>form.setData('description',e.target.value)} maxLength={5000}/>
    </Field>
    <Field name="location" error={fieldError('location')} label={t('Lokasi')} required={guest&&kind==='finding'}>
     <input value={form.data.location} onChange={e=>form.setData('location',e.target.value)} maxLength={160}/>
    </Field>
    {kind==='finding'?
     <Field name="team_id" error={fieldError('team_id')} label={t('Tim tujuan')}>
      <select value={form.data.team_id} onChange={e=>form.setData('team_id',e.target.value)}><option value="">{t('Pilih tim')}</option>{teams.map(team=><option value={team.id} key={team.id}>{team.name}</option>)}</select>
     </Field>:
     <>
      <Field name="device_type" error={fieldError('device_type')} label={t('Jenis Perangkat')} required>
       <select value={form.data.device_type} onChange={e=>{const value=e.target.value;form.setData(data=>({...data,device_type:value,device_type_other:value==='other'?data.device_type_other:''}));}}>
        <option value="">{t('Pilih jenis perangkat')}</option>
        {deviceTypes.map(type=><option value={type} key={type}>{type}</option>)}
        <option value="other">{t('Lainnya (isi sendiri)')}</option>
       </select>
      </Field>
      {form.data.device_type==='other'&&<Field name="device_type_other" error={fieldError('device_type_other')} label={t('Tulis jenis perangkat')} required>
       <input value={form.data.device_type_other} onChange={e=>form.setData('device_type_other',e.target.value)} maxLength={100}/>
      </Field>}
     </>}
    <div id="field-photos" tabIndex={-1}><PhotoUpload guest={guest} draft={draft} label={kind==='it'?t('Foto (opsional)'):t('Foto (wajib)')}/>{local.photos&&<p className="field-error">{local.photos}</p>}</div>
    <button className="button primary" disabled={submitting||draft.uploading||draft.status==='conflict'} type="submit" aria-busy={submitting}><Send size={18}/>{submitting?t('Mengirim…'):t(guest?'Periksa jawaban':kind==='it'?'Kirim tiket IT':'Kirim laporan')}</button>
   </form></Panel></div>
  </div>
 </>;
}
