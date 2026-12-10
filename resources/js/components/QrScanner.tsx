import {useRef,useState,useEffect} from 'react';
import {t} from '../lib/i18n';
export default function QrScanner({onScan}:{onScan:(value:string)=>void}){
 const video=useRef<HTMLVideoElement>(null),stop=useRef<()=>void>(()=>{}),generation=useRef(0),[active,setActive]=useState(false),[error,setError]=useState('');
 useEffect(()=>()=>{generation.current++;stop.current();},[]);
 const start=async()=>{const current=++generation.current;setError('');setActive(true);try{const {BrowserQRCodeReader}=await import('@zxing/browser');if(current!==generation.current)return;const reader=new BrowserQRCodeReader();const controls=await reader.decodeFromVideoDevice(undefined,video.current!,result=>{if(result&&current===generation.current){const code=result.getText();if(/^[A-F0-9]{10}$/.test(code)){stop.current();setActive(false);onScan(code);}else setError(t('QR bukan kode pemeriksaan portal.'));}});if(current!==generation.current)controls.stop();else stop.current=()=>controls.stop();}catch{if(current===generation.current){setActive(false);setError(t('Kamera belum tersedia. Masukkan kode secara manual.'));}}};
 return <div className="qr-scanner">{!active?<button className="button" disabled={!window.isSecureContext||!navigator.mediaDevices?.getUserMedia} onClick={()=>void start()}>{t('Pindai QR')}</button>:<button className="button" onClick={()=>{generation.current++;stop.current();setActive(false);}}>{t('Tutup kamera')}</button>}<video ref={video} hidden={!active} muted playsInline aria-label={t('Kamera pemeriksaan QR')}/>{error&&<p role="alert">{error}</p>}</div>;
}
