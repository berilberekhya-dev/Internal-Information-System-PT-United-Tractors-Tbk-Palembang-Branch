import {test,expect,type Page} from '@playwright/test';
import {chooseLocale,chooseTheme} from './helpers/preferences';

async function login(page:Page){await page.goto('/login');await chooseLocale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('ar_officer.demo');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');}
async function noOverflow(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}

test('brand follows navigation at every breakpoint, theme and language',async({page})=>{
 test.setTimeout(360000);await login(page);
 for(const width of [320,390,600,768,820,1024,1366,1920]){
  await page.setViewportSize({width,height:844});
  for(const locale of ['id','en'] as const)for(const theme of ['light','dark'] as const){
   await chooseLocale(page,locale);await chooseTheme(page,theme);
   if(width>=1024&&await page.locator('.sidebar-brand-toggle').count())await page.locator('.sidebar-brand-toggle').click();
   await expect(page.locator('.topbar .ut-logo')).toHaveAttribute('src',width<760?'/branding/ut-icon.png':theme==='dark'?'/branding/ut-white.png':'/branding/ut-logo.png');
   await expect(page.locator('.topbar .preference-controls')).toHaveCount(0);
   await expect(page.locator('.topbar-location')).toHaveCount(0);
   await expect(page.locator('.header-user')).toContainText('Kukuh');
   await expect(page.locator('.header-user b')).toHaveText('Account Receivable Officer');
   if(width<760){await expect(page.locator('.topbar .notification-toggle')).toHaveCount(0);expect((await page.locator('.topbar').boundingBox())!.height).toBeGreaterThanOrEqual(64);}
   else{const gap=await page.locator('.topbar-right').evaluate(el=>getComputedStyle(el).gap);expect(gap).toBe('12px');}
   await noOverflow(page);
   if((width===390||width===1366)&&locale==='id')await page.screenshot({path:`.runtime/work/header16-${width}-${theme}-closed.png`});
   await page.locator('.topbar .sidebar-toggle').click();
   await expect(page.locator('.sidebar')).toHaveClass(/open/);
   await expect(page.locator('.topbar .ut-logo')).toHaveCount(0);
   await expect(page.locator('.sidebar .ut-logo')).toHaveAttribute('src',theme==='dark'?'/branding/ut-white.png':'/branding/ut-logo.png');
   await expect(page.locator('.sidebar .branch-caption')).toHaveCSS('font-size','13px');
   if(width>=1024)await expect(page.locator('.sidebar-brand-toggle')).toBeFocused();
   else expect(await page.evaluate(()=>document.body.style.overflow)).toBe('hidden');
   await noOverflow(page);await page.locator('.sidebar-brand-toggle').click();
   await expect(page.locator('.topbar .sidebar-toggle')).toBeFocused();
   expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
  }
 }
 await page.reload();await expect(page.locator('.app-shell')).toHaveClass(/sidebar-hidden/);
});

test('phone identity can wrap and drawer restores focus after Escape and resize',async({page})=>{
 await page.setViewportSize({width:320,height:844});await login(page);
 await page.route('**/showcase',async route=>{
  if(!route.request().headers()['x-inertia'])return route.continue();
  const response=await route.fetch();const data=await response.json();
  data.props.auth.user.name='Pegawai Pengujian Identitas dengan Nama Panjang';
  data.props.auth.user.role_name='Account Receivable Officer dengan Tanggung Jawab Administrasi';
  await route.fulfill({response,json:data});
 });
 await page.locator('.mobile-bottom-nav button').last().click();
 // Only the work group starts open; showcase lives in Informasi.
 const info=page.getByRole('button',{name:'Informasi',exact:true});if(await info.getAttribute('aria-expanded')==='false')await info.click();
 await page.locator('.nav-link[href="/showcase"]').click();await page.waitForURL('**/showcase');
 await expect(page.locator('.header-user')).toContainText('Pegawai Pengujian Identitas dengan Nama Panjang');
 await noOverflow(page);expect((await page.locator('.topbar').boundingBox())!.height).toBeGreaterThan(64);
 await page.locator('.topbar .sidebar-toggle').click();await page.keyboard.press('Escape');
 await expect(page.locator('.topbar .sidebar-toggle')).toBeFocused();
 await page.locator('.topbar .sidebar-toggle').click();
 await page.setViewportSize({width:1366,height:844});
 await expect(page.locator('.main-shell')).not.toHaveAttribute('inert');
 expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');await noOverflow(page);
});

test('login branding uses the same branch caption and has no quick preferences',async({page})=>{
 for(const theme of ['light','dark'] as const){
  await page.emulateMedia({colorScheme:theme});await page.goto('/login');
  await expect(page.locator('.preference-controls')).toHaveCount(0);
  await expect(page.locator('.login-brand .branch-caption')).toHaveCSS('font-size','13px');
  await expect(page.locator('.login-brand .ut-logo')).toHaveAttribute('src','/branding/ut-white.png');
  for(const width of [320,390,768,1366]){await page.setViewportSize({width,height:844});await noOverflow(page);}
  await page.screenshot({path:`.runtime/work/header16-login-${theme}.png`});
 }
});
