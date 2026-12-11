import {Head} from '@inertiajs/react';
import {useEffect,useRef,useState} from 'react';
import BrandLogo from '../components/BrandLogo';
import QrScanner from '../components/QrScanner';
import {Modal} from '../components/UI';
import {Button,Field,Icon,ScanResult} from '../components/portal';
import {wibDate,wibTime} from '../lib/format';
import {t} from '../lib/i18n';
import {ApiError,jsonApi} from '../lib/json-api';
import {uuid} from '../lib/uuid';

type Vehicle={id:number;plate:string;name:string;gate_position:string;gate_version:number};
type GateEventRow={id:number;action:string;result:string;reason:string|null;snapshot:{plate?:string;borrower?:string};created_at:string};
type State={paired:boolean;locked:boolean;device?:string;guard?:string;guards?:{id:number;name:string}[];vehicles?:Vehicle[];events?:GateEventRow[]};
type Inspection={plate:string;vehicle:string;vehicle_id:number;borrower:string;employee_id:string;approver:string;decided_at:string;expires_at:string;version:number};
type Screen='scan'|'checking'|'verdict'|'mismatch'|'entry'|'recorded';
type Verdict={result:'valid'|'invalid'|'unverified';reason?:string};
type Pending={payload:Record<string,unknown>;done:string};
const POSITION:Record<string,string>={inside:'Di dalam',outside:'Di luar',unknown:'Belum diketahui'};
const WORDS:Record<string,string>={entry:'Masuk',exit:'Keluar',deny_exit:'Keberangkatan ditolak',inspection:'Pemeriksaan',accepted:'Tercatat',verified:'Terverifikasi',denied:'Ditolak',shift_started:'Shift dimulai',device_paired:'Perangkat dipasangkan'};

/** The Pos (plan 8.7): one task per screen, 64 px controls, camera first, one verdict band, and it fails closed: nothing is stored on the device. */
export default function Gate({simulation}:{simulation:boolean}){
 const [state,setState]=useState<State>({paired:false,locked:true}),[connected,setConnected]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [activation,setActivation]=useState(''),[guard,setGuard]=useState(''),[pin,setPin]=useState(''),[showPin,setShowPin]=useState(false);
 const [screen,setScreen]=useState<Screen>('scan'),[typing,setTyping]=useState(false),[code,setCode]=useState('');
 const [inspection,setInspection]=useState<Inspection|null>(null),[verdict,setVerdict]=useState<Verdict>({result:'valid'});
 const [identity,setIdentity]=useState(false),[plate,setPlate]=useState(false),[entry,setEntry]=useState<Vehicle|null>(null);
 const [recorded,setRecorded]=useState(''),[seconds,setSeconds]=useState(3),[paused,setPaused]=useState(false),[sop,setSop]=useState(false),[retry,setRetry]=useState(false);
 const pending=useRef<Pending|null>(null);
 const reset=()=>{setScreen('scan');setInspection(null);setIdentity(false);setPlate(false);setCode('');setTyping(false);setEntry(null);};
 const refresh=async()=>{try{const data=await jsonApi('/gate/state');setState(data);setConnected(true);if(data.locked)reset();}catch{setConnected(false);}};
 useEffect(()=>{void refresh();const timer=setInterval(()=>void refresh(),15000);const offline=()=>setConnected(false);const online=()=>void refresh();window.addEventListener('offline',offline);window.addEventListener('online',online);return()=>{clearInterval(timer);window.removeEventListener('offline',offline);window.removeEventListener('online',online);};},[]);
 // A proof that ran out while the officer was reading the screen is refused on screen too, not only by the server.
 useEffect(()=>{if(!inspection||screen!=='verdict')return;const timer=setTimeout(()=>{setInspection(null);setIdentity(false);setPlate(false);setVerdict({result:'invalid',reason:t('Kode lewat 30 menit.')});},Math.max(0,Date.parse(inspection.expires_at)-Date.now()));return()=>clearTimeout(timer);},[inspection,screen]);
 // Tercatat: the record is already saved, so the timer loses nothing; touching the screen pauses it.
 useEffect(()=>{if(screen!=='recorded'||paused)return;if(seconds<=0){reset();return;}const timer=setTimeout(()=>setSeconds(s=>s-1),1000);return()=>clearTimeout(timer);},[screen,paused,seconds]);
 const action=async(fn:()=>Promise<void>)=>{if(busy)return;setBusy(true);setError('');try{await fn();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const noConnection=t('Koneksi ke server terputus. Coba lagi. Bila tetap gagal, ikuti SOP: telepon pemberi izin dan catat di buku pos.');
 const inspect=async(value:string)=>{
  if(busy)return;setBusy(true);setError('');setCode(value);setIdentity(false);setPlate(false);setInspection(null);setScreen('checking');
  try{setInspection(await jsonApi('/gate/inspect','POST',{code:value}));setVerdict({result:'valid'});setScreen('verdict');}
  catch(e){
   if(e instanceof ApiError&&(e.status===403||e.status===423)){await refresh();reset();}
   else if(e instanceof ApiError&&e.status===422){setVerdict({result:'invalid',reason:e.message});setScreen('verdict');}
   else{setConnected(false);setVerdict({result:'unverified',reason:noConnection});setScreen('verdict');}
  }finally{setBusy(false);}
 };
 // One key per intent: a retry after a lost reply sends the same key and the server returns the first result (DEC-053, DEC-079).
 const crossing=async(next:Pending)=>{
  if(busy)return;pending.current=next;setBusy(true);setError('');
  try{await jsonApi('/gate/crossing','POST',next.payload);pending.current=null;setRetry(false);setRecorded(t(next.done,{time:wibTime(new Date())}));setSeconds(3);setPaused(false);setInspection(null);setScreen('recorded');await refresh();}
  catch(e){
   if(e instanceof ApiError&&e.status<500&&e.status!==408){pending.current=null;setRetry(false);setInspection(null);setVerdict({result:'invalid',reason:e.message});setScreen('verdict');await refresh();}
   else{setRetry(true);setError((e as Error).message);}
  }finally{setBusy(false);}
 };
 const decide=(kind:'exit'|'deny_exit',denial?:'plate'|'identity')=>{if(!inspection)return;void crossing({done:kind==='exit'?'Tercatat keluar :time':'Penolakan tercatat :time',payload:{vehicle_id:inspection.vehicle_id,version:inspection.version,submission_key:uuid(),action:kind,code,...(kind==='exit'?{identity_confirmed:identity,plate_confirmed:plate}:{denial})}});};
 const outside=state.vehicles?.filter(v=>v.gate_position==='outside')??[];
 const locked=state.paired&&state.locked;
 const bar=<header className="ut-pos-bar"><BrandLogo/><div className="ut-pos-bar-title"><strong>{t('Pos kendaraan')}</strong><span>{state.paired?state.device:t('Cabang Palembang')}</span></div>
  <span className="ut-pos-conn" role="status" data-ok={connected?'true':'false'}><Icon name={connected?'circle-check':'wifi-off'}/>{t(connected?'Terhubung ke server':'Belum dapat diverifikasi')}</span>
  {state.paired&&!state.locked&&<Button variant="secondary" disabled={busy} onClick={()=>void action(async()=>{await jsonApi('/gate/lock','POST',{});await refresh();})}>{t('Kunci / ganti petugas')}</Button>}
  <Button variant="quiet" icon="circle-help" onClick={()=>setSop(true)}>{t('Bantuan')}</Button></header>;
 const alerts=<>{simulation&&<p className="ut-pos-note">{t('Simulasi prepilot HTTP. Penggunaan operasional memerlukan HTTPS tepercaya.')}</p>}
  {!connected&&<div className="ut-pos-alert" role="alert"><Icon name="wifi-off"/><p>{t('Belum dapat diverifikasi. Periksa koneksi lalu coba lagi.')}</p><Button variant="secondary" onClick={()=>void refresh()}>{t('Perbarui')}</Button></div>}
  {error&&<p className="ut-pos-alert" role="alert"><Icon name="circle-alert"/>{error}</p>}
  {retry&&pending.current&&<div className="ut-pos-alert" role="alert"><Icon name="triangle-alert"/><p>{t('Periksa hasil transaksi menggunakan referensi yang sama. Jangan membuat transaksi baru.')}</p><Button variant="secondary" disabled={busy||!connected} onClick={()=>void crossing(pending.current!)}>{t('Periksa hasil transaksi')}</Button></div>}</>;
 const sopDialog=<Modal open={sop} onClose={()=>setSop(false)} title={t('Bantuan di pos')} guardChanges={false} footer={<Button variant="secondary" onClick={()=>setSop(false)}>{t('Tutup')}</Button>}>
  <div className="ut-pos-sop"><p>{t('Bila koneksi terputus atau kode tidak dapat diverifikasi: telepon pemberi izin, catat kendaraan di buku pos, dan jangan membuka palang tanpa konfirmasi.')}</p><p>{t('Pos tidak menyimpan izin di perangkat dan tidak menyetujui apa pun tanpa koneksi.')}</p></div></Modal>;
 let body;
 if(!state.paired)body=<><h1 className="ut-pos-title" tabIndex={-1}>{t('Aktivasi perangkat pos')}</h1>
  <form className="ut-pos-form" onSubmit={e=>{e.preventDefault();void action(async()=>{await jsonApi('/gate/pair','POST',{code:activation});setActivation('');await refresh();});}}>
   <Field label={t('Kode aktivasi dari Superadmin')}><input autoComplete="off" value={activation} onChange={e=>setActivation(e.target.value)} maxLength={80}/></Field>
   <Button type="submit" variant="primary" size="gate" busy={busy} busyLabel={t('Memasangkan…')}>{t('Pasangkan perangkat')}</Button></form></>;
 else if(locked)body=<><h1 className="ut-pos-title" tabIndex={-1}>{t('Mulai shift petugas')}</h1>
  <form className="ut-pos-form" onSubmit={e=>{e.preventDefault();void action(async()=>{await jsonApi('/gate/shift','POST',{guard_id:guard,pin});setPin('');await refresh();});}}>
   <Field label={t('Petugas')}><select value={guard} onChange={e=>setGuard(e.target.value)}><option value="">{t('Pilih petugas')}</option>{state.guards?.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
   <Field label={t('PIN pribadi enam digit')}><input type={showPin?'text':'password'} inputMode="numeric" pattern="[0-9]{6}" autoComplete="off" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))}/></Field>
   <label className="ut-pos-check"><input type="checkbox" checked={showPin} onChange={e=>setShowPin(e.target.checked)}/>{t('Tampilkan digit')}</label>
   <Button type="submit" variant="primary" size="gate" busy={busy} busyLabel={t('Memeriksa…')} disabled={!connected} disabledReason={t('Belum terhubung ke server.')}>{t('Mulai shift')}</Button>
   <p className="ut-muted">{t('Shift maksimal 12 jam. Pos terkunci setelah 15 menit tidak digunakan.')}</p></form></>;
 else if(screen==='checking')body=<p className="ut-pos-checking" role="status"><Icon name="loader-circle"/>{t('Memeriksa…')}</p>;
 else if(screen==='verdict'&&verdict.result==='valid'&&inspection)body=<ScanResult result="valid" plate={inspection.plate} borrower={inspection.borrower} nrp={inspection.employee_id} unit={inspection.vehicle}
   expiresText={wibTime(inspection.expires_at)} recordDisabledReason={busy||retry?t('Tunggu sebentar.'):!identity||!plate?t('Cocokkan plat dan kartu pegawai dulu.'):undefined}
   onRecord={async()=>decide('exit')} onMismatch={()=>setScreen('mismatch')}>
   <div className="ut-pos-match"><p className="ut-muted">{t('Izin diberikan :approver, :date.',{approver:inspection.approver,date:wibDate(inspection.decided_at)})}</p>
    <label className="ut-pos-check"><input type="checkbox" checked={plate} onChange={e=>setPlate(e.target.checked)}/>{t('Plat kendaraan fisik sesuai')}</label>
    <label className="ut-pos-check"><input type="checkbox" checked={identity} onChange={e=>setIdentity(e.target.checked)}/>{t('Kartu pegawai dan NRP sesuai peminjam')}</label></div></ScanResult>;
 else if(screen==='verdict')body=<ScanResult result={verdict.result==='valid'?'invalid':verdict.result} reason={verdict.reason} onRetry={()=>{reset();if(verdict.result==='unverified'&&code)void inspect(code);}} onShowSop={()=>setSop(true)}/>;
 else if(screen==='mismatch')body=<><h1 className="ut-pos-title" tabIndex={-1}>{t('Apa yang tidak cocok?')}</h1><div className="ut-pos-choices">
   <Button variant="secondary" size="gate" disabled={busy||retry} onClick={()=>decide('deny_exit','plate')}>{t('Plat kendaraan tidak sesuai')}</Button>
   <Button variant="secondary" size="gate" disabled={busy||retry} onClick={()=>decide('deny_exit','identity')}>{t('Kartu pegawai atau NRP tidak sesuai')}</Button>
   <Button variant="quiet" size="gate" onClick={()=>setScreen('verdict')}>{t('Kembali')}</Button></div></>;
 else if(screen==='entry')body=<><h1 className="ut-pos-title" tabIndex={-1}>{t('Catat kendaraan masuk')}</h1>
   {entry?<section className="ut-pos-confirm"><p className="ut-scan-plate">{entry.plate}</p><p>{entry.name}</p><p className="ut-muted">{t('Pastikan kendaraan fisik sudah masuk ke pos.')}</p>
     <Button variant="primary" size="gate" icon="log-in" busy={busy} busyLabel={t('Mencatat…')} disabled={retry||!connected} disabledReason={t('Belum terhubung ke server.')} onClick={()=>void crossing({done:'Tercatat masuk :time',payload:{vehicle_id:entry.id,version:entry.gate_version,submission_key:uuid(),action:'entry'}})}>{t('Catat masuk')}</Button>
     <Button variant="quiet" size="gate" onClick={()=>setEntry(null)}>{t('Pilih kendaraan lain')}</Button></section>
    :<div className="ut-pos-choices">{outside.length?outside.map(v=><Button key={v.id} variant="secondary" size="gate" onClick={()=>setEntry(v)}>{v.plate} · {v.name}</Button>):<p className="ut-muted">{t('Tidak ada kendaraan yang tercatat di luar.')}</p>}
     <Button variant="quiet" size="gate" onClick={reset}>{t('Kembali ke pindai')}</Button></div>}</>;
 else if(screen==='recorded')body=<section className="ut-scan" data-result="valid" onPointerDown={()=>setPaused(true)}><div className="ut-scan-band"><Icon name="circle-check"/><span>{recorded}</span></div>
   <p className="ut-scan-text" role="status">{paused?t('Hitung mundur dijeda.'):t('Kembali ke pindai dalam :n detik',{n:seconds})}</p>
   <Button variant="primary" size="gate" onClick={reset}>{t('Pindai berikutnya')}</Button></section>;
 else body=<><h1 className="ut-pos-title" tabIndex={-1}>{t('Pindai bukti izin keluar')}</h1>
   <div className="ut-pos-camera"><QrScanner autoStart onScan={value=>{if(!busy&&connected&&!retry)void inspect(value);}}/></div>
   {typing?<form className="ut-pos-form" onSubmit={e=>{e.preventDefault();void inspect(code);}}>
     <Field label={t('Kode izin keluar')}><input value={code} autoComplete="off" autoFocus maxLength={10} onChange={e=>setCode(e.target.value.toUpperCase())}/></Field>
     <Button type="submit" variant="primary" size="gate" disabled={busy||!connected||retry} disabledReason={retry?t('Periksa hasil transaksi dulu.'):t('Belum terhubung ke server.')}>{t('Periksa izin')}</Button></form>
    :<Button variant="secondary" size="gate" onClick={()=>setTyping(true)}>{t('Ketik kode')}</Button>}
   <Button variant="secondary" size="gate" icon="log-in" disabled={retry} onClick={()=>setScreen('entry')}>{t('Catat kendaraan masuk')}</Button>
   <details className="ut-pos-more"><summary><Icon name="chevron-down"/>{t('Posisi kendaraan dan pemeriksaan terakhir')}</summary>
    <ul className="ut-pos-positions">{state.vehicles?.map(v=><li key={v.id}><strong>{v.plate}</strong><span>{t(POSITION[v.gate_position]??v.gate_position)}</span></li>)}</ul>
    <ul className="ut-pos-events">{state.events?.map(e=><li key={e.id}><strong>{t(WORDS[e.action]??e.action)} · {t(WORDS[e.result]??e.result)} {e.snapshot.plate}</strong><small>{wibDate(e.created_at)}, {wibTime(e.created_at)} · {e.snapshot.borrower}</small>{e.reason&&<p>{e.reason}</p>}</li>)}</ul></details></>;
 return <><Head title={t('Pos kendaraan')}/>{bar}<main id="main-content" className="ut-pos-main" tabIndex={-1}>{alerts}{body}</main>{sopDialog}</>;
}
