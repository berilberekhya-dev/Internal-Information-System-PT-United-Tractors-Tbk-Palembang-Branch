import {t} from './i18n';
export class ApiError extends Error { constructor(message:string,public status:number,public errors:Record<string,string[]>={}){super(message);} }
export async function jsonApi(url:string,method='GET',data?:unknown){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try { const token=document.cookie.split('; ').find(s=>s.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=')??'';
  const r=await fetch(url,{method,credentials:'same-origin',signal:controller.signal,headers:{Accept:'application/json','Content-Type':'application/json','X-XSRF-TOKEN':decodeURIComponent(token)},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  const payload=await r.json().catch(()=>({}));if(!r.ok)throw new ApiError(Object.values(payload.errors??{}).flat().join(' ')||payload.message||t('Belum dapat diverifikasi. Periksa koneksi lalu coba lagi.'),r.status,payload.errors);return payload;
 }catch(e){if(e instanceof DOMException&&e.name==='AbortError')throw Error(t('Respons belum dapat dipastikan. Periksa hasil sebelum mengulang tindakan.'));throw e;}finally{clearTimeout(timer);}
}
