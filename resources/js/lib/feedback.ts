import {useEffect,useRef,useState} from 'react';
import {t} from './i18n';
import {router} from '@inertiajs/react';
import {registerLeaveGuard} from './navigation-guard';
export function useFeedbackLeaveGuard(dirty:boolean){
 const unsafe=useRef(dirty);unsafe.current=dirty;
 useEffect(()=>{const off=registerLeaveGuard(visit=>!unsafe.current||Boolean(visit&&['post','patch'].includes(visit.method)&&!visit.href.endsWith('/logout')));const before=(event:BeforeUnloadEvent)=>{if(unsafe.current){event.preventDefault();event.returnValue='';}};window.addEventListener('beforeunload',before);return()=>{off();window.removeEventListener('beforeunload',before);};},[]);
}
export function useFeedbackSubmission(cancel:()=>void){
 const locked=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null),[failure,setFailure]=useState('');
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 const finish=()=>{locked.current=false;if(timer.current)clearTimeout(timer.current);timer.current=null;};
 const run=(send:(options:{onFinish:()=>void;onCancel:()=>void;onSuccess:()=>void})=>void,onSuccess:()=>void)=>{if(locked.current)return;locked.current=true;setFailure('');timer.current=setTimeout(()=>{cancel();finish();setFailure(t('Pengiriman belum dapat dikonfirmasi. Periksa koneksi lalu coba lagi dengan isian yang sama.'));},30000);send({onFinish:finish,onCancel:()=>{finish();setFailure(t('Pengiriman belum dapat dikonfirmasi. Periksa koneksi lalu coba lagi dengan isian yang sama.'));},onSuccess:()=>{finish();onSuccess();}});};
 return {run,failure};
}
