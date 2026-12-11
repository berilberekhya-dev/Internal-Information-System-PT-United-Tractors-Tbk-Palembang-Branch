import {test,expect} from '@playwright/test';
import {chooseLocale} from './helpers/preferences';

test('IT ticket uses device type and preserves Other in a resumed phone draft',async({page})=>{
 if(process.env.PORTAL_BROWSER_ISOLATED!=='true')throw Error('Requires isolated browser database.');
 await page.setViewportSize({width:390,height:844});
 await page.goto('/masuk');
 await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('it_officer.demo');
 await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Masuk',exact:true}).click();
 await page.waitForURL('**/beranda');
 await chooseLocale(page,'id');
 await page.goto('/cases/create?kind=it');

 await expect(page.getByLabel('Perangkat terkait (opsional)')).toHaveCount(0);
 const type=page.getByLabel('Jenis Perangkat',{exact:true});
 await expect(type.locator('option')).toHaveText(['Pilih jenis perangkat','PC','Notebook','Printer','PDT','UPS','Monitor','Smartphone','Lainnya (isi sendiri)']);
 await page.getByLabel('Judul',{exact:true}).fill('Uji jenis perangkat PC');
 await page.getByLabel('Deskripsi',{exact:true}).fill('Pengujian alur tiket perangkat PC.');
 await type.selectOption('PC');
 await expect(page.getByLabel('Tulis jenis perangkat')).toHaveCount(0);
 await page.getByRole('button',{name:'Kirim tiket IT'}).click();
 await page.waitForURL(/\/cases\/\d+$/);
 await expect(page.locator('.detail-list').first()).toContainText('Jenis Perangkat');
 await expect(page.locator('.detail-list').first()).toContainText('PC');

 await page.goto('/cases/create?kind=it');
 const title='Uji Others '+Date.now();
 await page.getByLabel('Judul',{exact:true}).fill(title);
 await page.getByLabel('Deskripsi',{exact:true}).fill('Pengujian isian jenis perangkat lainnya.');
 await page.getByLabel('Jenis Perangkat',{exact:true}).selectOption('other');
 await page.getByLabel('Tulis jenis perangkat').fill('Scanner label');
 await expect.poll(async()=>{
  const response=await page.request.get('/drafts');
  const items=(await response.json()).items as {payload:{title?:string;device_type_other?:string};resume_url:string}[];
  return items.find(item=>item.payload.title===title&&item.payload.device_type_other==='Scanner label')?.resume_url;
 }).not.toBeUndefined();
 const response=await page.request.get('/drafts');
 const items=(await response.json()).items as {payload:{title?:string};resume_url:string}[];
 await page.goto(items.find(item=>item.payload.title===title)!.resume_url);
 await expect(page.getByLabel('Jenis Perangkat',{exact:true})).toHaveValue('other');
 await expect(page.getByLabel('Tulis jenis perangkat')).toHaveValue('Scanner label');
 await page.getByRole('button',{name:'Kirim tiket IT'}).click();
 await page.waitForURL(/\/cases\/\d+$/);
 await expect(page.locator('.detail-list').first()).toContainText('Scanner label');
 await chooseLocale(page,'en');
 await expect(page.locator('.detail-list').first()).toContainText('Device type');
 await expect(page.locator('.detail-list').first()).toContainText('Scanner label');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
