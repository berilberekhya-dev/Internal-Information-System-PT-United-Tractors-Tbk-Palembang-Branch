import {openAccount} from './helpers/portal-actions';
import fs from 'node:fs';
import {test,expect,type Page} from '@playwright/test';
import {chooseLocale} from './helpers/preferences';
const directory='.runtime/prepilot-adm/ux-enhancement-evidence/screenshots';
const engine=process.env.PORTAL_BROWSER_ENGINE??'chromium';
test.use({trace:'off'});
async function login(page:Page,id:string){await page.goto('/masuk');await page.getByLabel(/ID pegawai|Employee ID/).fill(id);await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:/^(Masuk|Sign in)$/}).click();await page.waitForURL('**/beranda');await chooseLocale(page,'id');}
async function preferences(page:Page,theme='light',font_size='medium',locale='id'){await page.waitForLoadState('networkidle');const token=decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value);expect((await page.request.patch('/preferences',{data:{theme,locale,font_size},headers:{Accept:'application/json','X-XSRF-TOKEN':token}})).ok()).toBe(true);await page.reload();}
async function capture(page:Page,name:string){await page.locator('h1,h2').first().waitFor();await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>('.ut-logo')).map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});})));});await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);fs.mkdirSync(directory,{recursive:true});await page.screenshot({path:directory+'/'+engine+'-'+name+'.png',fullPage:true});}

test('fresh deep link returns to its module and notification detail returns to notification center',async({page,context})=>{
 await login(page,'adh.demo');await page.goto('/cases?kind=it&scope=all&status=open');const first=page.locator('a.row-link-target').filter({visible:true}).first();await first.click();await expect(page).toHaveURL(/\/cases\/\d+(\?|$)/);const path=new URL(page.url()).pathname;
 const fresh=await context.newPage();await fresh.goto(path);await fresh.getByRole('button',{name:'Kembali ke daftar',exact:true}).click();await expect(fresh).toHaveURL(/\/cases\?kind=it&scope=all$/);await fresh.close();
 await page.goto('/kotak-masuk');const response=await page.request.get(page.url());const data=await page.evaluate(html=>JSON.parse(new DOMParser().parseFromString(html,'text/html').querySelector('script[data-page="app"]')!.textContent!).props.records.data as {payload:{href:string}}[],await response.text());const index=data.findIndex(record=>/^\/(cases|vehicle-requests)\/\d+/.test(record.payload.href));expect(index).toBeGreaterThanOrEqual(0);await page.locator('.notification-open').nth(index).click();await expect(page).toHaveURL(new RegExp('/(cases|vehicle-requests)/\\d+'));await page.getByRole('button',{name:'Kembali ke notifikasi',exact:true}).click();await expect(page).toHaveURL(/\/kotak-masuk$/);
 await page.goto('/vehicles?action=create');await page.locator('.fleet-card').first().getByRole('link',{name:'Ajukan',exact:true}).click();await expect(page).toHaveURL(/\/vehicles\/\d+\/request$/);await page.getByRole('button',{name:'Kembali ke daftar',exact:true}).click();await expect(page).toHaveURL(/\/vehicles\?action=create$/);
});

test('visual review captures task home forms details notifications login and long header',async({browser})=>{
 test.setTimeout(120000);const page=await browser.newPage({viewport:{width:1366,height:900}});await login(page,'secretary.demo');await preferences(page);await page.goto('/beranda');await capture(page,'home-secretary-1366');await page.setViewportSize({width:390,height:844});await capture(page,'home-secretary-390');await page.goto('/surat');await page.getByRole('link',{name:'Tambah register',exact:true}).click();await capture(page,'letter-form-390');await page.goto('/pengaturan');await preferences(page,'light','large');await page.setViewportSize({width:320,height:844});const menu=await openAccount(page);await menu.locator('.ut-menu-who strong').evaluate(el=>el.textContent='Nama pengguna sangat panjang tanpa memotong identitas');await menu.locator('.ut-menu-who span').evaluate(el=>el.textContent='Jabatan Administrasi dengan Tanggung Jawab yang Panjang');await capture(page,'settings-large-long-header-320');await page.keyboard.press('Escape');await page.close();
 const adh=await browser.newPage({viewport:{width:1366,height:900}});await login(adh,'adh.demo');await preferences(adh,'dark');await adh.goto('/beranda');await capture(adh,'home-adh-dark-1366');await adh.goto('/kotak-masuk');await capture(adh,'notifications-dark-1366');await adh.setViewportSize({width:390,height:844});await preferences(adh,'light','large');await capture(adh,'notifications-large-390');await adh.goto('/cases?kind=it&scope=all&status=open');await adh.locator('a.row-link-target').filter({visible:true}).first().click();await capture(adh,'case-detail-large-390');await adh.close();
 const guest=await browser.newPage({viewport:{width:1366,height:900}});await guest.goto('/masuk');await capture(guest,'login-1366');await guest.setViewportSize({width:390,height:450});await capture(guest,'login-short-390');await guest.close();
});

test('final form return controls and management forms reflow at each breakpoint',async({browser,playwright,browserName})=>{
 test.setTimeout(600000);let checks=0;const errors:string[]=[],loadErrors:string[]=[];
 const groups:Record<string,string[]>={'adh.demo':['/cases/create?kind=it','/vehicles/10/request','/cases/1','/vehicle-requests/1'],'it_officer.demo':['/aset?scope=manage&editor=asset','/kelola/akun?editor=user','/aset/stock-opname?editor=stocktake'],'ga_officer.demo':['/kelola/kendaraan?editor=vehicle'],'secretary.demo':['/information']};
 for(const [id,paths] of Object.entries(groups)){
  // Bound the browser process lifetime during hundreds of hard navigations on Windows.
  const isolated=browserName==='chromium'?await playwright.chromium.launch({executablePath:process.env.PORTAL_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe'}):null;
  try{const page=await (isolated??browser).newPage({baseURL:process.env.PORTAL_BASE_URL});page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>{if(r.url().includes('/build/'))loadErrors.push(new URL(r.url()).pathname+': '+r.failure()?.errorText);});await login(page,id);
  for(const size of ['small','medium','large'])for(const [theme,locale] of [['light','id'],['dark','en']]){
   await preferences(page,theme,size,locale);
   for(const path of paths){await page.waitForLoadState('networkidle');expect((await page.goto(path))?.status()).toBe(200);await page.locator('main h1').first().waitFor().catch(()=>{throw Error(JSON.stringify({path,id,size,theme,locale,errors,loadErrors}));});if(path==='/information')await page.getByRole('button',{name:/^(Tambah informasi|Add information)$/}).click();await expect(page.locator('html')).toHaveAttribute('data-font-size',size);
    for(const width of [320,390,600,759,760,820,1023,1024,1366,1920]){await page.setViewportSize({width,height:width===820?450:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);checks++;}
    for(const input of await page.locator('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea').all())if(await input.isVisible())expect(await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
   }
  }await page.waitForLoadState('networkidle');await page.close();}finally{await isolated?.close();}
 }
 fs.writeFileSync('.runtime/prepilot-adm/ux-enhancement-evidence/delta-layout-'+engine+'.json',JSON.stringify({checks,fonts:3,variants:['light-id','dark-en'],widths:10,page_errors:errors}));expect(errors).toEqual([]);
});
