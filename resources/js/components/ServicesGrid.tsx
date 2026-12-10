import type {SharedProps} from '../types';
import {Link,usePage} from '@inertiajs/react';
import {ArrowUpRight} from 'lucide-react';
import {serviceLinks} from '../lib/portal-navigation';
import {t} from '../lib/i18n';
/** compact: Beranda keeps the action description but drops card chrome (DEC-066 hierarchy). */
export default function ServicesGrid({compact=false}:{compact?:boolean}){const user=usePage<SharedProps>().props.auth.user;return <div className={'shared-grid'+(compact?' services-compact':'')}>{serviceLinks.filter(link=>link.href!=='/st/mine'||user?.role_code!=='CASHIER').map(({href,name,hint,icon:Icon})=><Link href={href} className="service-card" key={href}><span className="service-top"><Icon size={22}/></span><h3>{t(name)}</h3><p>{t(hint??'')}</p><span className="service-action">{t('Buka layanan')}<ArrowUpRight size={16}/></span></Link>)}</div>;}
