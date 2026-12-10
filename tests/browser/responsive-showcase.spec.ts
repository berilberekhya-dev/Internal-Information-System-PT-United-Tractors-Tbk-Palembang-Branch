import {cleanOwnedDrafts} from './helpers/owned-drafts';
cleanOwnedDrafts();
import {chooseLocale,chooseTheme} from './helpers/preferences';
import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
const password=process.env.DEMO_PASSWORD??fs.readFileSync('.env','utf8').match(/^DEMO_PASSWORD=(.+)$/m)?.[1].replace(/^["']|["']$/g,'');
const evidence={name:'uji-lampiran.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jSCEAAAAASUVORK5CYII=','base64')};
async function locale(page:Page,value:'id'|'en'){await chooseLocale(page,value);}
async function login(page:Page,role:string){await page.goto('/login');await locale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(role+'.demo');await page.getByLabel('Password',{exact:true}).fill(password!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');await locale(page,'id');}
async function noOverflow(page:Page){await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}

test('responsive shell: identity, sidebar persistence, drawer keyboard and resize preserve input',async({page})=>{
 await page.setViewportSize({width:1366,height:900});await login(page,'it_officer');
 await expect(page.locator('.header-user')).toContainText('Irawan');await expect(page.locator('.header-user b')).toHaveText('IT Officer');await expect(page.locator('.sidebar-user')).toHaveCount(0);
 await page.screenshot({path:'.runtime/work/header16-sidebar-desktop.png'});
 await page.getByRole('button',{name:'Sembunyikan navigasi',exact:true}).click();await expect(page.locator('.app-shell')).toHaveClass(/sidebar-hidden/);await page.reload();await expect(page.locator('.app-shell')).toHaveClass(/sidebar-hidden/);
 await page.getByRole('button',{name:'Buka navigasi',exact:true}).click();await expect(page.locator('.app-shell')).not.toHaveClass(/sidebar-hidden/);
 await page.setViewportSize({width:820,height:1180});await page.getByRole('button',{name:'Buka navigasi',exact:true}).click();await expect(page.locator('.sidebar')).toHaveClass(/open/);
 await expect.poll(()=>page.locator('.sidebar').evaluate(el=>el.getAnimations().every(animation=>animation.playState==='finished'))).toBe(true);
 await page.screenshot({path:'.runtime/work/header16-sidebar-tablet.png'});
 for(let i=0;i<28;i++){await page.keyboard.press('Tab');expect(await page.evaluate(()=>Boolean(document.activeElement?.closest('.sidebar')))).toBe(true);}
 await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Buka navigasi',exact:true})).toBeFocused();
 await page.getByRole('button',{name:'Buka navigasi',exact:true}).click();await page.locator('.nav-backdrop').click({position:{x:810,y:100}});await expect(page.locator('.sidebar')).not.toHaveClass(/open/);
 await page.goto('/cases/create?kind=it');await page.getByLabel('Judul',{exact:true}).fill('Catatan perangkat sebelum orientasi berubah');await page.setViewportSize({width:1180,height:820});await expect(page.getByLabel('Judul',{exact:true})).toHaveValue('Catatan perangkat sebelum orientasi berubah');await noOverflow(page);
});

// The PHP dev server closes every connection, so 8 widths x 28 pages can exhaust Windows ephemeral ports
// (ERR_NO_BUFFER_SPACE, seen at 1366). Retry once after sockets leave TIME_WAIT.
test.describe('reflow matrix',()=>{test.describe.configure({retries:1});
for(const width of [320,390,768,820,1024,1180,1366,1920])test('all list modules reflow at '+width+'px across themes and languages',async({page},testInfo)=>{
 test.setTimeout(150000);if(testInfo.retry)await page.waitForTimeout(30000);await login(page,'it_officer');
  await page.setViewportSize({width,height:width<768?844:1000});
  for(const language of ['id','en'] as const){await locale(page,language);for(const mode of ['light','dark']){
   await chooseTheme(page,mode as 'light'|'dark');
   for(const path of ['/home','/cases?kind=it&scope=team','/assets?scope=manage','/stocktakes','/vehicles','/admin/users','/showcase']){await page.goto(path);await expect(page.locator('main h1')).toBeVisible();await expect(page.locator('.header-user')).toBeVisible();await noOverflow(page);}
  }}
 await locale(page,'id');if(width===390){await page.goto('/cases?kind=it&scope=team');const card=page.locator('.record-card:visible').first();await expect(card.locator('dt')).toHaveText(['Pelapor','Tim penanganan','Penanggung jawab (PIC)','Status','Tahap','Dilaporkan','Umur laporan']);await page.screenshot({path:'work/responsive-ticket-390.png',fullPage:true});}
 if(width===390||width===1366){await page.goto('/home');await page.screenshot({path:'work/responsive-home-'+width+'.png',fullPage:true});}
});
});

test('record cards follow content width when laptop sidebar opens and closes',async({page})=>{
 await login(page,'it_officer');await page.setViewportSize({width:1024,height:900});await page.goto('/cases?kind=it&scope=team');
 const toggle=page.locator('.sidebar-toggle:visible');if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();await expect(page.locator('.record-cards')).toBeVisible();await expect(page.locator('.record-table-wrap')).toBeHidden();
 await toggle.click();await expect(page.locator('.record-table-wrap')).toBeVisible();await expect(page.locator('.record-cards')).toBeHidden();await noOverflow(page);
});

test('staff POV and head use selected display names and retain permissions',async({browser})=>{
 for(const [role,name] of [['ar_officer','Kukuh'],['adh','Ega']]){const context=await browser.newContext({viewport:{width:390,height:844}});const page=await context.newPage();await login(page,role);await expect(page.locator('.header-user')).toContainText(name);await expect(page.locator('.home-showcase')).toBeVisible();if(role==='ar_officer'){await expect(page.getByText('Ruang departemen',{exact:true})).toHaveCount(0);expect((await page.request.get('/admin/users')).status()).toBe(403);expect((await page.request.get('/cases?kind=it&scope=team')).status()).toBe(403);}await context.close();}
});

test('showcase editor publishes image then withdrawal revokes reader and direct file access',async({page,browser})=>{
 await login(page,'secretary');await page.goto('/showcase/create');await page.getByLabel('Pegawai',{exact:true}).selectOption({label:'Kukuh · ADM · Account Receivable Officer'});
 const title='Pelatihan administrasi perangkat '+Date.now();await page.getByLabel('Judul pencapaian',{exact:true}).fill(title);await page.getByLabel('Tanggal pencapaian',{exact:true}).fill('2026-10-01');await page.getByLabel('Deskripsi',{exact:true}).fill('Contoh pengembangan untuk uji publikasi; bukan riwayat pelatihan atau sertifikat asli.');await page.getByLabel('Sertifikat / bukti pencapaian',{exact:true}).setInputFiles(evidence);await page.getByLabel('Publikasikan untuk semua pegawai').check();await page.getByRole('button',{name:'Simpan & publikasikan',exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Ya, simpan',exact:true}).click();await page.waitForURL('**/showcase');
 await page.getByRole('link').filter({hasText:title}).click();await page.waitForURL(/\/showcase\/\d+$/);const path=new URL(page.url()).pathname;const image=page.locator('.evidence-grid img');await expect(image).toBeVisible();const filePath=await image.getAttribute('src');await page.locator('.evidence-grid button').click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');
 const reader=await browser.newContext();const staff=await reader.newPage();await login(staff,'ar_officer');await staff.goto('/home');await expect(staff.locator('.home-showcase')).toContainText(title);await staff.goto(path);expect((await staff.request.get(filePath!)).status()).toBe(200);expect((await staff.request.get(path+'/edit')).status()).toBe(403);
 await page.getByRole('link',{name:'Edit pencapaian',exact:true}).click();await page.getByLabel('Publikasikan untuk semua pegawai').uncheck();await page.getByRole('button',{name:'Simpan draft',exact:true}).click();await page.getByRole('button',{name:'Ya, simpan',exact:true}).click();await page.waitForURL('**/showcase');expect((await staff.request.get(path)).status()).toBe(403);expect((await staff.request.get(filePath!)).status()).toBe(403);await reader.close();
});
