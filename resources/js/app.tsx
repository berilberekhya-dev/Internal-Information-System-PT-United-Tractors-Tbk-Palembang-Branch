import ActionDialogs from './components/ActionDialogs';
import {installNavigationGuard} from './lib/navigation-guard';
installNavigationGuard();
import '../css/app.css';
import {installAdaptiveViewport} from './lib/adaptive-viewport';
installAdaptiveViewport();
import {installHistoryGuard} from './lib/history-guard';
installHistoryGuard();
import {createRoot} from 'react-dom/client';
import {createInertiaApp,router,usePage} from '@inertiajs/react';
import {createElement,useLayoutEffect,type ReactNode,type ComponentType} from 'react';
import PosLayout from './layouts/PosLayout';
import WorkspaceLayout from './layouts/WorkspaceLayout';
import PortalEntry,{shouldPlayIntro} from './components/PortalEntry';
import PageRenderBoundary from './components/PageRenderBoundary';
import FlashNotice from './components/FlashNotice';
import {PreferencesProvider,usePreferences} from './components/Preferences';
import {t} from './lib/i18n';
import {recordPageLoad} from './lib/page-load-status';
import {retryPage} from './lib/retry-page';
import {installDialogActivation} from './lib/dialog-activation';
installDialogActivation();

// Removes the server boot screen in the same commit as the first page paint (no blank frame).
function BootDone(){useLayoutEffect(()=>{document.getElementById('portal-boot-status')?.remove();},[]);return null;}

type PageComponent=ComponentType<Record<string,unknown>> & {layout?:(page:ReactNode)=>ReactNode};
const pages=import.meta.glob<{default:PageComponent}>('./pages/**/*.tsx');
const resolvedPages=new Map<string,PageComponent>();
let recovery:{component:string;url:string}|null=null;
try{recovery=JSON.parse(document.getElementById('portal-recovery-module')?.textContent??'null');}catch{/* The regular loader remains available. */}
// DEC-069 P3.3: navigation links prefetch on hover/press; any change drops the prefetch cache so no page shows stale data.
router.on('finish',({detail:{visit}})=>{if(visit.method!=='get'&&visit.completed)router.flushAll();});
createInertiaApp({title:title=>title+', Portal UT Palembang',resolve:async name=>{
 const cached=resolvedPages.get(name);if(cached){recordPageLoad(name,false);return cached;}
 let Original:PageComponent;let loadFailed=false;
 try{const url=recovery?.component===name?new URL(recovery.url,location.origin):null;Original=(url&&url.origin===location.origin&&/^\/build\/assets\/[\w-]+\.js$/.test(url.pathname)?await import(/* @vite-ignore */url.href):await pages['./pages/'+name+'.tsx']()).default;}catch{loadFailed=true;Original=()=> <main className="journey-form" style={{padding:'48px 24px'}}><section className="panel panel-body stack" role="alert"><h1>{t('Halaman belum dapat dimuat')}</h1><p>{t('Periksa koneksi, lalu coba lagi. Draft yang sudah tersimpan tetap dapat dilanjutkan dari beranda.')}</p><button type="button" className="button primary" onClick={retryPage}>{t('Coba lagi')}</button><a href="/beranda" className="button">{t('Ke beranda')}</a></section></main>;}

 recordPageLoad(name,loadFailed);
 const Localized:PageComponent=(props)=>{const {locale}=usePreferences();const url=usePage().url;return <><PageRenderBoundary key={url}>{createElement(Original,{...props,_locale:locale})}</PageRenderBoundary><FlashNotice/></>;};
 if(!loadFailed&&!name.startsWith('Public/')&&!name.startsWith('Dev/')&&name!=='Login'&&name!=='Error'&&name!=='Gate')Localized.layout=(page:ReactNode)=><WorkspaceLayout>{page}</WorkspaceLayout>;
 if(!loadFailed&&name==='Gate')Localized.layout=(page:ReactNode)=><PosLayout>{page}</PosLayout>;
 if(!loadFailed)resolvedPages.set(name,Localized);
 return Localized;
},setup({el,App,props}){
 const initialPage=props.initialPage;
 const userId=(initialPage.props.auth as {user?:{id:number}})?.user?.id??null;
 const playOnLoad=!userId&&!recovery&&initialPage.component==='Public/Landing'&&shouldPlayIntro();
 createRoot(el).render(<PreferencesProvider initial={initialPage.props.preferences} initialUserId={userId}><BootDone/><PortalEntry playOnLoad={playOnLoad}><ActionDialogs><App {...props}/></ActionDialogs></PortalEntry></PreferencesProvider>);
},progress:{color:'#F4C400'}});
