import {useState} from 'react';
import {ChevronDown} from 'lucide-react';
import {t} from '../lib/i18n';
import type {ReactNode} from 'react';
export default function NavigationGroup({id,name,userId,active,children}:{id:string;name:string;userId:number;active:boolean;children:ReactNode}){
 const key='ut-nav-group:'+userId+':'+id;
 const [opened,setOpened]=useState(()=>{try{const saved=localStorage.getItem(key);return saved===null?id==='work':saved==='open';}catch{return id==='work';}});
 const open=active||opened;
 return <section className="nav-group"><button type="button" className="nav-group-toggle" aria-expanded={open} aria-controls={'nav-group-'+id} onClick={()=>{const next=!open;setOpened(next);try{localStorage.setItem(key,next?'open':'closed');}catch{/* Optional browser storage. */}}}>{t(name)}<ChevronDown size={16}/></button><div id={'nav-group-'+id} hidden={!open}>{children}</div></section>;
}
