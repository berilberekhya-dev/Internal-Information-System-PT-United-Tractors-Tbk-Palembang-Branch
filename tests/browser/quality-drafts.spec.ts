import {answerDiscard,openSettings} from './helpers/portal-actions';
import {cleanOwnedDrafts} from './helpers/owned-drafts';
cleanOwnedDrafts();
import {chooseLocale,chooseTheme} from './helpers/preferences';
import {test,expect,type Page} from '@playwright/test';import fs from 'node:fs';
const password=process.env.DEMO_PASSWORD??fs.readFileSync('.env','utf8').match(/^DEMO_PASSWORD=(.+)$/m)?.[1].replace(/^["']|["']$/g,'');if(!password)throw Error('Local fixture password required.');const evidence='storage/app/demo-evidence.jpg';
async function login(page:Page,role='warehouse'){await page.goto('/login');await chooseLocale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(role+'.demo');await page.getByLabel('Password',{exact:true}).fill(password!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');}
async function headers(page:Page){return {'X-XSRF-TOKEN':decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value),Accept:'application/json'};}
async function items(page:Page){return (await(await page.request.get('/drafts')).json()).items as {id:number;revision:number;payload:Record<string,string>;resume_url:string;photos:{id:number}[]}[];}
async function draftFor(page:Page,title:string){await expect.poll(async()=>!!(await items(page)).find(d=>d.payload.title===title)).toBe(true);return (await items(page)).find(d=>d.payload.title===title)!;}
async function remove(page:Page,id:number){for(let attempt=0;attempt<4;attempt++){const d=(await items(page)).find(d=>d.id===id);if(!d)return;const r=await page.request.delete('/drafts/'+id,{headers:await headers(page),data:{revision:d.revision}});if(r.status()===409)continue;expect(r.ok()).toBe(true);return;}throw Error('Test cleanup conflicted repeatedly');}
test('server draft and original photo resume after browser context closure',async({browser})=>{const ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await ctx.newPage();await login(page);await page.goto('/cases/create?kind=finding');const title='UX resume '+Date.now();await page.getByLabel('Judul',{exact:true}).fill(title);await page.getByLabel('Deskripsi',{exact:true}).fill('Catatan sebelum browser ditutup');await page.locator('input[type=file][multiple]').setInputFiles(evidence);await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);const d=await draftFor(page,title);const state=await ctx.storageState();await ctx.close();const resumed=await browser.newContext({storageState:state,viewport:{width:390,height:844}}),next=await resumed.newPage();await next.goto('/home');await next.locator('.draft-row').filter({hasText:title}).getByRole('link').click();await expect(next.getByLabel('Deskripsi',{exact:true})).toHaveValue('Catatan sebelum browser ditutup');await expect(next.locator('.photo-upload .evidence-grid button')).toHaveCount(1);await next.getByRole('button',{name:/Lihat foto/}).click();await expect(next.locator('dialog[open] .photo-viewer')).toBeVisible();await next.keyboard.press('ArrowRight');await next.keyboard.press('Escape');await expect(next.getByRole('button',{name:/Lihat foto/})).toBeFocused();await next.screenshot({path:'work/quality-draft-mobile.png',fullPage:true});await remove(next,d.id);await resumed.close();});
test('two tabs expose revision conflict and can preserve an independent copy',async({page,context})=>{await login(page);await page.goto('/cases/create?kind=finding');const title='UX conflict '+Date.now();await page.getByLabel('Judul',{exact:true}).fill(title);await page.getByLabel('Deskripsi',{exact:true}).fill('Versi awal');await page.locator('input[type=file][multiple]').setInputFiles(evidence);await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);const d=await draftFor(page,title);await page.goto(d.resume_url);const other=await context.newPage();await other.goto(d.resume_url);await page.getByLabel('Deskripsi',{exact:true}).fill('Versi tab pertama');await expect.poll(async()=>(await items(page)).find(v=>v.id===d.id)?.payload.description).toBe('Versi tab pertama');await other.getByLabel('Deskripsi',{exact:true}).fill('Isian tab kedua yang ingin disimpan');await expect(other.getByRole('button',{name:'Simpan salinan',exact:true})).toBeVisible();await other.getByRole('button',{name:'Simpan salinan',exact:true}).click();await expect(other.locator('.draft-status')).toContainText('Salinan draft tersimpan');const copy=(await items(other)).find(v=>v.id!==d.id&&v.payload.description==='Isian tab kedua yang ingin disimpan')!;expect(copy.photos).toHaveLength(1);await page.getByLabel('Deskripsi',{exact:true}).fill('Perubahan baru tab pertama');await expect.poll(async()=>(await items(page)).find(v=>v.id===d.id)?.payload.description).toBe('Perubahan baru tab pertama');const third=await context.newPage();await third.goto(d.resume_url);await page.getByLabel('Deskripsi',{exact:true}).fill('Versi paling baru');await expect.poll(async()=>(await items(page)).find(v=>v.id===d.id)?.payload.description).toBe('Versi paling baru');await third.getByLabel('Deskripsi',{exact:true}).fill('Isian lama');await expect(third.getByRole('button',{name:'Muat versi terbaru'})).toBeVisible();await third.getByRole('button',{name:'Muat versi terbaru'}).click();await expect(third.getByLabel('Deskripsi',{exact:true})).toHaveValue('Versi paling baru');await remove(page,d.id);await remove(other,copy.id);await third.close();await other.close();});
test('offline edits warn before leaving and retry saves without a leave warning',async({page})=>{await login(page);await page.goto('/cases/create?kind=it');const title='UX offline '+Date.now();await page.route('**/drafts',r=>r.abort());await page.getByLabel('Judul',{exact:true}).fill(title);await expect(page.locator('.draft-status')).toContainText('Belum tersimpan');let dialogs=0;page.on('dialog',async d=>{dialogs++;await d.dismiss();});await page.locator('.sidebar').getByRole('link',{name:'Beranda',exact:true}).click();await answerDiscard(page,false);await expect(page.getByLabel('Judul',{exact:true})).toHaveValue(title);expect(dialogs).toBe(0);await page.unroute('**/drafts');await page.getByRole('button',{name:'Coba lagi',exact:true}).click();const d=await draftFor(page,title);await page.locator('.sidebar').getByRole('link',{name:'Beranda',exact:true}).click();await page.waitForURL('**/home');expect(dialogs).toBe(0);await remove(page,d.id);});
test('vehicle resume retains inspection fields but never restores accepted consent',async({page})=>{await login(page);await page.goto('/vehicles/11/request');await page.getByLabel('Tujuan pemakaian').fill('UX consent recovery '+Date.now());await page.getByLabel('Kilometer saat pemeriksaan',{exact:true}).fill('1700');await page.getByRole('button',{name:'Lanjut',exact:true}).click();expect(await page.getByRole('radio').evaluateAll(nodes=>nodes.filter(n=>(n as HTMLInputElement).checked).length)).toBe(0);for(const radio of await page.getByRole('radio',{name:'Baik',exact:true}).all())await radio.check();await page.getByLabel('Waktu istirahat sebelum aktivitas').selectOption('gt6');await page.getByLabel('Kesimpulan kondisi unit').selectOption('fit');await page.locator('input[type=file][multiple]').setInputFiles(evidence);await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);await page.getByRole('button',{name:'Lanjut',exact:true}).click();for(const c of await page.locator('.consent-block input').all())await c.check();await expect(page.locator('.draft-status')).toContainText('Tersimpan');const d=(await items(page)).find(v=>v.payload.purpose.startsWith('UX consent recovery'))!;await page.goto(d.resume_url);await expect(page.locator('.consent-block input:checked')).toHaveCount(0);await page.getByRole('button',{name:'Kembali',exact:true}).click();await expect(page.getByLabel('Kesimpulan kondisi unit')).toHaveValue('fit');await page.getByRole('button',{name:'Kembali',exact:true}).click();await expect(page.getByLabel('Kilometer saat pemeriksaan',{exact:true})).toHaveValue('1700');await remove(page,d.id);});
test('notification destination opens directly even when marking read fails',async({page})=>{await login(page,'adh');const title='UX notification '+Date.now();expect((await page.request.post('/broadcasts',{headers:await headers(page),data:{title,body:'Local UI verification'}})).ok()).toBe(true);await expect.poll(async()=>!!(await(await page.request.get('/notifications')).json()).items.find((n:{payload:{title:string}})=>n.payload.title===title),{timeout:20000}).toBe(true);await page.getByRole('button',{name:'Buka notifikasi',exact:true}).click();await expect(page.getByRole('dialog',{name:'Notifikasi',exact:true}).locator('.notification-card').filter({hasText:title})).toBeVisible();await page.route('**/notifications/*/read',r=>r.abort());await page.getByRole('dialog',{name:'Notifikasi',exact:true}).locator('.notification-card').filter({hasText:title}).click();await expect(page.locator('.inline-warning')).toContainText('Halaman terbuka, tetapi status dibaca belum tersimpan');await expect(page.locator('dialog[open]')).toHaveCount(0);let notice=(await(await page.request.get('/notifications')).json()).items.find((n:{payload:{title:string}})=>n.payload.title===title);expect(notice.read_at).toBeNull();await page.unroute('**/notifications/*/read');await page.getByRole('button',{name:'Buka notifikasi',exact:true}).click();await page.getByRole('dialog',{name:'Notifikasi',exact:true}).locator('.notification-card').filter({hasText:title}).click();await expect.poll(async()=>((await(await page.request.get('/notifications')).json()).items.find((n:{payload:{title:string}})=>n.payload.title===title)?.read_at??null)).not.toBeNull();});
test('step errors focus fields and management forms use full pages with leave recovery',async({page})=>{await login(page,'it_officer');await page.goto('/vehicles/11/request');await page.getByRole('button',{name:'Lanjut',exact:true}).click();await expect(page.getByLabel('Tujuan pemakaian')).toBeFocused();await expect(page.locator('.form-errors a')).toHaveCount(2);await expect(page.getByLabel('Tujuan pemakaian')).toHaveAttribute('aria-invalid','true');await page.goto('/assets?scope=manage');await page.getByRole('button',{name:'Master aset',exact:true}).click();await expect(page.locator('dialog[open]')).toHaveCount(0);await expect(page.locator('.full-page-form h1')).toHaveText('Master aset baru');await page.getByLabel('Nomor aset').fill('UNSAVED-LOCAL-CHECK');await page.getByRole('button',{name:'Kembali ke daftar'}).click();await answerDiscard(page,false);await expect(page.getByLabel('Nomor aset')).toHaveValue('UNSAVED-LOCAL-CHECK');await page.getByRole('button',{name:'Kembali ke daftar'}).click();await answerDiscard(page,true);await expect(page.getByRole('heading',{name:'Kelola aset IT',exact:true})).toBeVisible();});
test('rapid theme choices are serialized and the latest choice survives reload',async({page})=>{await login(page,'mechanic');await page.goto('/settings');if(await page.locator('html').getAttribute('data-theme')==='dark'){const save=page.waitForResponse(r=>r.url().endsWith('/preferences'));await page.getByLabel('Tema tampilan').selectOption('light');await save;}const themes:string[]=[];await page.route('**/preferences',async route=>{themes.push(route.request().postDataJSON().theme);await new Promise(r=>setTimeout(r,120));await route.continue();});for(let i=0;i<7;i++)await page.getByLabel('Tema tampilan').selectOption(i%2===0?'dark':'light');await expect.poll(()=>themes.length).toBe(7);await expect(page.locator('.preference-controls [role=status]')).toBeEmpty();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');expect(themes).toEqual(['dark','light','dark','light','dark','light','dark']);await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');});

test('interrupted photo upload retains preview and retry stores one original photo',async({page})=>{
 await login(page);await page.goto('/cases/create?kind=finding');const title='UX interrupted '+Date.now();
 await page.getByLabel('Judul',{exact:true}).fill(title);const d=await draftFor(page,title);
 await page.route('**/drafts/*/photos',r=>r.abort());
 await page.locator('input[type=file][multiple]').setInputFiles(evidence);
 await expect(page.locator('.draft-status')).toContainText('Belum tersimpan');
 await expect(page.locator('.photo-upload')).toContainText('Coba lagi');
 await page.unroute('**/drafts/*/photos');await page.locator('.photo-upload').getByRole('button',{name:'Coba lagi',exact:true}).click();
 await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);
 await expect.poll(async()=>(await items(page)).find(v=>v.id===d.id)?.photos.length).toBe(1);
 await remove(page,d.id);
});
test('browser Back can be cancelled without losing offline inputs and then accepted',async({page})=>{
 await login(page);await page.locator('.sidebar').getByRole('link',{name:'Layanan',exact:true}).click();await page.waitForURL('**/services');await page.getByRole('link').filter({hasText:'Laporkan temuan'}).click();
 await page.route('**/drafts',r=>r.abort());const title='UX history '+Date.now();await page.getByLabel('Judul',{exact:true}).fill(title);
 await expect(page.locator('.draft-status')).toContainText('Belum tersimpan');
 await page.evaluate(()=>window.history.back());await answerDiscard(page,false);
 await expect(page).toHaveURL(/cases\/create/);await expect(page.getByLabel('Judul',{exact:true})).toHaveValue(title);
 await page.evaluate(()=>window.history.back());await answerDiscard(page,true);await expect(page).toHaveURL(/services/);
});

test('failed page chunk shows a recovery action and reload opens the form',async({page})=>{
 await login(page);let failed=0;await page.route('**/build/assets/CaseCreate-*.js',r=>{failed++;return r.fulfill({status:503,contentType:'text/javascript',headers:{'Cache-Control':'no-store'},body:''});});
 await page.locator('.sidebar').getByRole('link',{name:'Layanan',exact:true}).click();await page.waitForURL('**/services');
 await page.getByRole('link').filter({hasText:'Laporkan temuan'}).click();
 await expect(page.getByRole('heading',{name:'Halaman belum dapat dimuat',exact:true})).toBeVisible();
 expect(failed).toBeGreaterThan(0);
 await page.unroute('**/build/assets/CaseCreate-*.js');await page.getByRole('button',{name:'Coba lagi',exact:true}).click();
 await expect(page.getByLabel('Judul',{exact:true})).toBeVisible();await expect(page).toHaveURL(/_portal_retry=/);
});

test('initial app code failure provides a server-rendered retry without a blank screen',async({page,browser})=>{
 test.setTimeout(90000);await login(page);
 for(const pattern of ['**/build/assets/app-*.js','**/build/assets/portal-shared-*.js']){
  const context=await browser.newContext({storageState:await page.context().storageState(),baseURL:process.env.PORTAL_BASE_URL});const fresh=await context.newPage();let failed=0;const rootErrors:string[]=[];fresh.on('console',message=>{if(/createRoot.*already|already.*createRoot/i.test(message.text()))rootErrors.push(message.text());});
  try{await fresh.route(pattern,r=>{failed++;return r.fulfill({status:503,contentType:'text/javascript',headers:{'Cache-Control':'no-store'},body:''});});await fresh.goto('/home');
   await expect(fresh.locator('#portal-boot-recovery')).toBeVisible({timeout:12000});expect(failed).toBeGreaterThan(0);
   await fresh.unroute(pattern);await fresh.getByRole('button',{name:'Coba lagi',exact:true}).click();
   await expect(fresh.getByRole('heading',{level:1})).toBeVisible();await expect(fresh.locator('#portal-boot-status')).toHaveCount(0);await expect(fresh).toHaveURL(/_portal_retry=/);
   const notifications=await(await fresh.request.get('/notifications')).json();// DEC-067: unread count lives in the header bell (desktop) / bottom nav (phone), not on Beranda.
   if(notifications.count>0)await expect(fresh.locator('.notification-toggle>span,.mobile-unread').filter({visible:true}).first()).toHaveText(new RegExp('^('+notifications.count+'|9\\+)$'));expect(rootErrors).toEqual([]);
  }finally{await context.close();}
 }
});

test('320 CSS-pixel reflow keeps form inputs readable and keyboard focus unobscured',async({page})=>{
 await login(page);await page.setViewportSize({width:320,height:900});await page.goto('/cases/create?kind=it');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByLabel('Judul',{exact:true}).focus();
 for(let step=0;step<7;step++){
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const box=await page.evaluate(()=>{const el=document.activeElement as HTMLElement,r=el.getBoundingClientRect(),header=document.querySelector<HTMLElement>('.topbar')!,nav=document.querySelector<HTMLElement>('.mobile-bottom-nav')!;return {tag:el.tagName,top:r.top,bottom:r.bottom,height:r.height,size:getComputedStyle(el).fontSize,availableTop:getComputedStyle(header).position==='sticky'?header.getBoundingClientRect().bottom:0,availableBottom:getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight};});
  expect(box.top).toBeGreaterThanOrEqual(box.availableTop+4);expect(box.bottom).toBeLessThanOrEqual(box.availableBottom-4);
  if(['INPUT','TEXTAREA','SELECT'].includes(box.tag))expect(parseFloat(box.size)).toBeGreaterThanOrEqual(16);
  await page.keyboard.press('Tab');
 }
});

test('information editing uses a full page and only warns after actual changes',async({page})=>{
 await login(page,'secretary');await page.goto('/information');
 await page.getByRole('button',{name:'Tambah informasi',exact:true}).click();await expect(page.locator('dialog[open]')).toHaveCount(0);
 await expect(page.locator('.full-page-form h1')).toHaveText('Informasi baru');await page.getByRole('button',{name:'Kembali ke daftar'}).click();
 await page.getByRole('button',{name:'Tambah informasi',exact:true}).click();await page.getByLabel('Judul',{exact:true}).fill('UX unsaved information');
 await page.getByRole('button',{name:'Kembali ke daftar'}).click();await answerDiscard(page,false);await expect(page.getByLabel('Judul',{exact:true})).toHaveValue('UX unsaved information');
 await page.getByRole('button',{name:'Kembali ke daftar'}).click();await answerDiscard(page,true);await expect(page.getByRole('heading',{name:'Informasi & pengembangan',exact:true})).toBeVisible();
});

test('returning from a case restores filters and scroll after a failed-navigation retry',async({page})=>{
 await login(page);await page.setViewportSize({width:390,height:844});
 const list='/cases?kind=finding&scope=mine&status=close&q='+encodeURIComponent('Demo E2E');await page.goto(list);
 const link=page.locator('.record-card:visible').first().locator('a.row-link-target');await expect(link).toBeVisible();
 await link.scrollIntoViewIfNeeded();const scroll=await page.evaluate(()=>scrollY);await page.route('**/cases/*?kind=finding&scope=mine',r=>r.abort());
 await link.click();await expect(page.locator('.navigation-error')).toContainText('Halaman belum terbuka');
 await expect(page.getByLabel('Cari laporan')).toHaveValue('Demo E2E');
 await page.unroute('**/cases/*?kind=finding&scope=mine');
 await page.locator('.navigation-error').getByRole('button',{name:'Coba lagi',exact:true}).click();await page.waitForURL(/\/cases\/\d+/);
 await page.getByRole('button',{name:'Kembali ke daftar'}).click();await expect(page).toHaveURL(new RegExp('status=close'));
 await expect(page.getByLabel('Cari laporan')).toHaveValue('Demo E2E');
 await expect.poll(async()=>Math.abs((await page.evaluate(()=>scrollY))-scroll)).toBeLessThan(4);
 await page.getByRole('button',{name:'Filter',exact:true}).click();await expect(page.getByLabel('Filter status laporan',{exact:true})).toHaveValue('close');
});

test('lost submission response retains the form and retry returns one committed case',async({page})=>{
 await login(page);await page.goto('/cases/create?kind=finding');const title='UX response recovery '+Date.now();
 await page.getByLabel('Judul',{exact:true}).fill(title);await page.getByLabel('Deskripsi',{exact:true}).fill('Warehouse walkway lighting requires inspection');
 await page.getByLabel('Tim tujuan').selectOption({label:'General Affairs'});await page.locator('input[type=file][multiple]').setInputFiles(evidence);
 await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);
 let version='';await page.route('**/cases',async route=>{if(route.request().method()==='POST'){const response=await route.fetch();version=(await response.json()).version;await route.abort();}else await route.continue();});
 await page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/}).click();
 await expect(page.locator('.navigation-error')).toContainText('Tindakan belum dapat dikonfirmasi');
 await expect(page.getByLabel('Judul',{exact:true})).toHaveValue(title);await expect(page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/})).toBeEnabled();
 const list=async()=>{const r=await page.request.get('/cases?kind=finding&scope=mine&q='+encodeURIComponent(title),{headers:{'X-Inertia':'true','X-Inertia-Version':version,Accept:'application/json'}});expect(r.status()).toBe(200);return(await r.json()).props.records;};
 expect((await list()).total).toBe(1);await page.unroute('**/cases');await page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/}).click();await page.waitForURL(/\/cases\/\d+$/);
 expect((await list()).total).toBe(1);
});
