import {test,expect} from '@playwright/test';
import {chooseLocale} from './helpers/preferences';

test('mobile submit stays under the pointer when input blur restores bottom navigation',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});
 await page.goto('/login');await chooseLocale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('ga_maintenance.demo');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');
 for(const attach of [false,true]){
  await page.goto('/feedback/create');await page.getByLabel('Jenis',{exact:true}).focus();await page.getByLabel('Jenis',{exact:true}).selectOption('idea');await expect(page.getByLabel('Langkah reproduksi')).toHaveCount(0);
  await page.getByLabel('Judul',{exact:true}).fill('QA mobile action '+Date.now());await page.getByLabel('Halaman / modul',{exact:true}).fill('/services');await page.getByLabel('Uraian',{exact:true}).fill('Isian fiktif untuk regresi tombol HP.');await page.getByLabel('Kode skenario (opsional)').fill('PP-BUG-005');
  if(attach)await page.getByLabel('Screenshot (opsional)').setInputFiles('storage/app/demo-evidence.jpg');
  await expect(page.locator('html')).toHaveAttribute('data-text-entry','');
  const button=page.getByRole('button',{name:'Kirim feedback',exact:true});await button.scrollIntoViewIfNeeded();const initial=(await button.boundingBox())!;expect(initial.height).toBeGreaterThanOrEqual(44);
  await page.mouse.move(initial.x+initial.width/2,initial.y+initial.height/2);await page.mouse.down();
  // Advance rendering while the pointer is held: blur must not move the action.
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const held=(await button.boundingBox())!;expect(Math.abs(held.y-initial.y)).toBeLessThan(2);
  await page.mouse.up();await page.waitForURL(/\/feedback\/\d+$/);await expect(page.getByText('Isian fiktif untuk regresi tombol HP.',{exact:true})).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-text-entry');await expect(page.locator('.mobile-bottom-nav')).toHaveCSS('position','fixed');
 }
});
