import {Link} from '@inertiajs/react';
import {Award,ArrowUpRight} from 'lucide-react';
import {t} from '../lib/i18n';
import {label,formatDay} from '../lib/display';
import type {Achievement} from '../types';
export default function ShowcaseCard({record:r,editor=false}:{record:Achievement;editor?:boolean}){
 return <Link className="showcase-card" href={'/showcase/'+r.id}><div className="showcase-category"><Award size={20}/><span>{label(r.kind)}</span>{editor&&!r.published&&<span className="editorial-draft">{t('Belum dipublikasikan')}</span>}</div><h3>{r.title}</h3><div className="showcase-person"><strong>{r.employee.name}</strong><span>{r.employee.department??t('Cabang')} · {r.employee.role_name}</span></div>{r.issuer&&<p>{t('Penerbit / penyelenggara')}: {r.issuer}</p>}<div className="showcase-date"><span>{formatDay(r.achieved_on)}</span><span>{t('Lihat detail')} <ArrowUpRight size={16}/></span></div></Link>;
}
