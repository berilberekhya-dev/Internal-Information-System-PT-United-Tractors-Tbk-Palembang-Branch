import NavigationGroup from './NavigationGroup';
import {portalNavigation,type PortalLink} from '../lib/portal-navigation';
import {trackReturnContext,rememberReturn,returnContext} from '../lib/return-context';
import {useState,useEffect,useCallback,useRef,type ReactNode} from 'react';
import {NotificationContext as NotifContext} from '../lib/notification-context';
import {Link,usePage,router} from '@inertiajs/react';
import {flushSync} from 'react-dom';
import {LayoutGrid,CarFront,ClipboardList,Laptop,CalendarCheck,Headphones,ChartNoAxesCombined,Bell,LogOut,Menu,X,ShieldCheck,Users,Settings2,CalendarDays,ChevronRight,Mail,Grid2X2,Award,UserRound} from 'lucide-react';
import {Modal,Empty} from './UI';
import NotificationFeed from './NotificationFeed';
import PageSkeleton from './PageSkeleton';
import {useNotificationWatch} from '../lib/notification-watch';
import {usePreferences} from './Preferences';
import BrandLogo from './BrandLogo';
import {useHeaderGeometry} from '../lib/adaptive-viewport';
import {date,initials} from '../lib/display';
import {pageLoadFailed} from '../lib/page-load-status';
import {t,notificationText} from '../lib/i18n';
import type {SharedProps,Notification} from '../types';
export async function postJson(url:string,data:unknown={}){router.flushAll();const token=document.cookie.split('; ').find(row=>row.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=')??'';const r=await fetch(url,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json','X-XSRF-TOKEN':decodeURIComponent(token)},body:JSON.stringify(data)});if(!r.ok)throw Error(t('Tindakan belum berhasil. Muat ulang dan coba lagi.'));return r.json();}
export default function Layout({children}:{children:ReactNode}){
 const {locale}=usePreferences();const {auth,flash,notification_count}=usePage<SharedProps>().props;const user=auth.user!,pageUrl=usePage().url;
 const [pending,setPending]=useState<{href:string;slow:boolean;offset:number}|null>(null);const current=pending?.href??pageUrl;
 const [navOpen,setNavOpen]=useState(false),[preview,setPreview]=useState(false),[items,setItems]=useState<Notification[]>([]),[count,setCount]=useState(notification_count),[failed,setFailed]=useState(false),[loading,setLoading]=useState(true),[readError,setReadError]=useState<Notification|null>(null);
 const [compact,setCompact]=useState(()=>matchMedia('(max-width:759.98px)').matches),[accountOpen,setAccountOpen]=useState(false);
 const [desktop,setDesktop]=useState(()=>matchMedia('(min-width:1024px)').matches);
 const [collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('ut-sidebar:'+user.id)==='hidden';}catch{return false;}});
 const menuTrigger=useRef<HTMLElement|null>(null),sidebar=useRef<HTMLElement>(null),headerToggle=useRef<HTMLButtonElement>(null),sidebarToggle=useRef<HTMLButtonElement>(null),moveFocus=useRef(false);
 const visible=desktop?!collapsed:navOpen;
 const header=useRef<HTMLElement>(null);useHeaderGeometry(header);
 const closeNav=()=>setNavOpen(false);
 const toggleNav=(trigger:HTMLElement)=>{menuTrigger.current=trigger;if(desktop){const next=!collapsed;moveFocus.current=true;setCollapsed(next);try{localStorage.setItem('ut-sidebar:'+user.id,next?'hidden':'open');}catch{/* browser storage is optional */}}else setNavOpen(v=>!v);};
 useEffect(()=>{if(!desktop||!moveFocus.current)return;moveFocus.current=false;const frame=requestAnimationFrame(()=>{(collapsed?headerToggle:sidebarToggle).current?.focus();});return()=>cancelAnimationFrame(frame);},[desktop,collapsed]);
 useEffect(()=>{const mq=matchMedia('(min-width:1024px)');const change=()=>{setDesktop(mq.matches);setNavOpen(false);};mq.addEventListener('change',change);change();return()=>mq.removeEventListener('change',change);},[]);
 useEffect(()=>{
  if(desktop||!navOpen)return;
  const trigger=menuTrigger.current,oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';sidebar.current?.querySelector<HTMLButtonElement>('button')?.focus();
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setNavOpen(false);}if(e.key==='Tab'){const nodes=Array.from(sidebar.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')??[]).filter(el=>el.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}};
  document.addEventListener('keydown',key);return()=>{document.body.style.overflow=oldOverflow;document.removeEventListener('keydown',key);requestAnimationFrame(()=>{if(trigger?.isConnected&&!trigger.closest('[inert]'))trigger.focus();else headerToggle.current?.focus();});};
 },[desktop,navOpen]);

 useEffect(()=>{const mq=matchMedia('(max-width:759.98px)');const change=()=>setCompact(mq.matches);mq.addEventListener('change',change);change();return()=>mq.removeEventListener('change',change);},[]);
 const lastVisit=useRef({href:'',method:'get',scroll:0}),pendingNotification=useRef<Notification|null>(null);
 const [navigationError,setNavigationError]=useState<{href?:string;notification?:Notification;scroll:number}|null>(null);
 useEffect(()=>{
  const before=router.on('before',event=>{lastVisit.current={href:event.detail.visit.url.href,method:event.detail.visit.method,scroll:window.scrollY};if(pendingNotification.current&&new URL(pendingNotification.current.payload.href,location.origin).href!==event.detail.visit.url.href)pendingNotification.current=null;});
  const network=router.on('networkError',()=>{setNavigationError({href:lastVisit.current.method==='get'?lastVisit.current.href:undefined,notification:pendingNotification.current??undefined,scroll:lastVisit.current.scroll});return false;});
  const success=router.on('success',()=>setNavigationError(null));
  return()=>{before();network();success();};
 },[]);

 // DEC-066: a page visit moves the active menu at once; after 300 ms the content area shows the
 // destination's shape. The old page stays mounted (hidden) so a failed visit keeps its state.
 useEffect(()=>{
  let timer=0,active='';
  const release=()=>{const main=document.getElementById('main-content');if(main)main.style.minHeight='';};
  const offStart=router.on('start',({detail:{visit}})=>{
   if(visit.method!=='get'||visit.async||visit.prefetch||visit.only.length||visit.url.pathname===location.pathname)return;
   window.clearTimeout(timer);active=visit.id;
   setPending({href:visit.url.pathname+visit.url.search,slow:false,offset:0});
   timer=window.setTimeout(()=>{
    // The scroll position stays put because history saves it for Back: hold main's height and draw the skeleton in view.
    const main=document.getElementById('main-content');if(!main)return;
    const header=Math.max(0,document.querySelector('.topbar')?.getBoundingClientRect().bottom??0);
    main.style.minHeight=main.offsetHeight+'px';
    setPending(p=>p&&{...p,slow:true,offset:Math.max(0,Math.round(header-main.getBoundingClientRect().top))});
   },300);
  });
  const offFinish=router.on('finish',({detail:{visit}})=>{
   if(visit.id!==active)return;
   window.clearTimeout(timer);active='';setPending(null);
   // Keep the height until after the frame where a visit's onSuccess restores its scroll (Back to list), or the browser clamps it to 0.
   requestAnimationFrame(()=>requestAnimationFrame(release));
  });
  return()=>{offStart();offFinish();window.clearTimeout(timer);release();};
 },[]);

 // A fast retry can navigate before Inertia's debounced scroll save runs.
 // Keep this recovery position in the original history entry until Back renders it.
 useEffect(()=>{
  const saved=router.restore('portal:recovery-scroll') as {href:string;top:number;left:number}|null|undefined;
  if(!saved||saved.href!==location.href)return;
  let frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
   window.scrollTo(saved.left,saved.top);router.remember(null,'portal:recovery-scroll');
  });});
  return()=>cancelAnimationFrame(frame);
 },[pageUrl]);
 const refresh=useCallback(async()=>{try{const r=await fetch('/notifications?per_page=10',{headers:{Accept:'application/json'}});if(!r.ok)throw Error();const data=await r.json();setItems(data.items);setCount(data.count);setFailed(false);}catch{setFailed(true);}finally{setLoading(false);}},[]);
 const read=useCallback(async(n:Notification)=>{await postJson('/notifications/'+n.id+'/read');await refresh();},[refresh]);
 const open=(n:Notification)=>{rememberReturn(user.id,n.payload.href,location.pathname==='/notification-center'?location.href:'/notification-center',true);pendingNotification.current=n;router.visit(/^\/(vehicle-requests|cases|st\/tasks|feedback)\/\d+$/.test(n.payload.href)?n.payload.href+'#next':n.payload.href,{onBefore:()=>{setPreview(false);return true;},onSuccess:page=>{pendingNotification.current=null;if(page.component!=='Error'&&page.component!=='Login'&&!pageLoadFailed(page.component)&&new URL(page.url,location.origin).pathname===new URL(n.payload.href,location.origin).pathname&&(page.props.auth as SharedProps['auth']|undefined)?.user?.id===user.id)void read(n).catch(()=>{setReadError(n);});}});};
 useEffect(()=>{void refresh();const id=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},15000);const listener=()=>{if(document.visibilityState==='visible')void refresh();};document.addEventListener('visibilitychange',listener);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',listener);};},[refresh]);
 const [arrivals,setArrivals]=useState<Notification[]>([]);
 useNotificationWatch(user.id,n=>{setArrivals(list=>[n,...list].slice(0,3));void refresh();},open);
 useEffect(()=>{if(!arrivals.length)return;const timer=setTimeout(()=>setArrivals([]),8000);return()=>clearTimeout(timer);},[arrivals]);
 const {primary,utility,groups}=portalNavigation(user,user.can_approve_vehicles);
 useEffect(()=>trackReturnContext(user.id),[user.id]);
 const caseRecord=usePage().props.record as {kind?:string;reporter_id?:number}|undefined;
 const active=(href:string)=>{const a=new URL(href,location.origin),b=new URL(current,location.origin);if(a.pathname==='/st/tasks')return b.pathname.startsWith('/st/tasks');if(a.pathname==='/st/mine')return b.pathname.startsWith('/st/mine')||b.pathname==='/st/new';if(a.pathname==='/feedback')return b.pathname.startsWith('/feedback');if(a.pathname==='/showcase')return b.pathname.startsWith('/showcase');if(a.pathname==='/vehicles')return b.pathname.startsWith('/vehicle')&&Array.from(a.searchParams).every(([k,v])=>b.searchParams.get(k)===v);if(a.pathname==='/cases'){if(b.pathname.startsWith('/cases/')){const kind=b.searchParams.get('kind')??caseRecord?.kind??'finding',scope=b.searchParams.get('scope')??(caseRecord?.reporter_id===user.id||b.pathname==='/cases/create'?'mine':user.is_head?'all':'team');return a.searchParams.get('kind')===kind&&a.searchParams.get('scope')===scope;}if(b.pathname!==a.pathname)return false;return Array.from(a.searchParams).every(([k,v])=>b.searchParams.get(k)===v);}return b.pathname===a.pathname&&Array.from(a.searchParams).every(([k,v])=>b.searchParams.get(k)===v);};
 const activeHref=[...primary,...groups.flatMap(group=>group.links),...utility].filter(link=>active(link.href)).sort((a,b)=>Array.from(new URL(b.href,location.origin).searchParams).length-Array.from(new URL(a.href,location.origin).searchParams).length)[0]?.href;
 const isActive=(href:string)=>href===activeHref;
 const navigation=(links:PortalLink[])=>links.map(({href,name,icon:Icon})=><Link href={href} key={href} prefetch={['hover','click']} aria-current={isActive(href)?'page':undefined} onClick={()=>setNavOpen(false)} className={'nav-link '+(isActive(href)?'active':'')}><Icon size={19}/><span>{t(name)}</span>{isActive(href)&&<span className="nav-active-dot"/>}</Link>);
 const showNotifications=()=>{setPreview(true);setLoading(true);void refresh();};
 const identity=<><span className="avatar">{initials(user.name)}</span><span className="header-identity"><strong>{user.name}</strong><small>{user.department??t('Cabang')} · <b>{user.role_name}</b></small></span></>;
 return <NotifContext.Provider value={{items,count,refresh,read,open,failed}}><div className={'app-shell '+(desktop&&collapsed?'sidebar-hidden':'')}><a className="skip-link" href="#main-content">{t('Lewati ke konten')}</a>
 <aside id="portal-sidebar" ref={sidebar} inert={!visible} className={'sidebar '+(visible?'open':'')} aria-label={t('Navigasi utama')}><div className="brand"><div><BrandLogo/><small className="branch-caption">{t('Cabang Palembang')}</small></div>{visible&&<button ref={sidebarToggle} className="icon-button sidebar-toggle sidebar-brand-toggle" aria-controls="portal-sidebar" aria-expanded={visible} onClick={e=>desktop?toggleNav(e.currentTarget):closeNav()} aria-label={t(desktop?'Sembunyikan navigasi':'Tutup navigasi')}>{desktop?<Menu/>:<X/>}</button>}</div>
 <nav>{navigation(primary)}{groups.filter(g=>g.id!=='account').map(g=><NavigationGroup key={user.id+g.id} id={g.id} name={g.name} userId={user.id} active={g.links.some(l=>isActive(l.href))}>{navigation(g.links)}</NavigationGroup>)}<div className="nav-utility">{navigation(utility)}{groups.filter(g=>g.id==='account').map(g=><NavigationGroup key={user.id+g.id} id={g.id} name={g.name} userId={user.id} active={g.links.some(l=>active(l.href))}>{navigation(g.links)}</NavigationGroup>)}</div></nav>
 <div className="sidebar-bottom"><button className="logout" onClick={()=>router.post('/logout')}><LogOut size={16}/>{locale==='en'?t('Keluar akun'):t('Keluar')}</button></div></aside>
 {navOpen&&<button className="nav-backdrop" onClick={()=>setNavOpen(false)} aria-label={t('Tutup navigasi')}/>}
 <div className="main-shell" inert={!desktop&&navOpen}><header ref={header} className="topbar"><div className="topbar-left">{!visible&&<><button ref={headerToggle} className="icon-button sidebar-toggle" aria-controls="portal-sidebar" aria-expanded={false} aria-label={t('Buka navigasi')} onClick={e=>toggleNav(e.currentTarget)}><Menu/></button><BrandLogo variant={compact?'mark':'full'}/></>}</div><div className="topbar-right">{!compact&&<button className="icon-button notification-toggle" aria-label={t('Buka notifikasi')} onClick={showNotifications}><Bell size={20}/>{count>0&&<span>{count>9?'9+':count}</span>}</button>}{compact?<button type="button" className="header-user account-toggle" aria-haspopup="dialog" aria-expanded={accountOpen} aria-label={t('Akun')+': '+user.name+' · '+(user.department??t('Cabang'))+' · '+user.role_name} onClick={()=>setAccountOpen(true)}>{identity}</button>:<Link href="/profile" className="header-user" aria-label={t('Profil')+': '+user.name+' · '+(user.department??t('Cabang'))+' · '+user.role_name}>{identity}</Link>}</div></header>
 <main id="main-content" tabIndex={-1} className={pending?.slow?'is-navigating':undefined} aria-busy={pending?.slow||undefined}>{pending?.slow&&<PageSkeleton href={pending.href} offset={pending.offset}/>}{navigationError&&<div className="toast warning navigation-error" role="alert"><span>{navigationError.href?t('Halaman belum terbuka. Periksa koneksi lalu coba lagi.'):t('Tindakan belum dapat dikonfirmasi. Periksa koneksi dan coba lagi dari halaman ini.')}</span>{navigationError.href&&<button className="button" onClick={()=>{const retry=navigationError;router.remember({href:location.href,top:retry.scroll,left:window.scrollX},"portal:recovery-scroll");flushSync(()=>setNavigationError(null));window.scrollTo(0,retry.scroll);if(retry.notification)open(retry.notification);else router.visit(retry.href!);}}>{t('Coba lagi')}</button>}<button className="button" onClick={()=>setNavigationError(null)}>{t('Tutup')}</button></div>}{flash.success&&<div className="toast success" role="status">{flash.success}</div>}{flash.warning&&<div className="toast warning" role="alert">{flash.warning}</div>}{readError&&<div className="inline-warning" role="status">{t('Halaman terbuka, tetapi status dibaca belum tersimpan.')}<button className="button" onClick={()=>void read(readError).then(()=>setReadError(null)).catch(()=>{})}>{t('Coba lagi')}</button><button className="text-button" onClick={()=>setReadError(null)}>{t('Tutup')}</button></div>}{arrivals.length>0&&<aside className="notification-arrivals" aria-live="polite" aria-label={t('Notifikasi baru')}><NotificationFeed items={arrivals} onOpen={n=>{setArrivals([]);open(n);}}/><button className="text-button" onClick={()=>setArrivals([])}>{t('Tutup')}</button></aside>}{children}</main></div>
 <nav className="mobile-bottom-nav" inert={!desktop&&navOpen} aria-label={t('Navigasi mobile')}><Link prefetch="click" href="/home" aria-current={current==='/home'?'page':undefined}><LayoutGrid size={21}/>{t('Beranda')}</Link><Link prefetch="click" href="/services" aria-current={current==='/services'?'page':undefined}><Grid2X2 size={21}/>{t('Layanan')}</Link><button aria-label={t('Buka notifikasi')} onClick={showNotifications}><Bell size={21}/>{t('Notifikasi')}{count>0&&<span className="mobile-unread">{count}</span>}</button><button aria-controls="portal-sidebar" aria-expanded={navOpen} onClick={e=>toggleNav(e.currentTarget)}><Menu size={21}/>{t('Menu')}</button></nav></div>
 <Modal open={accountOpen} onClose={()=>setAccountOpen(false)} title={t('Akun')} footer={<div className="account-links"><Link href="/settings" className="button primary" onClick={()=>setAccountOpen(false)}><Settings2 size={18}/>{t('Personalisasi')}</Link><Link href="/profile" className="button" onClick={()=>setAccountOpen(false)}>{t('Lihat profil')}<ChevronRight size={16}/></Link></div>}>
 {accountOpen&&<div className="account-panel"><div className="account-identity"><span className="avatar">{initials(user.name)}</span><div><strong>{user.name}</strong><p>{user.department??t('Cabang')} · <b>{user.role_name}</b></p></div></div></div>}
 </Modal>
 <Modal open={preview} onClose={()=>setPreview(false)} title={t('Notifikasi')} footer={<Link href="/notification-center" className="text-link" onClick={()=>setPreview(false)}>{t('Buka pusat notifikasi')}<ChevronRight size={16}/></Link>}>
 {loading&&<p role="status" className="sr-only">{t('Memuat notifikasi…')}</p>}{loading&&!items.length&&!failed&&<div className="skeleton-surface skeleton-list notification-skeleton" aria-hidden="true">{[0,1,2].map(i=><div className="skeleton-row" key={i}><i className="skeleton"/><i className="skeleton"/></div>)}</div>}{failed&&<p className="inline-warning" role="alert">{t('Notifikasi belum dapat diperbarui.')}<button className="text-button" onClick={()=>void refresh()}>{t('Coba lagi')}</button></p>}
 {items.length?<NotificationFeed items={items} onOpen={open}/>:!loading&&!failed&&<Empty title={t('Belum ada pemberitahuan')} body={t('Pemberitahuan baru akan muncul di sini.')}/>}
 </Modal></NotifContext.Provider>;
}

