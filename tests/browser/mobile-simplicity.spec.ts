import {cleanOwnedDrafts} from './helpers/owned-drafts';
cleanOwnedDrafts();
import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
import {chooseLocale,chooseTheme} from './helpers/preferences';
const password=process.env.DEMO_PASSWORD??fs.readFileSync('.env','utf8').match(/^DEMO_PASSWORD=(.+)$/m)?.[1].replace(/^["']|["']$/g,'');
async function login(page:Page){await page.goto('/login');await chooseLocale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('ar_officer.demo');await page.getByLabel('Password',{exact:true}).fill(password!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');}
test('phone account opens Personalization and a saved form survives the journey',async({page})=>{
 await page.setViewportSize({width:390,height:844});await login(page);await page.goto('/cases/create?kind=it');
 await page.getByLabel('Judul',{exact:true}).fill('Catatan perangkat tetap utuh');
 await page.getByLabel('Deskripsi',{exact:true}).fill('Isian tidak hilang saat menyesuaikan tampilan.');
 await expect.poll(async()=>((await(await page.request.get('/drafts')).json()).items as {payload:{title:string;description:string}}[]).some(d=>d.payload.title==='Catatan perangkat tetap utuh'&&d.payload.description==='Isian tidak hilang saat menyesuaikan tampilan.')).toBe(true);
 await page.locator('.account-toggle').click();const account=page.locator('dialog[open]');
 await expect(account.locator('.account-identity b')).toHaveText('Account Receivable Officer');
 await expect(account.locator('.preference-controls')).toHaveCount(0);
 for(let n=0;n<10;n++){await page.keyboard.press('Tab');expect(await page.evaluate(()=>Boolean(document.activeElement?.closest('dialog[open]')))).toBe(true);}
 await page.keyboard.press('Escape');await expect(page.locator('.account-toggle')).toBeFocused();
 await page.locator('.account-toggle').click();await page.getByRole('link',{name:'Personalisasi',exact:true}).click();await page.waitForURL('**/settings');
 await chooseLocale(page,'en');await chooseTheme(page,'light');await page.locator('.mobile-bottom-nav a[href="/home"]').click();await page.waitForURL('**/home');
 await page.locator('.draft-row').filter({hasText:'Catatan perangkat tetap utuh'}).getByRole('link').click();
 await expect(page.getByLabel('Title',{exact:true})).toHaveValue('Catatan perangkat tetap utuh');
 await page.setViewportSize({width:820,height:1180});await expect(page.getByLabel('Title',{exact:true})).toHaveValue('Catatan perangkat tetap utuh');
});
test('Settings personalizes staff account, follows device, and remains authenticated',async({page,browser})=>{
 const guest=await browser.newContext();expect((await guest.request.get((process.env.PORTAL_BASE_URL??'http://127.0.0.1:8000')+'/settings',{maxRedirects:0})).status()).toBe(302);await guest.close();
 await page.setViewportSize({width:390,height:844});await login(page);await page.locator('.account-toggle').click();await page.getByRole('link',{name:'Personalisasi',exact:true}).click();await page.waitForURL('**/settings');await expect(page.getByRole('heading',{name:'Personalisasi',exact:true})).toBeVisible();
 const saved=page.waitForResponse(r=>r.url().endsWith('/preferences')&&r.request().method()==='PATCH');await page.getByLabel('Tema tampilan',{exact:true}).selectOption('system');expect((await saved).status()).toBe(200);await page.emulateMedia({colorScheme:'dark'});await expect(page.locator('html')).toHaveAttribute('data-theme','dark');await page.emulateMedia({colorScheme:'light'});await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 await chooseLocale(page,'en');await expect(page.getByRole('heading',{name:'Settings',exact:true})).toBeVisible();await expect(page.getByLabel('Appearance',{exact:true})).toContainText('Follow device');for(const width of [320,390]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}await page.screenshot({path:'work/mobile-settings-390.png',fullPage:true});await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','en');await page.getByRole('link').filter({hasText:'Profile & security'}).click();await page.waitForURL('**/profile');await expect(page.getByRole('link',{name:/Personalize appearance/})).toBeVisible();await chooseLocale(page,'id');
});
test('showcase search and filter disclosure retain values and can reset without losing search',async({page})=>{
 await page.setViewportSize({width:390,height:844});await login(page);await page.goto('/showcase');await expect(page.locator('#showcase-filter-panel')).toBeHidden();await page.getByLabel('Cari pegawai atau pencapaian').fill('Irawan');await page.getByRole('button',{name:'Filter',exact:true}).click();await page.getByLabel('Filter departemen').selectOption('ADM');await expect(page).toHaveURL(/q=Irawan/);await expect(page).toHaveURL(/department=ADM/);await expect(page.locator('.showcase-card')).toHaveCount(1);await page.getByLabel('Filter kategori').selectOption('training');await expect(page).toHaveURL(/kind=training/);await page.locator('.filter-toggle').click();await expect(page.locator('#showcase-filter-panel')).toBeHidden();await expect(page.locator('.filter-count')).toHaveText('2');await expect(page.locator('.active-filter-summary')).toContainText('ADM');await page.locator('.showcase-card').click();await page.waitForURL(new RegExp("showcase/[0-9]+$"));await page.goBack();await expect(page.getByLabel('Cari pegawai atau pencapaian')).toHaveValue('Irawan');await page.locator('.filter-toggle').click();await page.getByRole('button',{name:'Reset filter',exact:true}).click();await expect(page.locator('.filter-count')).toHaveCount(0);await expect(page.getByLabel('Cari pegawai atau pencapaian')).toHaveValue('Irawan');await expect(page.locator('.showcase-card')).toHaveCount(1);
 const before=(await(await page.request.get('/notifications')).json()).count;await page.getByRole('button',{name:'Buka notifikasi',exact:true}).click();await expect(page.getByRole('dialog',{name:'Notifikasi',exact:true})).toBeVisible();await page.keyboard.press('Escape');expect((await(await page.request.get('/notifications')).json()).count).toBe(before);
});
