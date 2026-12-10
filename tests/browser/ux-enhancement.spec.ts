import {test,expect,type Page} from '@playwright/test';
import {chooseLocale} from './helpers/preferences';
async function login(page:Page,id='secretary.demo'){
 await page.goto('/login');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel(/ID pegawai|Employee ID/).fill(id);await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:/^(Masuk|Sign in)$/}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');
}
async function fit(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual((await page.evaluate(()=>innerWidth))+1);}
async function answer(page:Page,leave:boolean){const dialog=page.getByRole('dialog',{name:'Tinggalkan perubahan?',exact:true});await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:leave?'Ya, tinggalkan':'Batal',exact:true}).click();await expect(dialog).not.toBeVisible();}

test('role shortcuts stay available, grouped navigation and password visibility work',async({browser})=>{
 test.setTimeout(180000);
 const roles:Record<string,string[]>={'adh.demo':['Dashboard operasional','Register nomor surat keluar'],'secretary.demo':['Register nomor surat keluar','Kelola informasi','Kelola pelatihan & pencapaian'],'it_officer.demo':['Penanganan tiket IT','Verifikasi alokasi aset'],'ga_officer.demo':['Master kendaraan'],'ga_maintenance.demo':['Tugas saya'],'security.demo':['Pemeriksaan izin'],'developer.prepilot':['Feedback & Bug'],'superadmin.prepilot':['Feedback & Bug']};
 for(const [id,links] of Object.entries(roles)){
  const page=await browser.newPage({viewport:{width:1366,height:850}});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/login');await page.getByRole('button',{name:/Tampilkan password|Show password/}).click();await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','text');await page.getByRole('button',{name:/Sembunyikan password|Hide password/}).click();
  await login(page,id);// DEC-067: role work lives once in the sidebar (Pekerjaan saya / Pengelolaan), not in Beranda shortcuts.
  for(const name of links)await expect(page.locator('.sidebar').getByRole('link',{name,exact:true,includeHidden:true})).toHaveCount(1);await expect(page.locator('.shortcut-grid')).toHaveCount(0);
  await expect(page.locator('.sidebar nav>a').first()).toHaveText('Beranda');
  const account=page.locator('.nav-group').filter({has:page.getByRole('button',{name:'Akun',exact:true})});await account.getByRole('button',{name:'Akun',exact:true}).click();await expect(account.getByRole('link',{name:'Pengaturan',exact:true})).toBeVisible();
  await fit(page);expect(errors).toEqual([]);await page.close();
 }
});

test('short forms protect cancel and browser Back without native dialogs',async({page})=>{
 await login(page);await page.goto('/information');await page.getByRole('button',{name:'Tambah informasi',exact:true}).click();await page.getByLabel('Judul',{exact:true}).fill('QA UX unsaved');
 await page.getByRole('button',{name:'Kembali ke daftar',exact:true}).click();await answer(page,false);await expect(page.getByLabel('Judul',{exact:true})).toHaveValue('QA UX unsaved');
 await page.getByRole('button',{name:'Kembali ke daftar',exact:true}).click();await answer(page,true);await expect(page.getByRole('heading',{name:'Informasi & pengembangan'})).toBeVisible();
 await page.goto('/letters');await page.getByRole('link',{name:'Tambah register',exact:true}).click();await page.getByLabel('Perihal surat',{exact:true}).fill('Do not discard');
 await page.getByRole('button',{name:'Batal',exact:true}).click();await answer(page,false);await expect(page.getByLabel('Perihal surat',{exact:true})).toHaveValue('Do not discard');
 await page.getByRole('button',{name:'Batal',exact:true}).click();await answer(page,true);await expect(page).toHaveURL(/\/letters$/);
 await page.goto('/services');await page.getByRole('link',{name:/Bantuan IT/}).click();await page.route('**/drafts',route=>route.abort());await page.getByLabel('Judul',{exact:true}).fill('QA offline draft');await expect(page.locator('.draft-status')).toContainText('Belum tersimpan');
 await page.evaluate(()=>history.back());await answer(page,false);await expect(page.getByLabel('Judul',{exact:true})).toHaveValue('QA offline draft');
 await page.evaluate(()=>history.back());await answer(page,true);await expect(page).toHaveURL(/\/services$/);
});

test('return context restores list filters and direct links have canonical back targets',async({page})=>{
 await login(page,'adh.demo');await page.setViewportSize({width:390,height:844});await page.goto('/cases?kind=it&scope=all&status=open');
 const link=page.locator('.record-card:visible').first().locator('a.row-link-target');await link.scrollIntoViewIfNeeded();const top=await page.evaluate(()=>scrollY);await link.click();
 await expect(page.locator('.record-summary')).toContainText('Langkah berikutnya');await expect(page.locator('.record-summary')).toContainText('PIC');await page.getByRole('button',{name:'Kembali ke daftar',exact:true}).click();await expect(page).toHaveURL(/kind=it&scope=all&status=open/);await expect.poll(()=>page.evaluate(y=>Math.abs(scrollY-y),top)).toBeLessThan(8);
 await page.getByRole('button',{name:'Filter',exact:true}).click();await page.getByRole('button',{name:'Hapus filter: Filter status laporan',exact:true}).click();await expect(page).not.toHaveURL(/status=open/);await fit(page);
});

test('settings has one theme control and large text preserves modal keyboard focus',async({page})=>{
 await login(page);await page.goto('/settings');await expect(page.getByRole('switch')).toHaveCount(0);await expect(page.getByLabel('Tema tampilan')).toBeVisible();await page.getByRole('radio',{name:/^Besar/}).check();await expect(page.locator('html')).toHaveAttribute('data-font-size','large');
 await page.goto('/letters');await page.setViewportSize({width:320,height:500});await page.getByRole('link',{name:'Tambah register',exact:true}).click();
 await page.getByLabel('Nama pemohon',{exact:true}).fill('QA');await page.getByLabel('Departemen',{exact:true}).selectOption('ADM');await page.getByLabel('Tujuan surat',{exact:true}).fill('QA');await page.getByLabel('Tanggal surat',{exact:true}).fill('2026-10-22');await page.getByLabel('Jenis surat',{exact:true}).selectOption('LUT');await page.getByLabel('Perihal surat',{exact:true}).fill('Long '.repeat(100));await fit(page);
 await page.getByRole('button',{name:'Daftarkan surat',exact:true}).click();const modal=page.getByRole('dialog',{name:'Daftarkan surat ini?',exact:true});await expect(modal).toBeVisible();await page.keyboard.press('Tab');expect(await page.evaluate(()=>Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);await page.keyboard.press('Escape');await expect(modal).not.toBeVisible();await expect(page.getByLabel('Perihal surat',{exact:true})).toHaveValue('Long '.repeat(100));await page.getByRole('button',{name:'Batal',exact:true}).click();await answer(page,true);await expect(page.getByRole('link',{name:'Tambah register',exact:true})).toBeVisible();

});
