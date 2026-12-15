import {router} from '@inertiajs/react';
type ReturnContext={href:string;top:number;label:string};
const prefix='portal:return:';
let explicitTarget:string|null=null;
const lists=['/cases','/vehicles','/aset','/aset/stock-opname','/surat','/bukti-transfer','/showcase','/feedback','/kotak-masuk','/layanan','/kelola/akun','/kelola/kendaraan'];
function internal(value:string){try{const url=new URL(value,location.origin);return url.origin===location.origin?url:null;}catch{return null;}}
function key(userId:number,target:string){const url=internal(target);return url?prefix+userId+':'+url.pathname+(url.searchParams.has('editor')?'?editor='+url.searchParams.get('editor')+'&record='+(url.searchParams.get('record')??''):url.pathname==='/cases/create'?'?kind='+(url.searchParams.get('kind')??'finding'):''):null;}
export function rememberReturn(userId:number,target:string,source=location.href,explicit=false){
 const url=internal(source),storageKey=key(userId,target);if(!url||!storageKey)return;
 if(explicit)explicitTarget=new URL(target,location.origin).href;
 const label=url.pathname==='/kotak-masuk'?'Kembali ke notifikasi':url.pathname==='/beranda'?'Ke beranda':url.pathname==='/layanan'?'Kembali ke layanan':'Kembali ke daftar';
 if(!lists.includes(url.pathname)&&url.pathname!=='/beranda')return;
 try{sessionStorage.setItem(storageKey,JSON.stringify({href:url.pathname+url.search,top:url.href===location.href?window.scrollY:0,label}));}catch{/* A canonical fallback remains available. */}
}
export function returnContext(userId:number,target:string):ReturnContext|null{try{if(sessionStorage.getItem('portal:return-account')!==String(userId))return null;const value=JSON.parse(sessionStorage.getItem(key(userId,target)??'')??'null') as ReturnContext|null;if(value&&internal(value.href)&&value.href.startsWith('/')&&lists.concat('/beranda').includes(new URL(value.href,location.origin).pathname))return value;}catch{/* Invalid or unavailable storage. */}return null;}
export function trackReturnContext(userId:number){
 try{const previous=sessionStorage.getItem('portal:return-account');if(previous!==String(userId)){explicitTarget=null;Object.keys(sessionStorage).filter(k=>k.startsWith(prefix)).forEach(k=>sessionStorage.removeItem(k));sessionStorage.setItem('portal:return-account',String(userId));}}catch{/* Optional storage. */}
 return router.on('before',event=>{if(event.detail.visit.method==='get'&&(/^\/(cases|vehicle-requests|stocktakes|letters|bukti-transfer|showcase|feedback)\/\d+$/.test(event.detail.visit.url.pathname)||/^\/vehicles\/\d+\/request$/.test(event.detail.visit.url.pathname)||event.detail.visit.url.pathname.endsWith('/create')||event.detail.visit.url.searchParams.has('editor'))){if(explicitTarget===event.detail.visit.url.href){explicitTarget=null;return;}rememberReturn(userId,event.detail.visit.url.href);}});
}
