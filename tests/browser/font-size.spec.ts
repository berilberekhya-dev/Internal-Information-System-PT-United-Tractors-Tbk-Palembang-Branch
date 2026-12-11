import {answerDiscard,openSettings} from './helpers/portal-actions';
import path from 'node:path';
import {test,expect,chromium,type Page} from '@playwright/test';
import fs from 'node:fs';
import {chooseLocale} from './helpers/preferences';
const evidenceRoot=process.env.PORTAL_UX_EVIDENCE??'.runtime/prepilot-adm/font-size-evidence';
test.use({trace:'off'});
type Size='small'|'medium'|'large';
const names={small:'Kecil',medium:'Sedang',large:'Besar'};
async function login(page:Page,id='warehouse.demo'){
 await page.goto('/login');await page.getByLabel(/ID pegawai|Employee ID/).fill(id);await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:/^(Masuk|Sign in)$/}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');
}
async function prefs(page:Page,patch:Record<string,string>){
 const token=decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value);
 const data={theme:'light',locale:'id',font_size:'medium',...patch};
 const r=await page.request.patch('/preferences',{data,headers:{Accept:'application/json','X-XSRF-TOKEN':token}});expect(r.status()).toBe(200);return r.json();
}
async function selectSize(page:Page,size:Size){
 const saved=page.waitForResponse(r=>r.url().endsWith('/preferences')&&r.request().method()==='PATCH');
 await page.getByRole('radio',{name:new RegExp('^'+names[size])}).check();expect((await saved).status()).toBe(200);await expect(page.locator('html')).toHaveAttribute('data-font-size',size);
}
async function fits(page:Page){
 const result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:Array.from(document.querySelectorAll<HTMLElement>('main *, .topbar *')).filter(el=>el.getClientRects().length&&el.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(el=>el.tagName+'.'+el.className)}));
 expect(result.scroll,JSON.stringify({url:page.url(),...result})).toBeLessThanOrEqual(result.width+1);
}

test('font controls keyboard exact scaling input floor persistence account isolation and cookie login',async({page,browser})=>{
 await page.goto('/login');await expect(page.locator('html')).toHaveAttribute('data-font-size','medium');await expect(page.getByRole('radio')).toHaveCount(0);
 await login(page);await prefs(page,{});await page.goto('/settings');
 const logo=await page.locator('.sidebar .ut-logo').boundingBox();
 for(const size of ['small','medium','large'] as Size[]){
  if(size!=='medium')await selectSize(page,size);else{const small=page.getByRole('radio',{name:/^Kecil/});await small.focus();const saved=page.waitForResponse(r=>r.url().endsWith('/preferences')&&r.request().method()==='PATCH');await page.keyboard.press('ArrowRight');await saved;await expect(page.getByRole('radio',{name:/^Sedang/})).toBeChecked();}
  await expect.poll(()=>page.locator('.font-preview p').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeCloseTo({small:12.6,medium:14,large:16.8}[size],1);
  await expect.poll(()=>page.locator('.font-preview>span').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeCloseTo(size==='large'?14.4:12,1);
  for(const select of await page.locator('select').all())expect(await select.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  expect((await page.locator('.sidebar .ut-logo').boundingBox())!.width).toBe(logo!.width);await fits(page);
 }
 await page.reload();await expect(page.getByRole('radio',{name:/^Besar/})).toBeChecked();
 const html=await(await page.request.get('/settings')).text();expect(html).toContain('data-font-size="large"');
 const second=await browser.newPage();await login(second);await expect(second.locator('html')).toHaveAttribute('data-font-size','large');await second.close();
 await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.waitForURL('**/login');await expect(page.locator('html')).toHaveAttribute('data-font-size','large');await expect(page.getByRole('radio')).toHaveCount(0);
 const cleanOther=await browser.newPage();await login(cleanOther,'cashier.demo');await prefs(cleanOther,{});await cleanOther.close();await login(page,'cashier.demo');await expect(page.locator('html')).toHaveAttribute('data-font-size','medium');
});

test('rapid size saves remain ordered and failed save rolls back all controls',async({page})=>{
 await login(page,'it_officer.demo');await prefs(page,{});await page.goto('/settings');const sent:string[]=[];
 await page.route('**/preferences',async route=>{sent.push(route.request().postDataJSON().font_size);await new Promise(r=>setTimeout(r,150));await route.continue();});
 await page.getByRole('radio',{name:/^Besar/}).check();await page.getByRole('radio',{name:/^Kecil/}).check();await page.getByRole('radio',{name:/^Sedang/}).check();
 await expect.poll(()=>sent.length).toBe(3);await expect(page.getByRole('status')).not.toHaveText('Menyimpan');await page.reload();await expect(page.locator('html')).toHaveAttribute('data-font-size','medium');expect(sent).toEqual(['large','small','medium']);await page.unroute('**/preferences');
 // The failed save rolls the radio back at once, so click() is used here: check() would report that the state did not change.
 await page.route('**/preferences',route=>route.abort());await page.getByRole('radio',{name:/^Besar/}).click();await expect(page.getByRole('alert')).toContainText('Pengaturan belum tersimpan');await expect(page.getByRole('radio',{name:/^Sedang/})).toBeChecked();await expect(page.locator('html')).toHaveAttribute('data-font-size','medium');await page.unroute('**/preferences');
 await selectSize(page,'large');await page.reload();await expect(page.locator('html')).toHaveAttribute('data-font-size','large');
});

test('queued preferences cannot apply to another account after logout',async({page})=>{
 await login(page,'cashier.demo');await prefs(page,{});await page.goto('/settings');let release!:()=>void;const gate=new Promise<void>(r=>{release=r;});let count=0;
 await page.route('**/preferences',async route=>{count++;const result=await route.fetch();await gate;try{await route.fulfill({response:result});}catch{/* Account transition aborts the old request. */}});
 await page.getByRole('radio',{name:/^Besar/}).check();await page.getByRole('radio',{name:/^Kecil/}).check();await expect.poll(()=>count).toBe(1);
 await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.waitForURL('**/login');release();await page.unroute('**/preferences');
 await login(page,'ga_maintenance.demo');await expect(page.locator('html')).toHaveAttribute('data-font-size','medium');expect(count).toBe(1);
});

test('all page families reflow for three sizes both themes locales widths and short landscape',async({page})=>{
 test.setTimeout(1200000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await login(page,'superadmin.prepilot');let checks=0;
 // Record ids differ per disposable database: open the first real report instead of a fixed id.
 await page.goto('/feedback');const feedbackDetail=await page.locator('a[href^="/feedback/"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')??'').find(h=>/^\/feedback\/\d+$/.test(h)));expect(feedbackDetail,'a feedback report exists').toBeTruthy();
 const paths=['/home','/services','/vehicles','/cases/create?kind=it','/assets?scope=manage','/stocktakes','/stocktakes/1','/information','/showcase','/showcase/create','/feedback','/feedback/create',feedbackDetail,'/profile','/admin/users','/admin/vehicles','/admin/data-readiness','/settings','/letters','/notification-center','/admin/gate','/admin/email-deliveries','/gate'];
 for(const font_size of ['small','medium','large'])for(const theme of ['light','dark'])for(const locale of ['id','en']){
  console.log('Layout matrix',font_size,theme,locale);await prefs(page,{font_size,theme,locale});
  for(const path of paths){const response=await page.goto(path);expect(response?.status(),path).toBe(200);await page.locator('main h1').first().waitFor();await expect(page.locator('html')).toHaveAttribute('data-font-size',font_size);await expect(page.getByRole('heading',{name:/^(Akses dibatasi|Access restricted|Halaman tidak ditemukan|Page not found)$/})).toHaveCount(0);
   for(const width of [320,390,600,759,760,820,1023,1024,1366,1920]){await page.setViewportSize({width,height:width===820?450:844});await fits(page);checks++;}
   for(const input of await page.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea,select').all()){if(await input.isVisible())expect(await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);}
  }
 }
 await prefs(page,{});await page.goto('/home');await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.waitForURL('**/login');await login(page,'adh.demo');
 for(const font_size of ['small','medium','large']){await prefs(page,{font_size});for(const path of ['/adm/dashboard','/departments/ADM','/cases/1','/vehicle-requests/1','/vehicles/10/request']){const response=await page.goto(path);expect(response?.status(),path).toBe(200);await page.locator('main h1').first().waitFor();for(const width of [320,390,600,759,760,820,1023,1024,1366,1920]){await page.setViewportSize({width,height:width===820?450:844});await fits(page);checks++;}}}
 await page.setViewportSize({width:390,height:844});await page.goto('/home');await page.getByRole('button',{name:'Buka notifikasi',exact:true}).click();await page.locator('dialog .notification-card').first().waitFor();await fits(page);const box=(await page.locator('dialog[open]').boundingBox())!;expect(box.height).toBeGreaterThan(200);expect(box.width).toBeLessThanOrEqual(366);await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();
 const evidence=process.env.PORTAL_UX_EVIDENCE??'.runtime/prepilot-adm/font-size-evidence';fs.mkdirSync(evidence,{recursive:true});fs.writeFileSync(evidence+'/layout-'+(process.env.PORTAL_BROWSER_ENGINE??'chromium')+'.json',JSON.stringify({checks,paths:paths.length+5,sizes:3,themes:2,locales:2,page_errors:errors}));expect(errors).toEqual([]);
});

test('large text retains modal focus drawer scroll and text enlargement 200 percent',async({page})=>{
 await login(page,'it_officer.demo');await prefs(page,{font_size:'large'});await page.goto('/home');await page.setViewportSize({width:320,height:640});
 await page.locator('.header-identity strong').evaluate(el=>{el.textContent='NamaPenggunaTanpaSpasi'.repeat(5);});await page.locator('.header-identity small').evaluate(el=>{el.textContent='Departemen panjang · Jabatan dengan penjelasan yang sangat panjang';});await fits(page);await expect.poll(async()=>Math.abs(await page.locator('.topbar').evaluate(el=>el.getBoundingClientRect().height)-await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-offset'))))).toBeLessThan(1);
 await page.getByRole('button',{name:'Buka navigasi',exact:true}).click();await expect(page.locator('.sidebar.open')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('.nav-backdrop')).toHaveCount(0);
 await page.getByRole('button',{name:'Buka notifikasi',exact:true}).click();await page.locator('dialog .notification-card').first().waitFor();await fits(page);await page.keyboard.press('Tab');expect(await page.evaluate(()=>Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Buka notifikasi',exact:true})).toBeFocused();
 await page.setViewportSize({width:1366,height:900});await page.goto('/settings');await page.locator('.font-preview p').waitFor();
 await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});await fits(page);
 const actual=await page.evaluate(()=>({innerWidth,outerWidth,rootFont:getComputedStyle(document.documentElement).fontSize,previewFont:getComputedStyle(document.querySelector('.font-preview p')!).fontSize}));expect(parseFloat(actual.rootFont)).toBe(32);expect(parseFloat(actual.previewFont)).toBeCloseTo(33.6,1);
 fs.mkdirSync(evidenceRoot,{recursive:true});fs.writeFileSync(evidenceRoot+'/zoom-'+(process.env.PORTAL_BROWSER_ENGINE??'chromium')+'.json',JSON.stringify({mode:'200% text enlargement through root font, not native browser zoom',observed:actual,physical:false}));
 await page.evaluate(()=>{document.documentElement.style.removeProperty('font-size');});

});


test('saved form draft resumes after changing font size and unsaved navigation remains guarded',async({page})=>{
 await login(page);await prefs(page,{});await page.goto('/vehicles/10/request');const purpose='Ukuran teks QA '+Date.now();await page.getByLabel('Tujuan pemakaian').fill(purpose);await page.getByLabel('Kilometer saat pemeriksaan',{exact:true}).fill('2450');
 await expect.poll(async()=>((await(await page.request.get('/drafts')).json()).items as {payload:{purpose?:string}}[]).some(d=>d.payload.purpose===purpose)).toBe(true);
 await openSettings(page);await page.waitForURL('**/settings');await selectSize(page,'large');await page.locator('.nav-link[href="/home"]:visible').click();await page.waitForURL('**/home');await page.locator('.draft-row').filter({hasText:purpose}).getByRole('link').click();await expect(page.getByLabel('Tujuan pemakaian')).toHaveValue(purpose);await expect(page.getByLabel('Kilometer saat pemeriksaan',{exact:true})).toHaveValue('2450');
 await page.route('**/drafts/**',r=>r.abort());await page.getByLabel('Tujuan pemakaian').fill(purpose+' offline');await expect(page.locator('.draft-status')).toContainText('Belum tersimpan');await openSettings(page);await answerDiscard(page,false);await expect(page.getByLabel('Tujuan pemakaian')).toHaveValue(purpose+' offline');await expect(page.locator('html')).toHaveAttribute('data-font-size','large');
 await page.unroute('**/drafts/**');const owned=(await(await page.request.get('/drafts')).json()).items.find((d:{id:number;revision:number;payload:{purpose:string}})=>d.payload.purpose===purpose);if(owned){const token=decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value);expect((await page.request.delete('/drafts/'+owned.id,{data:{revision:owned.revision},headers:{'X-XSRF-TOKEN':token,Accept:'application/json'}})).ok()).toBe(true);}
});


test('native Chromium zoom 200 percent reflows the portal without CSS zoom',async()=>{
 test.skip(process.env.PORTAL_BROWSER_ENGINE==='webkit','Native Chrome profile zoom is Chromium-specific; WebKit text enlargement is tested separately.');
 const directory=path.resolve('.runtime/font-native-zoom-test-'+Date.now());fs.mkdirSync(path.join(directory,'Default'),{recursive:true});const level=Math.log(2)/Math.log(1.2);
 // Chromium stores default zoom levels by storage-partition key; this fresh profile is QA-only.
 fs.writeFileSync(path.join(directory,'Default/Preferences'),JSON.stringify({partition:{default_zoom_level:{x:level,'0':level}}}));
 const context=await chromium.launchPersistentContext(directory,{headless:true,viewport:null,executablePath:process.env.PORTAL_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--window-size=1366,900']});
 try{const page=context.pages()[0];await login(page,'it_officer.demo');await prefs(page,{font_size:'large'});await page.goto('/settings');await page.getByRole('group',{name:'Ukuran teks'}).waitFor();
 const zoom=await page.evaluate(()=>({innerWidth,outerWidth,dpr:devicePixelRatio,visualScale:visualViewport?.scale,rootFont:getComputedStyle(document.documentElement).fontSize}));expect(zoom.dpr).toBeCloseTo(2,1);expect(zoom.innerWidth).toBeLessThan(zoom.outerWidth*.55);expect(zoom.visualScale).toBe(1);expect(zoom.rootFont).toBe('16px');await fits(page);
 await page.goto('/home');await page.getByRole('button',{name:'Buka notifikasi',exact:true}).click();await page.locator('dialog .notification-card').first().waitFor();await fits(page);await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();fs.writeFileSync(evidenceRoot+'/native-chromium-zoom.json',JSON.stringify({zoom,physical:false,css_zoom_used:false}));
 }finally{await context.close();}
});
