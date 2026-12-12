import {test,expect,type Page} from '@playwright/test';
import {chooseLocale,chooseTheme} from './helpers/preferences';
const widths=[320,360,375,390,412,430,600,759,760,768,820,1023,1024,1366,1920];
async function login(page:Page,role:string){await page.goto('/masuk');await chooseLocale(page,'id');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(role+'.demo');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/beranda');}
test('ADM all page families and management forms fit every required width in four preference combinations',async({browser})=>{
 test.setTimeout(1800000);let checks=0;
 const groups:[string,string[]][]=[
  ['it_officer',['/beranda','/layanan','/profile','/pengaturan','/vehicles','/vehicles/10/request','/cases?kind=it&scope=team','/cases/create?kind=it','/aset?scope=mine','/aset?scope=manage','/aset?scope=manage&editor=asset','/aset/stock-opname','/aset/stock-opname/1','/aset/stock-opname?editor=stocktake','/kelola/akun','/kelola/akun?editor=user','/kelola/akun?editor=team','/kelola/kesiapan-data','/kotak-masuk']],
  ['ga_officer',['/kelola/kendaraan','/kelola/kendaraan?editor=vehicle','/cases?kind=finding&scope=team','/cases/create?kind=finding']],
  ['adh',['/dasbor','/departments/Sparepart','/vehicle-requests/1','/cases/1','/surat']],
  ['secretary',['/information','/information?editor=announcement','/showcase','/showcase/1','/showcase/create']],
  ['security',['/security/vehicles']],
 ];
 for(const [role,routes]of groups){const page=await browser.newPage();const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await login(page,role);
  for(const locale of ['id','en'] as const)for(const theme of ['light','dark'] as const){await page.goto('/beranda');await chooseLocale(page,locale);await chooseTheme(page,theme);
   for(const route of routes){await page.waitForLoadState('networkidle');const response=await page.goto(route);await page.waitForLoadState('networkidle');expect(response?.status(),role+' '+route).toBe(200);await expect(page.locator('main h1')).toBeVisible();
    if(route.includes('editor=announcement'))await page.getByRole('button',{name:locale==='id'?'Tambah informasi':'Add information',exact:true}).click();
    for(const width of widths){await page.setViewportSize({width,height:844});await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),role+' '+route+' '+locale+' '+theme+' '+width).toBe(true);checks++;}
    await page.setViewportSize({width:820,height:390});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);checks++;
   }
  }
  expect(errors,role).toEqual([]);await page.close();
 }
 console.log('ADM all-family layout checks: '+checks);
});
