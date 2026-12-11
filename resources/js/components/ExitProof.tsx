import {useEffect,useState} from 'react';
import {Modal} from './UI';
import {jsonApi} from '../lib/json-api';
import {t} from '../lib/i18n';
import QRCode from 'qrcode';
type Proof={code:string;expires_at:string;plate:string;borrower:string};
export default function ExitProof({requestId,endpoint}:{requestId:number;endpoint?:string}){const [open,setOpen]=useState(false),[proof,setProof]=useState<Proof|null>(null),[image,setImage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[now,setNow]=useState(Date.now());
 useEffect(()=>{if(!open)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[open]);
 const create=async()=>{setBusy(true);setProof(null);setImage('');setError('');try{const p=await jsonApi(endpoint??'/vehicle-requests/'+requestId+'/exit-proof','POST',{});setProof(p);setNow(Date.now());setImage(await QRCode.toDataURL(p.code,{width:240,margin:2,color:{dark:'#171a20',light:'#ffffff'}}));}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const remaining=proof?Math.max(0,Math.ceil((Date.parse(proof.expires_at)-now)/1000)):0;
 return <><button className="button primary" onClick={()=>{setOpen(true);void create();}}>{t('Bukti izin keluar')}</button><Modal open={open} onClose={()=>setOpen(false)} title={t('Bukti izin keluar')} footer={<button className="button" disabled={busy} onClick={()=>void create()}>{t('Buat kode baru')}</button>}><div className="exit-proof">{busy&&<p role="status">{t('Memuat…')}</p>}{error&&<p className="form-errors" role="alert">{error}</p>}{proof&&<><strong>{proof.plate} · {proof.borrower}</strong>{image&&remaining>0&&<img src={image} alt={t('QR pemeriksaan izin keluar')}/>}<code>{remaining>0?proof.code:t('Kode kedaluwarsa')}</code><p role="status">{remaining>0?t('Berlaku :time lagi, sekali pakai.',{time:Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')}):t('Buat kode baru sebelum pemeriksaan pos.')}</p></>}<p className="source-note">{t('Petugas harus memvalidasi kode dari perangkat pos dan mencocokkan kendaraan serta pengemudi. Screenshot approval bukan izin keluar.')}</p></div></Modal></>;}
