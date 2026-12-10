import {useState} from 'react';
import {usePage} from '@inertiajs/react';
import {Bell} from 'lucide-react';
import type {SharedProps} from '../types';
import {t} from '../lib/i18n';
import {notificationOptInKey} from '../lib/notification-watch';
export default function LaptopNotifications(){const user=usePage<SharedProps>().props.auth.user!;const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(notificationOptInKey(user.id))==='on';}catch{return false;}}),[message,setMessage]=useState('');const supported=window.isSecureContext&&'Notification' in window;
 const activate=async()=>{try{const permission=await Notification.requestPermission();if(permission!=='granted'){setMessage(t('Izin belum diberikan. Notifikasi dalam web tetap tersedia.'));return;}localStorage.setItem(notificationOptInKey(user.id),'on');setEnabled(true);setMessage(t('Notifikasi laptop aktif selama portal terbuka.'));}catch{setMessage(t('Notifikasi laptop belum dapat diaktifkan pada browser ini.'));}};
 return <div className="panel-body stack"><p>{t('Pemberitahuan muncul di laptop ketika portal masih terbuka, termasuk saat berpindah tab atau aplikasi.')}</p>{!supported&&<p className="source-note">{t('Buka localhost atau HTTPS tepercaya untuk mengaktifkan notifikasi laptop. HTTP Wi-Fi memakai notifikasi dalam web.')}</p>}<button className="button" disabled={!supported} onClick={()=>{if(enabled){try{localStorage.removeItem(notificationOptInKey(user.id));setEnabled(false);setMessage('');}catch{setMessage(t('Penyimpanan perangkat tidak tersedia.'));}}else void activate();}}><Bell size={18}/>{t(enabled?'Nonaktifkan notifikasi laptop':'Aktifkan notifikasi laptop')}</button>{message&&<p role="status">{message}</p>}</div>;
}
