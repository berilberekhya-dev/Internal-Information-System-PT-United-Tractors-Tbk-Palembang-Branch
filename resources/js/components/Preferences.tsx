import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {router} from '@inertiajs/react';
import {Moon,Sun} from 'lucide-react';
import {setLocale,t,type Preferences,type FontSize,type Locale,type Theme} from '../lib/i18n';

type State=Preferences&{resolvedTheme:'light'|'dark';save:(patch:Partial<Preferences>)=>Promise<void>;busy:boolean;error:string};
const Context=createContext<State>({theme:'system',locale:'id',font_size:'medium',resolvedTheme:'light',save:async()=>{},busy:false,error:''});
function normalize(value:unknown):Preferences{
 const p=value as Partial<Preferences>|undefined;
 return {theme:p?.theme==='light'||p?.theme==='dark'?p.theme:'system',locale:p?.locale==='en'?'en':'id',font_size:p?.font_size==='small'||p?.font_size==='large'?p.font_size:'medium'};
}
export function usePreferences(){return useContext(Context);}
export function PreferencesProvider({initial,initialUserId=null,children}:{initial:unknown;initialUserId?:number|null;children:ReactNode}){
 const [prefs,setPrefs]=useState(()=>{const p=normalize(initial);setLocale(p.locale);return p;});
 const [resolvedTheme,setResolvedTheme]=useState<'light'|'dark'>(()=>document.documentElement.dataset.theme==='dark'?'dark':'light');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const account=useRef(initialUserId),epoch=useRef(0),sequence=useRef(0),pending=useRef(0);
 const confirmed=useRef(prefs),desired=useRef(prefs),chain=useRef(Promise.resolve());
 const active=useRef<AbortController|null>(null);
 const apply=(next:Preferences)=>{desired.current=next;setLocale(next.locale);document.documentElement.dataset.fontSize=next.font_size;setPrefs(next);};
 useEffect(()=>{
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const update=()=>{document.documentElement.dataset.theme=prefs.theme==='system'?(media.matches?'dark':'light'):prefs.theme;document.documentElement.style.colorScheme=document.documentElement.dataset.theme;document.documentElement.lang=prefs.locale;document.documentElement.dataset.fontSize=prefs.font_size;setResolvedTheme(document.documentElement.dataset.theme==='dark'?'dark':'light');};
  update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);
 },[prefs]);
 useEffect(()=>{
  const cancel=router.on('navigate',event=>{
   const id=(event.detail.page.props.auth as {user?:{id:number}})?.user?.id??null;
   if(id===account.current)return;
   account.current=id;epoch.current++;sequence.current++;active.current?.abort();active.current=null;pending.current=0;chain.current=Promise.resolve();setBusy(false);setError('');
   const next=normalize(event.detail.page.props.preferences);confirmed.current=next;apply(next);
  });
  return()=>{cancel();epoch.current++;active.current?.abort();};
 },[]);
 const save=(patch:Partial<Preferences>)=>{
  const next=normalize({...desired.current,...patch}),id=++sequence.current,generation=epoch.current;
  pending.current++;setBusy(true);setError('');apply(next);
  const job=async()=>{
   if(generation!==epoch.current)return;
   const controller=new AbortController();active.current=controller;const timeout=setTimeout(()=>controller.abort(),15000);
   try{
    const token=document.cookie.split('; ').find(row=>row.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=')??'';
    const r=await fetch('/preferences',{method:'PATCH',credentials:'same-origin',signal:controller.signal,headers:{'Content-Type':'application/json',Accept:'application/json','X-XSRF-TOKEN':decodeURIComponent(token)},body:JSON.stringify(next)});
    if(!r.ok)throw Error();const saved=normalize(await r.json());if(generation!==epoch.current)return;
    confirmed.current=saved;if(id===sequence.current)apply(saved);
   }catch{
    if(generation===epoch.current&&id===sequence.current){apply(confirmed.current);setError(t('Pengaturan belum tersimpan. Coba lagi.'));}
   }finally{
    clearTimeout(timeout);if(active.current===controller)active.current=null;
    if(generation===epoch.current){pending.current--;if(!pending.current)setBusy(false);}
   }
  };
  chain.current=chain.current.then(job,job);return chain.current;
 };
 return <Context.Provider value={{...prefs,resolvedTheme,save,busy,error}}>{children}</Context.Provider>;
}
export function PreferenceControls({full=false,labelled=false}:{full?:boolean;labelled?:boolean}){
 const {theme,resolvedTheme,locale,font_size,save,busy,error}=usePreferences();
 return <div className={'preference-controls '+(full?'full':labelled?'labelled':'')}>
 {full&&<label><span>{t('Tema tampilan')}</span><select aria-label={t('Tema tampilan')} value={theme} onChange={e=>void save({theme:e.target.value as Theme})}><option value="light">{t('Terang')}</option><option value="dark">{t('Gelap')}</option><option value="system">{t('Ikuti perangkat')}</option></select></label>}
 <label><span className={full||labelled?'':'sr-only'}>{t('Bahasa')}</span><select aria-label={t('Bahasa')} value={locale} onChange={e=>void save({locale:e.target.value as Locale})}><option value="id">Indonesia</option><option value="en">English</option></select></label>
 {full&&<fieldset className="font-size-setting"><legend>{t('Ukuran teks')}</legend><div className="font-size-options">{(['small','medium','large'] as FontSize[]).map(size=><label key={size} className="font-size-choice" data-selected={font_size===size}><input type="radio" name="font_size" value={size} checked={font_size===size} onChange={()=>void save({font_size:size})}/><span><strong>{t({small:'Kecil',medium:'Sedang',large:'Besar'}[size])}</strong><small>{t({small:'Lebih ringkas',medium:'Standar',large:'Lebih mudah dibaca'}[size])}</small></span></label>)}</div><section className="font-preview" aria-label={t('Contoh tampilan teks')}><span>{t('Contoh label')}</span><h3>{t('Contoh judul')}</h3><p>{t('Membaca informasi dan menyelesaikan pekerjaan dengan nyaman.')}</p></section></fieldset>}
 <span className="sr-only" role="status">{busy?t('Menyimpan'):''}</span>{error&&<span role="alert" className="preference-error">{error}</span>}</div>;
}
