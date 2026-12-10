import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Modal,Field} from './UI';
import {t} from '../lib/i18n';
type Question={title:string;body?:string;reason?:boolean;danger?:boolean;confirm?:string};
type Request=Question&{resolve:(value:string|null)=>void};
let host:((request:Request)=>void)|null=null;
export function askAction(question:Question):Promise<string|null>{return new Promise(resolve=>{if(host)host({...question,resolve});else resolve(null);});}
export function confirmDiscard(){return askAction({title:'Tinggalkan perubahan?',body:'Ada perubahan yang belum tersimpan. Tetap meninggalkan halaman?',confirm:'Ya, tinggalkan'}).then(result=>result!==null);}
export default function ActionDialogs({children}:{children:ReactNode}){
 const [request,setRequest]=useState<Request|null>(null),[reason,setReason]=useState('');const current=useRef<Request|null>(null);
 const finish=(value:string|null)=>{const item=current.current;current.current=null;setRequest(null);setReason('');item?.resolve(value);};
 useEffect(()=>{host=next=>{if(current.current){next.resolve(null);return;}current.current=next;setReason('');setRequest(next);};return()=>{host=null;current.current?.resolve(null);};},[]);
 return <>{children}<Modal guardChanges={false} open={!!request} title={t(request?.title??'Konfirmasi')} onClose={()=>finish(null)} footer={<><button type="button" className="button" onClick={()=>finish(null)}>{t('Batal')}</button><button type="button" className={'button '+(request?.danger?'danger':'primary')} disabled={request?.reason&&reason.trim().length<3} onClick={()=>finish(reason.trim())}>{t(request?.confirm??'Konfirmasi')}</button></>}>{request?.body&&<p>{t(request.body)}</p>}{request?.reason&&<Field label={t('Alasan')} required hint={t('Minimal 3 karakter')}><textarea value={reason} onChange={e=>setReason(e.target.value)} minLength={3} maxLength={2000}/></Field>}</Modal></>;
}
