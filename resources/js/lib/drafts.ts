import {useEffect,useRef,useState} from 'react';
import {router} from '@inertiajs/react';
import {t} from './i18n';
import {uuid} from './uuid';
import {registerLeaveGuard} from './navigation-guard';
import type {Attachment} from '../types';
export type DraftRecord={id:number;type:string;parent_id:number|null;payload:Record<string,unknown>;revision:number;photos:Attachment[];updated_at:string;expires_at:string;resume_url:string;invalidated?:boolean};
type DraftOptions={type:string;parentId?:number;data:Record<string,unknown>;initial?:DraftRecord|null;enabled?:boolean;publicDraft?:boolean;restore:(payload:Record<string,unknown>)=>void};
type PendingPhoto={key:string;file:File;progress:number;error:boolean};
export function csrf(){return decodeURIComponent(document.cookie.split('; ').find(r=>r.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=')??'');}
export async function draftRequest(url:string,method:string,data?:unknown){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{
  const r=await fetch(url,{method,signal:controller.signal,credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json','X-XSRF-TOKEN':csrf()},body:data===undefined?undefined:JSON.stringify(data)});
  if(!r.ok){const response=await r.json().catch(()=>({}));throw Object.assign(new Error(r.status===403?t('Akses atau status berubah. Muat ulang halaman sebelum melanjutkan.'):r.status===410?t('Draft kedaluwarsa atau sudah dikirim. Mulai formulir baru.'):response.message??t('Belum tersimpan. Coba lagi.')),{status:r.status});}
  return await r.json();
 }catch(e){if((e as {status?:number}).status)throw e;throw Error(t('Koneksi terputus. Perubahan belum tersimpan.'));}finally{clearTimeout(timer);}
}
function clean(data:Record<string,unknown>){const {consent,photos,draft_id,draft_revision,...rest}=data;void consent;void photos;void draft_id;void draft_revision;return rest;}
export function useDraft({type,parentId,data,initial,enabled=true,publicDraft=false,restore}:DraftOptions){
 const photoLimit=publicDraft&&type==='feedback'?5:8;
 const draftUrl=publicDraft?'/public/drafts':'/drafts';
 const [record,setRecord]=useState<DraftRecord|null>(initial??null),[status,setStatus]=useState<'idle'|'saving'|'saved'|'error'|'conflict'>(initial?'saved':'idle'),[message,setMessage]=useState(''),[pendingPhotos,setPendingPhotos]=useState<PendingPhoto[]>([]),[uploading,setUploading]=useState(false),[tick,setTick]=useState(0);
 const latest=useRef(data),current=useRef(record),restoreRef=useRef(restore),pending=useRef<PendingPhoto[]>([]),chain=useRef(Promise.resolve()),saving=useRef(false),mounted=useRef(true),preparedTarget=useRef<string|null>(null),completed=useRef(false),enabledRef=useRef(enabled);
 latest.current=data;restoreRef.current=restore;enabledRef.current=enabled;
 const serialized=JSON.stringify(clean(data)),saved=useRef(serialized);
 const update=(d:DraftRecord)=>{current.current=d;if(mounted.current)setRecord(d);};
 const mark=(entries:PendingPhoto[])=>{pending.current=entries;if(mounted.current)setPendingPhotos([...entries]);};
 const error=(e:unknown)=>{if(mounted.current){setStatus((e as {status?:number}).status===409?'conflict':'error');setMessage((e as Error).message??t('Belum tersimpan. Coba lagi.'));}};
 const enqueue=<T,>(job:()=>Promise<T>):Promise<T>=>{const result=chain.current.then(job,job);chain.current=result.then(()=>{},()=>{});return result;};
 const saveNow=async()=>{if(!enabledRef.current||completed.current)return current.current;const payload=clean(latest.current),snapshot=JSON.stringify(payload);if(current.current&&snapshot===saved.current)return current.current;
  saving.current=true;if(mounted.current){setStatus('saving');setMessage('');}
  try{const d:DraftRecord=await draftRequest(current.current?draftUrl+'/'+current.current.id:draftUrl,current.current?'PATCH':'POST',current.current?{revision:current.current.revision,payload}:{type,parent_id:parentId??null,payload});update(d);saved.current=snapshot;if(d.invalidated&&(type==='vehicle'||type==='vehicle_refresh')){completed.current=true;router.visit(d.resume_url+'&inspection_reset=1',{preserveState:false});}if(mounted.current){setStatus('saved');setTick(v=>v+1);}return d;}catch(e){error(e);throw e;}finally{saving.current=false;}
 };
 const flush=()=>enqueue(saveNow);
 useEffect(()=>{if(!enabled||completed.current||pending.current.length||status==='conflict'||serialized===saved.current)return;const timer=setTimeout(()=>{void flush().catch(()=>{});},1000);return()=>clearTimeout(timer);},[serialized,tick,enabled]);
 const hasUnsafeChanges=enabled&&!completed.current&&(serialized!==saved.current||pendingPhotos.length>0||uploading||status==='conflict');
 const unsafe=useRef(hasUnsafeChanges);unsafe.current=hasUnsafeChanges;
 useEffect(()=>{mounted.current=true;const off=registerLeaveGuard(visit=>{const target=preparedTarget.current;preparedTarget.current=null;if(target&&visit?.method==='post'&&visit.href===target&&JSON.stringify(clean(latest.current))===saved.current&&!pending.current.length)return true;return !unsafe.current;});const before=(e:BeforeUnloadEvent)=>{if(unsafe.current){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',before);return()=>{mounted.current=false;off();window.removeEventListener('beforeunload',before);};},[]);
 const uploadOne=(photo:PendingPhoto,retry=false)=>enqueue(async()=>{
  if(!retry)await saveNow();
  let d=current.current;
  if(!d){const fresh=await draftRequest(draftUrl,'POST',{type,parent_id:parentId??null,payload:clean(latest.current)}) as DraftRecord;update(fresh);saved.current=JSON.stringify(clean(latest.current));d=fresh;}
  setUploading(true);setStatus('saving');
  try{const savedPhoto=await new Promise<DraftRecord>((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('POST',draftUrl+'/'+d!.id+'/photos');xhr.withCredentials=true;xhr.timeout=60000;xhr.setRequestHeader('Accept','application/json');xhr.setRequestHeader('X-XSRF-TOKEN',csrf());xhr.upload.onprogress=e=>{if(e.lengthComputable){photo.progress=Math.round(e.loaded/e.total*100);mark([...pending.current]);}};xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300)resolve(JSON.parse(xhr.responseText));else{const e=Object.assign(new Error(t('Foto belum tersimpan. Coba lagi.')),{status:xhr.status});reject(e);}};xhr.onerror=xhr.ontimeout=()=>reject(Error(t('Koneksi terputus. Foto belum terkonfirmasi tersimpan.')));const body=new FormData();body.append('revision',String(d!.revision));body.append('client_key',photo.key);body.append('photo',photo.file);xhr.send(body);});update(savedPhoto);mark(pending.current.filter(p=>p.key!==photo.key));setStatus('saved');setTick(v=>v+1);
  }catch(e){photo.error=true;mark([...pending.current]);error(e);}finally{setUploading(false);}
 });
 const addPhotos=(files:File[])=>{if(files.length+(current.current?.photos.length??0)+pending.current.length>photoLimit){setMessage(t(photoLimit===5?'Maksimal 5 foto · 10 MB/foto':'Maksimal 8 foto · 10 MB/foto'));setStatus('error');return;}
  for(const file of files){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){setMessage(t('Gunakan JPG, PNG atau WebP hingga 10 MB per foto.'));setStatus('error');continue;}const photo={key:uuid(),file,progress:0,error:false};mark([...pending.current,photo]);void uploadOne(photo).catch(error);}
 };
 const removePhoto=(id:number)=>enqueue(async()=>{try{const d=current.current;if(!d)return;setStatus('saving');update(await draftRequest(draftUrl+'/'+d.id+'/photos/'+id,'DELETE',{revision:d.revision}));setStatus('saved');}catch(e){error(e);}});
 const reload=()=>enqueue(async()=>{try{if(!current.current)return;const d:DraftRecord=await draftRequest(draftUrl+'/'+current.current.id,'GET');update(d);if(type==='vehicle'||type==='vehicle_refresh'){completed.current=true;router.visit(d.resume_url+(d.invalidated?'&inspection_reset=1':''),{preserveState:false});return;}restoreRef.current(d.payload);saved.current=JSON.stringify(clean({...latest.current,...d.payload}));mark([]);setStatus('saved');setMessage(d.invalidated?t('Tanggal atau kondisi kendaraan berubah. Lakukan pemeriksaan dan foto baru.'):t('Versi terbaru dimuat. Periksa kembali isian Anda.'));setTick(v=>v+1);}catch(e){error(e);}});
 const copy=()=>enqueue(async()=>{try{const d=current.current;if(!d)return;setStatus('saving');const result=await draftRequest(draftUrl,'POST',{type,parent_id:parentId??null,payload:clean(latest.current),copy_from:d.id});update(result);if(type==='vehicle'||type==='vehicle_refresh'){completed.current=true;router.visit(result.resume_url,{preserveState:false});return;}restoreRef.current(result.payload);saved.current=JSON.stringify(clean(latest.current));setStatus('saved');setMessage(t('Salinan draft tersimpan.'));setTick(v=>v+1);}catch(e){error(e);}});
 const prepare=async(target:string)=>{await chain.current;if(pending.current.length)throw Error(t('Simpan atau coba ulang semua foto sebelum mengirim.'));const d=await flush();if(!d)throw Error(t('Belum tersimpan. Coba lagi.'));preparedTarget.current=new URL(target,location.origin).href;return {draft_id:d.id,draft_revision:d.revision};};
 const finish=()=>{completed.current=true;};
 return {record,status,message,pendingPhotos,uploading,hasUnsafeChanges,flush,addPhotos,removePhoto,reload,copy,prepare,finish,retryPhoto:(key:string)=>{const p=pending.current.find(p=>p.key===key);if(p){p.error=false;void uploadOne(p,true).catch(error);}},discardPending:(key:string)=>{mark(pending.current.filter(p=>p.key!==key));void reload();}};
}
export type DraftHandle=ReturnType<typeof useDraft>;
