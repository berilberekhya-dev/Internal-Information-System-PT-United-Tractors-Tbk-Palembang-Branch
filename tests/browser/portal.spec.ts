import {chooseLocale,chooseTheme} from './helpers/preferences';
import {openAccount,openInbox} from './helpers/portal-actions';
import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
const env=fs.readFileSync('.env','utf8');
const password=process.env.DEMO_PASSWORD??env.match(/^DEMO_PASSWORD=(.+)$/m)?.[1].replace(/^["']|["']$/g,'');
if(!password)throw Error('DEMO_PASSWORD wajib, server local demo khusus pengujian.');
const evidence='storage/app/demo-evidence.jpg';
async function login(page:Page,id:string){
 await page.goto('/masuk');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(id+'.demo');
 await page.getByLabel('Password',{exact:true}).fill(password!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/beranda');
 await chooseLocale(page,'id');
 await expect(page.getByRole('dialog')).not.toBeVisible();
}
test('home opens directly and opening Kotak masuk preserves unread state',async({page})=>{
 await login(page,'adh');await expect(page.getByRole('heading',{name:'Perlu tindakan'})).toBeVisible();
 const before=(await(await page.request.get('/notifications')).json()).count;
 await openInbox(page);await page.waitForURL('**/kotak-masuk');await expect(page.getByRole('heading',{name:'Pusat notifikasi'})).toBeVisible();
 expect((await(await page.request.get('/notifications')).json()).count).toBe(before);
});
test('halaman per peran, pembatasan URL dan tidak ada error JavaScript',async({browser})=>{
 test.setTimeout(120000);
 const roles=[['adh',['/dasbor','/vehicles','/cases?kind=finding','/surat']],['it_officer',['/kelola/akun','/aset','/aset/stock-opname','/cases?kind=it']],['ga_officer',['/kelola/kendaraan','/cases?kind=finding']],['secretary',['/information','/surat']],['security',['/security/vehicles']],['mechanic',['/beranda','/departments/Service','/profile']]] as const;
 for(const[id,urls]of roles){const context=await browser.newContext();const page=await context.newPage();const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await login(page,id);
 for(const url of urls){const r=await page.goto(url);expect(r?.status(),id+url).toBe(200);await expect(page.locator('main h1'),id+url+' '+errors.join('; ')).toBeVisible();}
 if(id==='mechanic'){expect((await page.goto('/kelola/akun'))?.status()).toBe(403);await expect(page.getByRole('heading',{name:'Akses terbatas'})).toBeVisible();}
 expect(errors).toEqual([]);await context.close();}
});
test('P2H dari HP, approval ADH dan status Security',async({page,browser})=>{
 await page.setViewportSize({width:390,height:844});await login(page,'warehouse');
 await page.goto('/vehicles/10/request');await page.getByLabel('Tujuan pemakaian').fill('Demo E2E · inspeksi gudang');await page.getByLabel('Kilometer saat pemeriksaan',{exact:true}).fill('1200');
 await page.getByRole('button',{name:'Lanjut',exact:true}).click();
 for(const radio of await page.getByRole('radio',{name:'Baik',exact:true}).all())await radio.check();
 await page.getByLabel('Waktu istirahat sebelum aktivitas').selectOption('gt6');
 for(const cb of await page.locator('.fitness-grid input[type=checkbox]').all())await cb.check();
 await page.getByLabel('Kesimpulan kondisi unit').selectOption('fit');await page.locator('input[type=file][multiple]').setInputFiles(evidence);
 await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);
 await page.getByRole('button',{name:'Lanjut',exact:true}).click();
 for(const cb of await page.locator('.consent-block input').all())await cb.check();
 await page.getByRole('button',{name:'Kirim pengajuan'}).click();await page.getByRole('button',{name:'Ya, kirim'}).click();
 await page.waitForURL(/\/vehicle-requests\/\d+$/);const path=new URL(page.url()).pathname;
 await expect(page.getByText('Menunggu izin',{exact:true}).first()).toBeVisible();
 const ctx=await browser.newContext();const approver=await ctx.newPage();await login(approver,'adh');await approver.goto(path);await approver.getByRole('button',{name:'Izinkan penggunaan'}).click();await approver.getByRole('button',{name:'Ya, izinkan'}).click();
 await expect(approver.getByText('Diizinkan',{exact:true}).first()).toBeVisible();await ctx.close();
 const sec=await browser.newContext();const security=await sec.newPage();await login(security,'security');await security.goto('/security/vehicles');
 const row=security.locator('.security-card').filter({hasText:'BG 2010 UT'});await expect(row).toContainText('Diizinkan');await expect(row).toContainText('Budi Santoso');await sec.close();
 await page.reload();await expect(page.getByText('Diizinkan',{exact:true}).first()).toBeVisible();await page.screenshot({path:'work/vehicle-approved-mobile.png',fullPage:true});
});
test('temuan dibuat, diselesaikan PIC, tetap open sampai pelapor menerima',async({page,browser})=>{
 await login(page,'warehouse');await page.goto('/cases?kind=finding');await page.getByRole('link',{name:'Laporkan temuan',exact:true}).click();
 await page.getByLabel('Judul',{exact:true}).fill('Demo E2E · jalur gudang');await page.getByLabel('Deskripsi',{exact:true}).fill('Data contoh untuk verifikasi laporan melalui browser.');
 await page.getByLabel('Lokasi',{exact:true}).fill('Gudang demo');await page.getByLabel('Tim tujuan').selectOption({label:'General Affairs'});await page.locator('input[type=file][multiple]').setInputFiles(evidence);
 await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);await page.getByRole('button',{name:'Kirim laporan'}).click();await page.waitForURL(/\/cases\/\d+$/);const path=new URL(page.url()).pathname;
 const ctx=await browser.newContext();const pic=await ctx.newPage();await login(pic,'ga_officer');await pic.goto(path);
 await pic.getByLabel('Tentukan PIC').selectOption({label:'Rizky Ramadhan'});await pic.locator('#case-handling').getByRole('button',{name:'Tetapkan PIC'}).click();
 await pic.getByLabel('Pekerjaan yang diselesaikan').fill('Demo · area sudah diperiksa dan dibersihkan.');await pic.locator('input[type=file][multiple]').setInputFiles(evidence);await expect(pic.locator('.photo-upload .evidence-grid button')).toHaveCount(1);await pic.getByRole('button',{name:'Kirim untuk verifikasi'}).click();
 await expect(pic.locator('.record-summary').getByText('Menunggu verifikasi pelapor',{exact:true})).toBeVisible();await expect(pic.getByText('Open',{exact:true}).first()).toBeVisible();await ctx.close();
 await page.reload();await page.getByRole('button',{name:'Masalah selesai & aman'}).click();await page.getByRole('button',{name:'Ya, selesai & aman'}).click();
 await expect(page.getByText('Close',{exact:true}).first()).toBeVisible();
});
test('Security menandai koneksi gagal sebagai belum terverifikasi',async({page})=>{
 await login(page,'security');await page.goto('/security/vehicles');await page.route('**/security/vehicles',route=>route.abort());await page.getByRole('button',{name:/Perbarui/}).click();
 await expect(page.getByText('Belum dapat diverifikasi',{exact:false}).first()).toBeVisible();
});

test('edit master membatalkan izin Security dan mempertahankan penanggung jawab',async({browser})=>{
 const sec=await browser.newContext();const security=await sec.newPage();await login(security,'security');await security.goto('/security/vehicles');
 const card=security.locator('.security-card').filter({hasText:'BG 2010 UT'});await expect(card).toContainText('Diizinkan');await expect(card).toContainText('Budi Santoso');
 const manager=await browser.newContext();const ga=await manager.newPage();await login(ga,'ga_officer');await ga.goto('/kelola/kendaraan');await ga.getByRole('button',{name:'Edit BG 2010 UT',exact:true}).click();await ga.getByRole('button',{name:'Simpan unit',exact:true}).click();await expect(ga.getByRole('dialog')).not.toBeVisible();
 await security.reload();await expect(card).toContainText('Belum ada izin hari ini');await expect(card).toContainText('Budi Santoso');const data=await(await security.request.get('/security/vehicles',{headers:{Accept:'application/json'}})).json();const unit=data.vehicles.find((v:{plate:string})=>v.plate==='BG 2010 UT');expect(unit.valid_p2h_on).toBeNull();expect(unit.current_request.status).toBe('approved');
 await security.screenshot({path:'work/security-master-invalidated.png',fullPage:true});await manager.close();await sec.close();
});

test('keyboard modal, kontras teks bantuan, dan layout HP',async({page})=>{
 await page.goto('/masuk');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('adh.demo');await page.getByLabel('Password',{exact:true}).fill(password!);await page.getByRole('button',{name:'Masuk',exact:true}).focus();await page.keyboard.press('Enter');await page.waitForURL('**/beranda');
 await openAccount(page);for(let i=0;i<24;i++){await page.keyboard.press('Tab');expect(await page.evaluate(()=>Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);}
 for(let i=0;i<8;i++){await page.keyboard.press('Shift+Tab');expect(await page.evaluate(()=>Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);}
 await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:'Akun',exact:true})).not.toBeVisible();
 const ratios=await page.evaluate(()=>{const parse=(s:string)=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true})!;x.fillStyle='#000000';x.fillStyle=s;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return [d[0],d[1],d[2]];};const lum=(c:number[])=>c.map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);return ['.page-heading p','.quiet-summary p','.home-row-main small','.home-row-meta','.home-strip-item small','.home-queues','.service-card p','.information-card p','.main-footer'].flatMap(selector=>Array.from(document.querySelectorAll(selector)).map(el=>{let bg=el as Element|null;while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;const f=lum(parse(getComputedStyle(el).color)),b=lum(parse(bg?getComputedStyle(bg).backgroundColor:'rgb(255,255,255)'));return {selector,ratio:(Math.max(f,b)+.05)/(Math.min(f,b)+.05)};}));});expect(ratios.length).toBeGreaterThan(3);for(const sample of ratios)expect(sample.ratio,sample.selector).toBeGreaterThanOrEqual(4.5);
 await page.screenshot({path:'work/home-desktop.png',fullPage:true});await page.goto('/dasbor');await page.screenshot({path:'work/dashboard-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});await page.goto('/vehicles');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
