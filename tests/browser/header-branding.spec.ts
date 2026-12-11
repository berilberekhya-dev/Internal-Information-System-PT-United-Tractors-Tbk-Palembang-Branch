import {test,expect,type Page} from '@playwright/test';
import {chooseLocale,chooseTheme} from './helpers/preferences';
import {mainNav,openAccount} from './helpers/portal-actions';

async function login(page:Page){await page.goto('/masuk');await chooseLocale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('ar_officer.demo');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/beranda');await chooseLocale(page,'id');}
async function noOverflow(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}

// DEC-072 replaces the header of DEC-044 with the frame of spec 01: the UT mark on the bingkai rail from 1024px, a header with
// the mark and the account below it, the bottom bar, and the identity in the account menu. Theme and language stay in Pengaturan.
test('the frame shows the mark, the identity and the navigation at every breakpoint, theme and language',async({page})=>{
 test.setTimeout(360000);await login(page);
 for(const width of [320,390,600,768,820,1024,1366,1920]){
  await page.setViewportSize({width,height:844});
  for(const locale of ['id','en'] as const)for(const theme of ['light','dark'] as const){
   await chooseLocale(page,locale);await chooseTheme(page,theme);
   await page.goto('/beranda');
   await expect(page.locator('.preference-controls')).toHaveCount(0);
   if(width>=1024){
    await expect(page.locator('.ut-rail')).toBeVisible();await expect(page.locator('.ut-rail-top img')).toHaveAttribute('src','/branding/ut-icon.png');
    await expect(page.locator('.ut-appbar')).toBeHidden();await expect(page.locator('.ut-bottombar')).toBeHidden();
    expect((await page.locator('.ut-rail').boundingBox())!.width).toBe(88);
   }else{
    await expect(page.locator('.ut-appbar')).toBeVisible();await expect(page.locator('.ut-appbar-brand img')).toHaveAttribute('src','/branding/ut-icon.png');
    await expect(page.locator('.ut-rail')).toBeHidden();await expect(page.locator('.ut-bottombar')).toBeVisible();
    expect((await page.locator('.ut-appbar').boundingBox())!.height).toBeGreaterThanOrEqual(64);
    expect((await page.locator('.ut-bottombar .ut-nav').boundingBox())!.height).toBeGreaterThanOrEqual(64);
    if(width>=640)await expect(page.locator('.ut-account-name')).toContainText('Kukuh');
   }
   await expect(mainNav(page).getByRole('link')).toHaveCount(4);await expect(mainNav(page).locator('button.ut-nav-item')).toHaveCount(1);
   const account=await openAccount(page);await expect(account.locator('.ut-menu-who')).toContainText('Kukuh');await expect(account.locator('.ut-menu-who')).toContainText('Account Receivable Officer');
   await expect(account.locator('.preference-controls')).toHaveCount(0);await page.keyboard.press('Escape');await expect(page.locator('.ut-account:visible')).toBeFocused();
   await noOverflow(page);
   if((width===390||width===1366)&&locale==='id')await page.screenshot({path:`.runtime/work/frame-${width}-${theme}.png`});
  }
 }
});

test('a long name wraps in the account menu, the frame does not overflow and focus returns after Escape and resize',async({page})=>{
 await page.setViewportSize({width:320,height:844});await login(page);
 await page.route('**/showcase',async route=>{
  if(!route.request().headers()['x-inertia'])return route.continue();
  const response=await route.fetch();const data=await response.json();
  data.props.auth.user.name='Pegawai Pengujian Identitas dengan Nama Panjang';
  data.props.auth.user.role_name='Account Receivable Officer dengan Tanggung Jawab Administrasi';
  await route.fulfill({response,json:data});
 });
 await mainNav(page).locator('button.ut-nav-item').click();await page.getByRole('dialog',{name:'Lainnya'}).getByRole('link',{name:'Pelatihan dan pencapaian'}).click();await page.waitForURL('**/showcase');
 await noOverflow(page);
 const account=await openAccount(page);await expect(account.locator('.ut-menu-who')).toContainText('Pegawai Pengujian Identitas dengan Nama Panjang');
 await noOverflow(page);await page.keyboard.press('Escape');await expect(page.locator('.ut-account:visible')).toBeFocused();
 await page.setViewportSize({width:1366,height:844});
 await expect(page.locator('.ut-rail')).toBeVisible();await expect(page.locator('.ut-appbar')).toBeHidden();
 expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');await noOverflow(page);
});

test('login branding uses the same branch caption and has no quick preferences',async({page})=>{
 for(const theme of ['light','dark'] as const){
  await page.emulateMedia({colorScheme:theme});await page.goto('/masuk');
  await expect(page.locator('.preference-controls')).toHaveCount(0);
  await expect(page.locator('.login-brand .branch-caption')).toHaveCSS('font-size','12px');
  await expect(page.locator('.login-brand .ut-logo')).toHaveAttribute('src','/branding/ut-white.png');
  for(const width of [320,390,768,1366]){await page.setViewportSize({width,height:844});await noOverflow(page);}
  await page.screenshot({path:`.runtime/work/header16-login-${theme}.png`});
 }
});
