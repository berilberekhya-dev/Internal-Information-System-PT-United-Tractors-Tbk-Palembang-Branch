import {test,expect,type Page} from '@playwright/test';
import {chooseLocale,chooseTheme} from './helpers/preferences';
import {answerDiscard} from './helpers/portal-actions';

const widths=[320,360,375,390,412,430,600,759,760,768,820,1023,1024,1366,1920];
async function login(page:Page,id='it_officer'){
 await page.goto('/login');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(id+'.demo');await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');await chooseLocale(page,'id');
}
async function settled(page:Page){await expect(page.locator('main h1,.login-form h2').first()).toBeVisible();await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));}
async function fits(page:Page){
 const result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:Array.from(document.querySelectorAll<HTMLElement>('main *, .topbar *, .login *')).filter(el=>el.getClientRects().length&&el.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(el=>el.tagName+'.'+el.className)}));
 expect(result.scroll,JSON.stringify({url:page.url(),...result})).toBeLessThanOrEqual(result.width+1);
}

test('adaptive shell and content fit width, theme, language and short landscape',async({page})=>{
 test.setTimeout(240000);await login(page);
 for(const locale of ['id','en'] as const)for(const theme of ['light','dark'] as const){
  await chooseLocale(page,locale);await chooseTheme(page,theme);
  for(const width of widths){await page.setViewportSize({width,height:844});await settled(page);await fits(page);
   expect(await page.locator('.topbar-right').evaluate(el=>getComputedStyle(el).gap)).toBe('12px');
   const height=(await page.locator('.topbar').boundingBox())!.height;
   expect(await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-offset')))).toBeCloseTo(height,0);
  }
  for(const width of [600,844,1024]){await page.setViewportSize({width,height:360});await settled(page);await fits(page);await expect(page.locator('.topbar')).toHaveCSS('position','relative');
   expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--header-offset').trim())).toBe('0px');
  }
 }
 await page.setViewportSize({width:390,height:844});await chooseLocale(page,'id');await chooseTheme(page,'light');await page.screenshot({path:'.runtime/work/adaptive17-home-390.png',fullPage:true});
});

test('all page families and management forms reflow with sidebars and disclosures',async({browser})=>{
 test.setTimeout(300000);
 const families:[string,string[]][]=[
  ['it_officer',['/home','/services','/vehicles','/cases?kind=it&scope=team','/cases/create?kind=it','/assets?scope=manage','/assets?scope=manage&editor=asset','/stocktakes','/stocktakes?editor=stocktake','/admin/users','/admin/users?editor=user','/admin/data-readiness','/showcase','/information','/notification-center','/profile','/settings']],
  ['ga_officer',['/admin/vehicles','/admin/vehicles?editor=vehicle','/cases?kind=finding&scope=team']],
  ['adh',['/adm/dashboard','/letters']],['secretary',['/showcase/create','/information?editor=announcement']],
  ['security',['/security/vehicles']],['warehouse',['/vehicles/10/request']],['mechanic',['/departments/Service']],
 ];
 let visited=0;
 for(const [id,routes]of families){const context=await browser.newContext();const page=await context.newPage();const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await login(page,id);await chooseTheme(page,'light');
  const details=new Set<string>();
  for(const route of routes){const response=await page.goto(route);expect(response?.status(),route).toBe(200);await settled(page);
   if(route==='/information?editor=announcement')await page.getByRole('button',{name:'Tambah informasi',exact:true}).click();
   for(const href of await page.locator('main a[href]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')!)))if(/^\/(cases|vehicle-requests|stocktakes|showcase)\/\d+(\?|$)/.test(href))details.add(href);
   for(const width of [320,600,820,1024,1366]){await page.setViewportSize({width,height:width===820?360:844});await settled(page);await fits(page);visited++;
    if(width===1024&&await page.locator('.sidebar-brand-toggle').count()){await page.locator('.sidebar-brand-toggle').click();await settled(page);await fits(page);await page.locator('.topbar .sidebar-toggle').click();}
   }
   if(route==='/assets?scope=manage'){await page.setViewportSize({width:390,height:844});const card=page.locator('.record-card').first();const more=card.locator('details');await expect(more).not.toHaveAttribute('open');await expect(card.getByText('Serial number',{exact:true})).not.toBeVisible();await more.locator('summary').focus();await page.keyboard.press('Enter');await expect(card.getByText('Serial number',{exact:true})).toBeVisible();await fits(page);await page.screenshot({path:'.runtime/work/adaptive17-assets-390.png',fullPage:true});}
  }
  for(const route of [...details].slice(0,5)){expect((await page.goto(route))?.status(),route).toBe(200);await settled(page);for(const width of [320,820,1366]){await page.setViewportSize({width,height:width===820?360:844});await settled(page);await fits(page);visited++;}}
  await page.goto('/home');await chooseLocale(page,'en');await chooseTheme(page,'dark');
  for(const route of routes){expect((await page.goto(route))?.status(),route).toBe(200);await settled(page);for(const width of [320,820]){await page.setViewportSize({width,height:width===820?360:844});await settled(page);await fits(page);visited++;}}
  expect(errors,id).toEqual([]);await context.close();
 }
 console.log('Adaptive page/viewport samples:',visited);
});

test('editing and resizing preserve form state and release drawer lock; dialogs fit visual viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});await login(page);
 await page.goto('/assets?scope=manage');await page.getByRole('button',{name:'Daftarkan perangkat saya',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Daftarkan perangkat saya',exact:true});await expect(dialog).toBeVisible();await dialog.getByLabel('Nomor aset').fill('QA-responsive-unsaved');
 await expect(page.locator('.mobile-bottom-nav')).toHaveCSS('position','static');
 await page.setViewportSize({width:390,height:360});await expect(dialog.getByLabel('Nomor aset')).toHaveValue('QA-responsive-unsaved');await fits(page);
 const bounds=(await dialog.boundingBox())!;expect(bounds.y).toBeGreaterThanOrEqual(0);expect(bounds.y+bounds.height).toBeLessThanOrEqual(360);
 await page.keyboard.press('Escape');await answerDiscard(page,true);await expect(dialog).not.toBeVisible();await expect(page.locator('.mobile-bottom-nav')).toHaveCSS('position','fixed');
 await page.setViewportSize({width:390,height:844});await page.locator('.topbar .sidebar-toggle').click();await page.setViewportSize({width:1366,height:844});await expect(page.locator('.main-shell')).not.toHaveAttribute('inert');expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
 await page.setViewportSize({width:390,height:844});await expect(page.locator('.sidebar')).not.toHaveClass(/open/);
 await page.screenshot({path:'.runtime/work/adaptive17-dialog-return.png'});
});

test('login stays reachable at all widths, with larger text and a short viewport',async({page})=>{
 for(const theme of ['light','dark']as const){await page.emulateMedia({colorScheme:theme});await page.goto('/login');
  for(const width of widths){await page.setViewportSize({width,height:844});await settled(page);await fits(page);if(width<760)expect(await page.locator('.login').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(1);}
  await page.setViewportSize({width:320,height:360});await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('temporary-unsaved');await page.getByLabel('Password',{exact:true}).focus();await fits(page);await expect(page.getByRole('button',{name:'Masuk',exact:true})).toBeEnabled();
  await page.addStyleTag({content:'body{font-size:200%} .login-form h2,.login-form p,.login-form label{font-size:200%}'});await fits(page);await page.getByRole('button',{name:'Masuk',exact:true}).scrollIntoViewIfNeeded();await page.screenshot({path:`.runtime/work/adaptive17-login-${theme}-short.png`});
 }
});

test('long editorial text expands while warnings and identity remain visible',async({page})=>{
 await page.setViewportSize({width:320,height:844});await login(page);
 const text='Informasi panjang untuk pemeriksaan tata letak. '.repeat(14)+'X'.repeat(120);
 await page.route('**/information',async route=>{
  if(!route.request().headers()['x-inertia'])return route.continue();
  const response=await route.fetch(),data=await response.json();data.props.records.data[0].description=text;
  data.props.auth.user.name='NamaPegawai'.repeat(12);data.props.auth.user.role_name='Jabatan panjang untuk pengujian tampilan';
  await route.fulfill({response,json:data});
 });
 await page.locator('.topbar .sidebar-toggle').click();const info=page.getByRole('button',{name:'Informasi',exact:true});if(await info.getAttribute('aria-expanded')==='false')await info.click();await page.locator('.nav-link[href="/information"]').click();await page.waitForURL('**/information');
 const disclosure=page.locator('.secondary-text-compact details').first();await expect(disclosure).not.toHaveAttribute('open');await disclosure.locator('summary').focus();await page.keyboard.press('Enter');await expect(disclosure.locator('p')).toHaveText(text);await fits(page);
 await expect(page.locator('.header-user')).toContainText('NamaPegawai'.repeat(12));
 await page.addStyleTag({content:':root{--safe-left:20px;--safe-right:20px} main :is(p,h2,dt,dd){font-size:200%}'});await fits(page);
 await page.setViewportSize({width:1366,height:844});await settled(page);await fits(page);await expect(page.locator('.secondary-text-wide').first()).toHaveText(text);
});

test('keyboard viewport constrains dialog and pinch zoom preserves its geometry',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  const visual=Object.assign(new EventTarget(),{height:844,width:390,offsetTop:0,offsetLeft:0,scale:1});
  Object.defineProperty(window,'visualViewport',{value:visual,configurable:true});
 });
 await login(page);await page.goto('/assets?scope=manage');await page.getByRole('button',{name:'Daftarkan perangkat saya',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Daftarkan perangkat saya',exact:true});await dialog.getByLabel('Nomor aset').focus();
 await expect.poll(()=>dialog.evaluate(el=>el.getAnimations().every(animation=>animation.playState==='finished'))).toBe(true);
 await page.evaluate(()=>{Object.assign(window.visualViewport!,{height:320,offsetTop:40});window.visualViewport!.dispatchEvent(new Event('resize'));});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--dialog-viewport-height'))).toBe('320px');
 const before=(await dialog.boundingBox())!;expect(before.y).toBeGreaterThanOrEqual(40);expect(before.y+before.height).toBeLessThanOrEqual(360);
 await expect(dialog.getByRole('button',{name:'Tutup',exact:true})).toBeVisible();
 await page.evaluate(()=>{Object.assign(window.visualViewport!,{scale:2,height:160,offsetTop:80});window.visualViewport!.dispatchEvent(new Event('resize'));});
 await settled(page);const zoomed=(await dialog.boundingBox())!;expect(Math.abs(zoomed.y-before.y)).toBeLessThan(1);expect(Math.abs(zoomed.height-before.height)).toBeLessThan(1);
 expect(await page.evaluate(()=>document.documentElement.style.getPropertyValue('--dialog-viewport-height'))).toBe('320px');
 await page.evaluate(()=>{Object.assign(window.visualViewport!,{scale:1,height:844,offsetTop:0});window.visualViewport!.dispatchEvent(new Event('resize'));});
 await page.keyboard.press('Escape');await expect(page.locator('.mobile-bottom-nav')).toHaveCSS('position','fixed');
});
