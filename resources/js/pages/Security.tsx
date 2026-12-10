import {t} from '../lib/i18n';
import {Head,Link} from '@inertiajs/react';
import {useState,useEffect,useCallback,useRef} from 'react';
import {RefreshCw,ShieldCheck,ShieldAlert,ArrowUpRight} from 'lucide-react';
import {PageHeading,Panel,Badge,Empty} from '../components/UI';
import {permitState,date} from '../lib/display';
import {SECURITY_TIMEOUT_MS,securityFresh} from '../lib/security-refresh';
import type {Vehicle} from '../types';
export default function Security({vehicles:initial,checkedAt:initialTime,day:initialDay}:{vehicles:Vehicle[];checkedAt:string;day:string}){
 const [vehicles,setVehicles]=useState(initial),[checkedAt,setCheckedAt]=useState(initialTime),[today,setToday]=useState(initialDay);
 const [failed,setFailed]=useState(false),[online,setOnline]=useState(navigator.onLine),[busy,setBusy]=useState(false),[search,setSearch]=useState(''),[clock,setClock]=useState(Date.now());
 const lastSuccess=useRef(Date.now()),flight=useRef<AbortController|null>(null),mounted=useRef(true),refreshAgain=useRef(false);
 const refresh=useCallback(async()=>{
  if(!navigator.onLine)return;if(flight.current){refreshAgain.current=true;return;}refreshAgain.current=false;const controller=new AbortController();flight.current=controller;setBusy(true);setFailed(true);
  const timeout=setTimeout(()=>controller.abort(),SECURITY_TIMEOUT_MS);
  try{const r=await fetch('/security/vehicles',{headers:{Accept:'application/json'},signal:controller.signal});if(!r.ok)throw Error();const data=await r.json();if(!mounted.current||controller.signal.aborted)return;setVehicles(data.vehicles);setCheckedAt(data.checkedAt);setToday(data.day);lastSuccess.current=Date.now();setClock(Date.now());setFailed(false);}
  catch{if(mounted.current)setFailed(true);}finally{clearTimeout(timeout);if(flight.current===controller)flight.current=null;if(mounted.current){setBusy(false);if(refreshAgain.current&&navigator.onLine&&document.visibilityState==='visible'){refreshAgain.current=false;queueMicrotask(()=>void refresh());}}}
 },[]);
 useEffect(()=>{
  mounted.current=true;
  const status=()=>{setOnline(navigator.onLine);setFailed(true);if(navigator.onLine&&document.visibilityState==='visible')void refresh();else flight.current?.abort();};
  const visibility=()=>{if(document.visibilityState==='visible'){setFailed(true);void refresh();}else{setFailed(true);flight.current?.abort();}};
  const poll=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},15000),tick=setInterval(()=>setClock(Date.now()),1000);
  window.addEventListener('online',status);window.addEventListener('offline',status);document.addEventListener('visibilitychange',visibility);
  return()=>{mounted.current=false;flight.current?.abort();clearInterval(poll);clearInterval(tick);window.removeEventListener('online',status);window.removeEventListener('offline',status);document.removeEventListener('visibilitychange',visibility);};
 },[refresh]);
 const wibDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(clock));
 const verified=securityFresh(lastSuccess.current,clock,online,failed)&&wibDay===today;
 const list=vehicles.filter(v=>(v.plate+' '+(v.borrower?.name??v.guest_borrower?.name??'')).toLowerCase().includes(search.toLowerCase()));
 return <><Head title={t('Pemeriksaan izin')}/><PageHeading eyebrow="SECURITY" title={t('Pemeriksaan izin kendaraan')} description={t('Verifikasi terakhir')+': '+date(checkedAt)+' WIB'} action={<button className="button" disabled={busy||!online} onClick={()=>void refresh()}><RefreshCw size={18}/>{t(busy?'Memverifikasi…':'Perbarui')}</button>}/>
 <p className={verified?'connection-state':'inline-warning'} role="status">{t(verified?'Terhubung · status terverifikasi':busy?'Memverifikasi status terbaru…':'Status belum dapat diverifikasi. Muat ulang sebelum memeriksa izin keluar.')}</p>
 <div className="filter-row"><input className="input" aria-label={t('Cari plat atau peminjam')} placeholder={t('Cari plat atau peminjam')} value={search} onChange={e=>setSearch(e.target.value)}/></div>
 <div className="security-grid">{list.map(v=>{const state=verified?permitState(v,today):{allowed:false,label:t('Belum dapat diverifikasi')};return <Panel className="security-card" key={v.id}><div className="flex-between"><div><h2 className="plate">{v.plate}</h2><small className="muted">{v.name}</small></div><Badge value={v.condition}/></div><div className={'security-status '+(!state.allowed?'blocked':'')}><strong>{state.allowed?<ShieldCheck size={18}/>:<ShieldAlert size={18}/>} {state.label}</strong><p>{state.allowed?t('Izin berlaku untuk peminjam yang tercantum di bawah.'):t('Jangan gunakan bukti izin lama sebagai status hari ini.')}</p></div><dl className="detail-list"><div><dt>{t('Penanggung jawab terakhir')}</dt><dd>{v.borrower?.name??v.guest_borrower?.name??t('Belum tercatat')}</dd></div><div><dt>{t('Pemberi izin')}</dt><dd>{v.current_request?.decider?.name??(v.current_request?t('Otomatis holder'):'—')}</dd></div><div><dt>{t('Tujuan')}</dt><dd>{v.current_request?.purpose??'—'}</dd></div><div><dt>{t('Waktu izin')}</dt><dd>{date(v.current_request?.decided_at)}</dd></div></dl>{v.latest_request&&v.latest_request.id!==v.current_request?.id&&<div className="latest"><p>{t('Pengajuan terbaru:')} {v.latest_request.user?.name??v.latest_request.guest_applicant?.name??'—'}</p><Badge value={v.latest_request.status}/><Link href={'/vehicle-requests/'+v.latest_request.id} className="text-link">{t('Buka')}<ArrowUpRight size={16}/></Link></div>}</Panel>;})}</div>{!list.length&&<Empty title={t('Unit tidak ditemukan')} body={t('Periksa nomor polisi atau hapus pencarian.')}/>}</>;
}
