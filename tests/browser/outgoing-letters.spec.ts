import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
import {chooseLocale} from './helpers/preferences';
async function login(page:Page,id:string){
 await page.goto('/login');await page.getByLabel(/ID pegawai|Employee ID/).fill(id);await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:/^(Masuk|Sign in)$/}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');await page.waitForLoadState('networkidle');
}
async function headers(page:Page){return {Accept:'application/json','X-XSRF-TOKEN':decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value)};}
async function fill(page:Page,subject:string){await page.getByLabel('Nama pemohon',{exact:true}).fill('Pemohon fiktif QA');await page.getByLabel('Departemen',{exact:true}).selectOption('SERVICE');await page.getByLabel('Tujuan surat',{exact:true}).fill('Penerima fiktif QA');await page.getByLabel('Tanggal surat',{exact:true}).fill('2027-01-01');await page.getByLabel('Perihal surat',{exact:true}).fill(subject);await page.getByLabel('Jenis surat',{exact:true}).selectOption('MEMO');}
test.use({trace:'off'});
const stamp=Date.now();
test('employee confirmation dirty guard and committed response retry issue one outgoing number',async({page})=>{
 test.setTimeout(100000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:844});await login(page,'cashier.demo');await page.goto('/letters');
 await page.getByRole('link',{name:'Tambah register',exact:true}).click();await expect(page).toHaveURL(/\/letters\/create$/);await fill(page,'QA response lost '+stamp);
 await page.getByRole('button',{name:'Batal',exact:true}).click();const discard=page.getByRole('dialog',{name:'Tinggalkan perubahan?',exact:true});await expect(discard).toBeVisible();await discard.getByRole('button',{name:'Batal',exact:true}).click();await expect(page.getByLabel('Perihal surat',{exact:true})).toHaveValue('QA response lost '+stamp);
 await page.getByRole('button',{name:'Daftarkan surat',exact:true}).click();let confirm=page.getByRole('dialog',{name:'Daftarkan surat ini?',exact:true});await expect(confirm).toContainText('MEMO');await confirm.getByRole('button',{name:'Batal',exact:true}).click();await expect(page).toHaveURL(/\/letters\/create$/);
 let attempts=0;await page.route('**/letters',async route=>{if(route.request().method()==='POST'){attempts++;if(attempts===1){await route.fetch();await route.abort();return;}}await route.continue();});
 await page.getByRole('button',{name:'Daftarkan surat',exact:true}).click();await confirm.getByRole('button',{name:'Daftarkan surat',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Koneksi gagal');await expect(page.getByLabel('Perihal surat',{exact:true})).toHaveValue('QA response lost '+stamp);
 await page.getByRole('button',{name:'Daftarkan surat',exact:true}).click();await confirm.getByRole('button',{name:'Daftarkan surat',exact:true}).click();await page.waitForURL(/\/letters$/);await expect(page.locator('#main-content')).toContainText(/MEMO\/\d+\/1300-A\/2027/);
 const link=page.locator('[role=status]').getByRole('link',{name:'Lihat detail',exact:true});await expect(link).toBeVisible();await link.click();await expect(page).toHaveURL(/\/letters\/\d+$/);await expect(page.getByRole('button',{name:'Koreksi surat',exact:true})).toHaveCount(0);
 expect(attempts).toBe(2);expect(errors).toEqual([]);
});
test('secretary row correction conflict and cancellation; ADH all; other roles only their own',async({browser})=>{
 test.setTimeout(150000);const page=await browser.newPage();await login(page,'secretary.demo');const h=await headers(page),subject='QA correction '+stamp;
 const result=await page.request.post('/letters',{headers:h,data:{applicant_name:'Nama akun lain',department:'ADM',recipient:'QA',on:'2026-10-22',subject,letter_type:'LUT',submission_key:crypto.randomUUID()}});expect(result.ok()).toBe(true);
 await page.goto('/letters?q='+encodeURIComponent(subject));const row=page.locator('.record-table-wrap tbody tr').first();await row.getByRole('button',{name:'Edit',exact:true}).click();const modal=page.getByRole('dialog',{name:'Koreksi surat',exact:true});
 await modal.getByLabel('Perihal surat',{exact:true}).fill(subject+' changed');await modal.getByLabel('Alasan koreksi').fill('Koreksi QA');
 const id=Number((await row.getByRole('link',{name:'Lihat detail'}).getAttribute('href'))!.split('/').at(-1));
 const record=await page.request.get('/letters/'+id);const current=await page.evaluate(html=>JSON.parse(new DOMParser().parseFromString(html,'text/html').querySelector('script[data-page="app"]')!.textContent!).props.record,await record.text());
 const external=await page.request.patch('/letters/'+id,{maxRedirects:0,headers:h,data:{applicant_name:current.applicant_name,department:current.department,recipient:current.recipient,on:current.on,subject:'Concurrent outside filter '+stamp,revision:current.revision,reason:'Concurrent QA'}});expect(external.status()).toBe(302);
 await modal.getByRole('button',{name:'Simpan',exact:true}).click();await expect(modal.getByRole('alert').first()).toContainText('Surat berubah');await expect(modal.getByLabel('Perihal surat',{exact:true})).toHaveValue(subject+' changed');await modal.getByRole('button',{name:'Muat versi terbaru',exact:true}).click();await expect(modal.getByLabel('Perihal surat',{exact:true})).toHaveValue('Concurrent outside filter '+stamp);
 await modal.getByLabel('Perihal surat',{exact:true}).fill(subject+' final');await modal.getByLabel('Alasan koreksi').fill('Final QA');await modal.getByRole('button',{name:'Simpan',exact:true}).click();await expect(modal).not.toBeVisible();
 for(const role of ['adh.demo','bm.demo','it_officer.demo','superadmin.prepilot']){const other=await browser.newPage();await login(other,role);const detail=await other.request.get('/letters/'+id);expect(detail.status()).toBe(role==='adh.demo'?200:403);await other.goto('/letters?q='+encodeURIComponent(subject));if(role==='adh.demo'){await expect(other.locator('#main-content')).toContainText(subject+' final');await expect(other.getByRole('button',{name:'Edit',exact:true})).toHaveCount(0);}else await expect(other.getByText('Belum ada surat tercatat',{exact:true})).toBeVisible();await other.waitForLoadState('networkidle');await other.close();}
 await row.getByRole('button',{name:'Batalkan',exact:true}).click();const cancel=page.getByRole('dialog',{name:'Batalkan surat',exact:true});await cancel.getByLabel('Alasan pembatalan').fill('Pembatalan QA');await cancel.getByRole('button',{name:'Konfirmasi pembatalan',exact:true}).click();await expect(cancel).not.toBeVisible();await expect(row).toContainText('Dibatalkan');await expect(row.getByRole('button',{name:'Edit',exact:true})).toHaveCount(0);await page.waitForLoadState('networkidle');await page.close();
});
test('outgoing register list create detail and editor layout all themes locales font sizes',async({page},testInfo)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await login(page,'secretary.demo');const h=await headers(page);
 const subject='QA layout '+stamp;await page.request.post('/letters',{headers:h,data:{applicant_name:'Nama pemohon '.repeat(12),department:'OTHERS',recipient:'Tujuan'.repeat(90),on:'2026-10-22',subject,letter_type:'SK',submission_key:crypto.randomUUID()}});
 await page.goto('/letters?q='+encodeURIComponent(subject));const href=await page.locator('.record-table-wrap a').first().getAttribute('href');expect(href).toBeTruthy();
 let checks=0;
 for(const theme of ['light','dark'])for(const locale of ['id','en'])for(const font_size of ['small','medium','large']){
  expect((await page.request.patch('/preferences',{headers:await headers(page),data:{theme,locale,font_size}})).ok()).toBe(true);
  for(const path of ['/letters',href!,'/letters/create']){
   await page.waitForLoadState('networkidle');await page.goto(path);await page.waitForLoadState('networkidle');
   for(const width of [320,390,600,760,820,1024,1366]){await page.setViewportSize({width,height:width===820?450:844});await page.waitForTimeout(25);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);checks++;if(path==='/letters'&&width===1366){await page.evaluate(()=>scrollTo(0,0));const wrap=await page.locator('.record-table-wrap:visible').boundingBox();await page.mouse.move(wrap!.x+100,wrap!.y+80);await page.mouse.wheel(0,400);await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(50);await page.evaluate(()=>scrollTo(0,0));for(const heading of await page.locator('.record-table-wrap:visible th').all()){expect((await heading.boundingBox())!.width).toBeGreaterThanOrEqual(80);}}if(theme==='light'&&locale==='id'&&font_size==='medium'&&[390,1366].includes(width)){await page.waitForTimeout(250);await page.screenshot({path:testInfo.outputPath('letter-'+(path==='/letters'?'list':path==='/letters/create'?'form':'detail')+'-'+width+'.png')});}}
  }
  await page.goto('/letters?q='+encodeURIComponent(subject));await page.setViewportSize({width:1366,height:844});await page.locator('.record-table-wrap button').filter({hasText:/^Edit$/}).click();await expect(page.locator('dialog[open]')).toBeVisible();
  for(const width of [320,390,600,760,820,1024,1366]){await page.setViewportSize({width,height:width===820?450:844});await page.waitForTimeout(25);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);const modal=await page.locator('dialog[open]').boundingBox();expect(modal!.width).toBeLessThanOrEqual(width-20);checks++;}
  if(theme==='dark'&&locale==='en'&&font_size==='large'){await page.setViewportSize({width:390,height:844});await page.screenshot({path:testInfo.outputPath('letter-editor-dark-large-390.png')});}
  await page.keyboard.press('Escape');await expect(page.locator('dialog[open]')).toHaveCount(0);
 }
 await page.request.patch('/preferences',{headers:await headers(page),data:{theme:'light',locale:'id',font_size:'medium'}});
 expect(checks).toBe(336);expect(errors).toEqual([]);fs.mkdirSync('.runtime/prepilot-adm/outgoing-letter-evidence',{recursive:true});fs.writeFileSync('.runtime/prepilot-adm/outgoing-letter-evidence/layout-'+testInfo.project.name+'-'+(process.env.PORTAL_BROWSER_ENGINE??'chromium')+'.json',JSON.stringify({checks,errors,engine:process.env.PORTAL_BROWSER_ENGINE??'chromium',physical:false}));
});
