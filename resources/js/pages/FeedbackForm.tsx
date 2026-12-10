import {useState,useEffect} from 'react';
import {Head,useForm,router} from '@inertiajs/react';
import {FullPageForm,Field,Errors} from '../components/UI';
import FeedbackPhotos from '../components/FeedbackPhotos';
import {uuid} from '../lib/uuid';
import {useFeedbackSubmission} from '../lib/feedback';
import {t} from '../lib/i18n';
import type {FeedbackReport} from '../types';
export default function FeedbackForm({record:r,types,pages}:{record:FeedbackReport|null;types:Record<string,string>;pages:Record<string,string>}){
 const [key]=useState(()=>r?.submission_key??uuid());
 const form=useForm({type:r?.type??'bug',title:r?.title??'',description:r?.description??'',page:r?.page??'',expected_result:r?.expected_result??'',submission_key:key,revision:r?.revision??1,photos:[] as File[],remove_photos:[] as number[]});
 useEffect(()=>{form.setData('revision',r?.revision??1);},[r?.revision]);
 const request=useFeedbackSubmission(()=>form.cancel());
 const submit=()=>request.run(opts=>{form.transform(data=>({...data,...(r?{_method:'patch'}:{})}));form.post(r?'/feedback/'+r.id:'/feedback',{...opts,forceFormData:true});},()=>{window.dispatchEvent(new Event('portal:management-saved'));form.reset();});
 const text=(name:'title'|'description'|'expected_result',label:string,large=false,required=false)=><Field label={t(label)} name={name} error={form.errors[name]} required={required}>{large?<textarea rows={4} maxLength={5000} value={form.data[name]} onChange={e=>form.setData(name,e.target.value)}/>:<input maxLength={160} value={form.data[name]} onChange={e=>form.setData(name,e.target.value)}/>}</Field>;
 return <div className="feedback-page feedback-form"><Head title={t(r?'Edit feedback':'Kirim feedback')}/>
  <FullPageForm title={t(r?'Edit feedback':'Kirim feedback')} dirty={form.isDirty} busy={form.processing} onClose={()=>router.get(r?'/feedback/'+r.id:'/feedback')} footer={<button className="button primary" disabled={form.processing} onClick={submit}>{t(r?'Simpan perubahan':'Kirim feedback')}</button>}>
   <Errors errors={{...form.errors,transport:request.failure}}/>
   {(form.errors as Record<string,string>).action&&<button type="button" className="button" onClick={()=>router.reload({only:['record']})}>{t('Muat data terbaru')}</button>}
   <p className="feedback-form-note">{t('Feedback dan screenshot dapat dibaca semua peserta yang login. Hindari password dan data sensitif.')}</p>
   <div className="form-grid">
    <Field label={t('Jenis')} name="type" error={form.errors.type} required><select value={form.data.type} onChange={e=>form.setData('type',e.target.value as FeedbackReport['type'])}>{Object.entries(types).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></Field>
    {text('title','Judul',false,true)}
    <Field label={t('Halaman / modul')} name="page" error={form.errors.page} required><select value={form.data.page} onChange={e=>form.setData('page',e.target.value)}><option value="">{t('Pilih halaman / modul')}</option>{Object.entries(pages).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select></Field>
   </div>
   {text('description','Uraian',true,true)}
   {text('expected_result','Hasil yang diharapkan',true,form.data.type==='bug')}
   {r?.attachments.map(a=><label className="check-label" key={a.id}><input type="checkbox" checked={form.data.remove_photos.includes(a.id)} onChange={e=>form.setData('remove_photos',e.target.checked?[...form.data.remove_photos,a.id]:form.data.remove_photos.filter(n=>n!==a.id))}/>{t('Hapus lampiran lama')}: {a.original_name}</label>)}
   <FeedbackPhotos files={form.data.photos} onChange={files=>form.setData('photos',files)} existingCount={(r?.attachments.length??0)-form.data.remove_photos.length}/>
   {form.progress&&<progress max={100} value={form.progress.percentage} aria-label={t('Mengunggah file')}/>}
  </FullPageForm>
 </div>;
}
