import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
import {chooseLocale} from './helpers/preferences';
const directory='.runtime/prepilot-adm/spacing-evidence',engine=process.env.PORTAL_BROWSER_ENGINE??'chromium';
test.use({trace:'off'});
async function login(page:Page,id:string){await page.goto('/masuk');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel(/ID pegawai|Employee ID/).fill(id);await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:/^(Masuk|Sign in)$/}).click();await page.waitForURL('**/beranda');await chooseLocale(page,'id');await page.waitForLoadState('networkidle');}
async function headers(page:Page){return {Accept:'application/json','X-XSRF-TOKEN':decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value)};}
async function preferences(page:Page,theme:string,locale:string,font_size:string){await page.waitForLoadState('networkidle');expect((await page.request.patch('/preferences',{headers:await headers(page),data:{theme,locale,font_size}})).ok()).toBe(true);}
async function reflow(page:Page,width:number){await page.setViewportSize({width,height:width===820?450:844});await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);}
async function gaps(page:Page){expect(await page.evaluate(()=>{const visible=(el:Element)=>el.getClientRects().length>0;return [...Array.from(document.querySelectorAll('.filter-actions,.table-actions,.modal-footer,.form-page-footer')).filter(visible).filter(el=>getComputedStyle(el).gap!=='12px').map(el=>'gap '+el.className),...Array.from(document.querySelectorAll('.panel-body,.panel:not(.security-card)>.detail-list')).filter(visible).filter(el=>parseFloat(getComputedStyle(el).paddingLeft)<16).map(el=>'padding '+el.className)];})).toEqual([]);}
test('spacing adaptive register and family layouts preserve inset actions and wheel',async({browser})=>{
 test.setTimeout(1800000);fs.mkdirSync(directory,{recursive:true});let checks=0;const errors:string[]=[];
 const groups:Record<string,string[]>={
  'secretary.demo':['/surat','/surat/baru','/information','/showcase','/feedback'],
  'adh.demo':['/beranda','/dasbor','/cases?kind=all&scope=all','/vehicles','/kotak-masuk','/pengaturan'],
  'it_officer.demo':['/aset?scope=manage','/aset/stock-opname','/kelola/akun'],
  'ga_officer.demo':['/kelola/kendaraan'],
  'security.demo':['/security/vehicles'],
  'superadmin.prepilot':['/kelola/pos'],
 };
 for(const [id,paths] of Object.entries(groups)){
  const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));await login(page,id);
  if(id==='secretary.demo'){
   const response=await page.request.post('/letters',{headers:await headers(page),data:{applicant_name:'Nama pemohon '.repeat(12),department:'OTHERS',recipient:'TujuanTanpaSpasi'.repeat(50),subject:'QA jarak '+Date.now(),on:'2026-10-22',letter_type:'LUT',submission_key:crypto.randomUUID()}});expect(response.ok()).toBe(true);
   await page.goto('/surat');const href=await page.locator('.record-table-wrap a[href^="/surat/"]').first().getAttribute('href');expect(href).toBeTruthy();paths.push(href!);
  }
  for(const font of ['small','medium','large'])for(const [theme,locale] of [['light','id'],['dark','en']]){
   await preferences(page,theme,locale,font);
   for(const path of paths){await page.goto(path);await page.waitForLoadState('networkidle');expect(await page.locator('main h1').count()).toBeGreaterThan(0);
    for(const width of [320,390,600,760,820,1024,1366,1920]){await reflow(page,width);await gaps(page);checks++;}
    if(id==='secretary.demo'&&path==='/surat'){
     await page.setViewportSize({width:1920,height:500}); // short enough that one register row overflows, so the wheel has something to scroll
     const table=page.locator('.record-table-wrap table');expect(await table.evaluate(el=>getComputedStyle(el).tableLayout)).toBe('auto');
     for(const cell of await page.locator('[data-size=text] .record-cell').all())expect((await cell.boundingBox())!.width).toBeLessThanOrEqual(320.5);
     await page.evaluate(()=>scrollTo(0,0));const rect=await table.boundingBox();await page.mouse.move(rect!.x+60,rect!.y+100);await page.mouse.wheel(0,400);await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(0);
    }
    if(font==='medium'&&locale==='id'&&['/surat','/dasbor'].includes(path)){await page.setViewportSize({width:1366,height:900});await page.waitForTimeout(250);await page.screenshot({path:directory+'/'+engine+'-'+(path==='/surat'?'register':'dashboard')+'.png',fullPage:false});}
   }
  }
  if(id==='secretary.demo'){
   await preferences(page,'dark','id','large');await page.setViewportSize({width:1366,height:844});await page.goto(paths.at(-1)!);await page.waitForLoadState('networkidle');await gaps(page);
   const panels=page.locator('main>.panel');const a=await panels.nth(0).boundingBox(),b=await panels.nth(1).boundingBox();expect(b!.y-a!.y-a!.height).toBeGreaterThanOrEqual(23);
   await page.getByText('Rincian perubahan',{exact:true}).first().click();await page.screenshot({path:directory+'/'+engine+'-detail.png',fullPage:false});
   await page.getByRole('button',{name:'Koreksi surat',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Koreksi surat',exact:true});await expect(dialog).toBeVisible();
   for(const width of [320,390,600,820,1366]){await reflow(page,width);await gaps(page);expect((await dialog.locator('.modal-body').boundingBox())!.height).toBeGreaterThan(80);checks++;}
   await page.setViewportSize({width:390,height:844});await page.screenshot({path:directory+'/'+engine+'-modal.png'});await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(page.getByRole('button',{name:'Koreksi surat',exact:true})).toBeFocused();
  }
  await page.waitForLoadState('networkidle');await page.close();
 }
 const guest=await browser.newPage();for(const path of ['/masuk','/gate']){await guest.goto(path);for(const width of [320,390,600,760,820,1024,1366,1920]){await reflow(guest,width);checks++;}}await guest.close();
 fs.writeFileSync(directory+'/layout-'+engine+'.json',JSON.stringify({checks,errors,widths:8,fonts:3,variants:['light-id','dark-en']}));expect(errors).toEqual([]);
});
test('ADH dashboard five letters links and other heads have no cross-account summary',async({browser})=>{
 test.setTimeout(150000);
 // The reseeded QA database starts without letters; register one so the panel has a link to follow.
 const secretary=await browser.newPage();await login(secretary,'secretary.demo');expect((await secretary.request.post('/letters',{headers:await headers(secretary),data:{applicant_name:'Pemohon QA',department:'OTHERS',recipient:'Tujuan QA',subject:'QA dashboard '+Date.now(),on:'2026-10-22',letter_type:'LUT',submission_key:crypto.randomUUID()}})).ok()).toBe(true);await secretary.close();
 for(const id of ['adh.demo','bm.demo','pdh.demo','sdh.demo']){const page=await browser.newPage();await login(page,id);await page.goto('/dasbor');await page.waitForLoadState('networkidle');const panel=page.locator('.dashboard-letters');if(id==='adh.demo'){await expect(panel).toBeVisible();expect(await panel.locator('li').count()).toBeLessThanOrEqual(5);await expect(panel.getByRole('link',{name:'Lihat semua',exact:true})).toHaveAttribute('href','/surat');await panel.locator('li a').first().click();await expect(page).toHaveURL(/\/surat\/\d+$/);}else await expect(panel).toHaveCount(0);await page.waitForLoadState('networkidle');await page.close();}
});
test('final spacing delta security details dialogs and the frame at both sizes',async({page})=>{
 test.setTimeout(180000);await login(page,'adh.demo');let checks=0;
 for(const [theme,locale,font] of [['light','id','small'],['dark','en','medium'],['light','en','large'],['dark','id','large']]){
  await preferences(page,theme,locale,font);
  for(const path of ['/pengaturan','/cases/1','/vehicle-requests/1','/dasbor']){
   await page.goto(path);await page.waitForLoadState('networkidle');for(const width of [320,390,600,760,820,1024,1366,1920]){await reflow(page,width);await gaps(page);checks++;}
  }
 }
 await preferences(page,'light','id','medium');await page.goto('/pengaturan');await page.setViewportSize({width:1366,height:844});
 await expect(page.locator('.ut-rail')).toBeVisible();await gaps(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1367);checks++;
 await page.setViewportSize({width:390,height:844});await expect(page.locator('.ut-bottombar')).toBeVisible();await gaps(page);checks++;
 await page.locator('.ut-account:visible').click();const dialog=page.getByRole('dialog',{name:'Akun',exact:true});await expect(dialog).toBeVisible();for(const link of await dialog.locator('.ut-menu-link').all())expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);expect((await dialog.locator('.modal-body').boundingBox())!.height).toBeGreaterThan(80);await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(page.locator('.ut-account:visible')).toBeFocused();
 await page.waitForLoadState('networkidle');await page.request.post('/logout',{headers:await headers(page)});await login(page,'security.demo');await page.goto('/security/vehicles');await page.waitForLoadState('networkidle');for(const width of [320,390,600,760,820,1024,1366,1920]){await reflow(page,width);expect(await page.locator('.security-card .detail-list').first().evaluate(el=>getComputedStyle(el).paddingLeft)).toBe('0px');checks++;}
 fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(directory+'/delta-'+engine+'.json',JSON.stringify({checks,dialogs:1,frameStates:2}));
});
