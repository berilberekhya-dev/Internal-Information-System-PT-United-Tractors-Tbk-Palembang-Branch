import {usePage} from '@inertiajs/react';
import {useEffect,useState} from 'react';
import {Modal} from './UI';
import {t} from '../lib/i18n';
import type {SharedProps} from '../types';

type Notice=NonNullable<SharedProps['flash']['notice']>;
// History visits restore old props; a notice is shown once per page load.
const seen=new Set<string>();
const fresh=(notice:Notice|null)=>notice&&!seen.has(notice.id)?(seen.add(notice.id),notice):null;

/** Explains server-side redirects (expired applicant session, scope change) instead of switching pages silently. */
export default function FlashNotice(){
 const notice=usePage<SharedProps>().props.flash?.notice??null;
 const [shown,setShown]=useState<Notice|null>(()=>fresh(notice));
 // Polling reloads return no flash; keep the open notice until the user closes it.
 useEffect(()=>{const next=fresh(notice);if(next)setShown(next);},[notice?.id]);
 return <Modal guardChanges={false} open={!!shown} title={t(shown?.title??'Informasi')} onClose={()=>setShown(null)} footer={<button type="button" className="button primary" onClick={()=>setShown(null)}>{t('Mengerti')}</button>}>{shown&&<p>{t(shown.body)}</p>}</Modal>;
}
