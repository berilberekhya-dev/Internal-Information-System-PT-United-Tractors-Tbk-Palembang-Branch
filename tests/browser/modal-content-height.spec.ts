import {test,expect} from '@playwright/test';
import {chooseLocale} from './helpers/preferences';
import {openAccount} from './helpers/portal-actions';

test('short dialogs retain content height and long dialogs scroll on both browser engines',async({page,browserName})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});await page.goto('/masuk');
 await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('it_officer.demo');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/beranda');await chooseLocale(page,'id');
 await page.goto('/cases/create?kind=it');await page.getByLabel('Judul',{exact:true}).fill('QA modal height '+Date.now());
 await page.getByLabel('Deskripsi',{exact:true}).fill('Pengujian tinggi isi modal Safari.');await page.getByLabel('Jenis Perangkat',{exact:true}).focus();await page.getByLabel('Jenis Perangkat',{exact:true}).selectOption('PC');
 await page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/}).click();await page.waitForURL(/\/cases\/\d+$/);
 for(const size of [{width:320,height:700},{width:390,height:844},{width:430,height:932},{width:768,height:1024}]){
  await page.setViewportSize(size);await page.getByRole('button',{name:'Alihkan tim',exact:true}).click();
  const dialog=page.locator('dialog[open]'),body=dialog.locator('.modal-body');
  const geometry=await body.evaluate(el=>({client:el.clientHeight,scroll:el.scrollHeight}));
  expect(geometry.client).toBeGreaterThan(190);expect(geometry.scroll-geometry.client).toBeLessThanOrEqual(2);
  const region=await body.boundingBox();
  for(const control of [page.getByLabel('Tim baru'),page.getByLabel('Alasan pengalihan')]){
   const box=await control.boundingBox();expect(box!.y).toBeGreaterThanOrEqual(region!.y);expect(box!.y+box!.height).toBeLessThanOrEqual(region!.y+region!.height+1);
  }
  if(size.width===390)await page.screenshot({path:'work/modal-content-height-'+browserName+'.png'});
  await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Alihkan tim',exact:true})).toBeFocused();
 }
 // The account menu is the longest dialog of the frame (identity, every other destination, Pengaturan, Bantuan, Keluar): it must scroll inside the viewport and keep its last action reachable.
 await page.setViewportSize({width:390,height:844});const account=await openAccount(page);
 await expect.poll(()=>page.locator('dialog[open] .modal-body').evaluate(el=>el.clientHeight)).toBeGreaterThan(200);
 await page.locator('dialog[open] .modal-body').evaluate(el=>{el.scrollTop=el.scrollHeight;});await expect(account.getByRole('button',{name:/^(Keluar|Keluar akun)$/})).toBeInViewport();await page.keyboard.press('Escape');
 await page.setViewportSize({width:390,height:400});await page.getByRole('button',{name:'Alihkan tim',exact:true}).click();
 const body=page.locator('dialog[open] .modal-body');await body.evaluate(el=>{el.scrollTop=el.scrollHeight;});
 await page.getByLabel('Alasan pengalihan').fill('Isian tetap ada setelah rotasi dan keyboard');
 await page.setViewportSize({width:430,height:844});await expect(page.getByLabel('Alasan pengalihan')).toHaveValue('Isian tetap ada setelah rotasi dan keyboard');
 await page.getByLabel('Alasan pengalihan').focus();await page.evaluate(()=>{Object.defineProperty(visualViewport!,'height',{configurable:true,value:400});visualViewport!.dispatchEvent(new Event('resize'));});
 await expect.poll(()=>page.locator('dialog[open]').evaluate(el=>el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(388);
 await body.evaluate(el=>{el.scrollTop=el.scrollHeight;});await page.getByLabel('Alasan pengalihan').fill('Dapat diketik saat ruang mengecil');
 await expect(page.locator('dialog[open] .modal-heading button')).toBeVisible();await expect(page.locator('dialog[open] .modal-footer')).toBeVisible();
 // The dialog holds typed text, so Escape asks once through the shared guard (DEC-056); leaving confirms it.
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Ya, tinggalkan',exact:true}).click();expect(await page.evaluate(()=>getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
