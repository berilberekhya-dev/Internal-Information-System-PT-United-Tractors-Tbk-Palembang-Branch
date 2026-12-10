import {useEffect,useRef} from 'react';
import type {Notification as PortalNotification} from '../types';
import {notificationText} from './i18n';
export const notificationOptInKey=(id:number)=>'ut-laptop-notifications:'+id;
// IndexedDB write transactions serialize across tabs; a unique claim cannot be added twice.
async function claim(userId:number,id:number):Promise<boolean>{
 return new Promise(resolve=>{
  if(!window.indexedDB){resolve(false);return;}
  const request=indexedDB.open('ut-notification-claims',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('claims');
  request.onerror=()=>resolve(false);
  request.onsuccess=()=>{const db=request.result;try{const tx=db.transaction('claims','readwrite');tx.objectStore('claims').add(Date.now(),userId+':'+id);tx.oncomplete=()=>{db.close();resolve(true);};tx.onabort=()=>{db.close();resolve(false);};tx.onerror=()=>{};}catch{db.close();resolve(false);}};
 });
}
export function useNotificationWatch(userId:number,onNew:(n:PortalNotification)=>void,onOpen:(n:PortalNotification)=>void){
 const arrival=useRef(onNew),open=useRef(onOpen);arrival.current=onNew;open.current=onOpen;
 useEffect(()=>{
  let cancelled=false,running=false,cursor:number|null=null,controller=new AbortController();const popups:globalThis.Notification[]=[];
  const poll=async()=>{if(running||cancelled)return;running=true;try{
   if(cursor===null){const r=await fetch('/notifications?per_page=10',{signal:controller.signal,headers:{Accept:'application/json'}});if(r.status===401){cancelled=true;popups.forEach(n=>n.close());throw Error();}if(!r.ok)throw Error();const data=await r.json();if(data.user_id!==undefined&&data.user_id!==userId){cancelled=true;return;}cursor=data.latest_id;return;}
   let more=true;
   while(more&&!cancelled){const r:Response=await fetch('/notifications?after='+cursor,{signal:controller.signal,headers:{Accept:'application/json'}});if(r.status===401){cancelled=true;popups.forEach(n=>n.close());throw Error();}if(!r.ok)throw Error();const data:{items:PortalNotification[];cursor:number;has_more:boolean;user_id?:number}=await r.json();
    if(data.user_id!==undefined&&data.user_id!==userId){cancelled=true;popups.forEach(n=>n.close());return;}
    for(const n of data.items as PortalNotification[]){if(cancelled)break;if(n.read_at||(n.payload.alert_until&&Date.now()>Date.parse(n.payload.alert_until)))continue;const owned=await claim(userId,n.id);if(cancelled||!owned)continue;
     if(document.visibilityState==='visible')arrival.current(n);
     let enabled=false;try{enabled=localStorage.getItem(notificationOptInKey(userId))==='on';}catch{/* storage unavailable: in-app only */}
     if(enabled&&window.isSecureContext&&'Notification' in window&&Notification.permission==='granted'){try{const popup=new Notification(notificationText(n.payload,'title'),{body:notificationText(n.payload,'body'),icon:'/branding/ut-icon.png',tag:'ut-'+userId+'-'+n.id});popup.onclick=()=>{if(cancelled)return;window.focus();open.current(n);popup.close();};popups.push(popup);}catch{/* unsupported constructor: center remains available */}}
    }
    cursor=data.cursor;more=data.has_more;
   }
  }catch{/* list refresh owns the visible connection warning */}finally{running=false;}};
  void poll();const timer=setInterval(()=>void poll(),15000);const visible=()=>void poll();const hide=()=>{cancelled=true;controller.abort();popups.forEach(n=>n.close());};const show=(e:PageTransitionEvent)=>{if(e.persisted){controller=new AbortController();cancelled=false;cursor=null;void poll();}};
  document.addEventListener('visibilitychange',visible);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show);
  return()=>{hide();clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show);};
 },[userId]);
}
