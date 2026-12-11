import {expect,type Page} from '@playwright/test';
async function settled(page:Page){await page.locator('.login-form,.ut-main').first().waitFor();await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));}
// Matrix/fixture setup configures preferences before entering a workflow.
// User-facing preference tests use the real Settings controls below.
async function configure(page:Page,patch:{theme?:'light'|'dark';locale?:'id'|'en'}){
 const response=await page.request.get(page.url());
 expect(response.status()).toBe(200);
 const preferences=await page.evaluate(html=>JSON.parse(new DOMParser().parseFromString(html,'text/html').querySelector('script[data-page="app"]')!.textContent!).props.preferences,await response.text());
 const token=(await page.context().cookies()).find(cookie=>cookie.name==='XSRF-TOKEN')!.value;
 const saved=await page.request.patch('/preferences',{data:{...preferences,...patch},headers:{'X-XSRF-TOKEN':decodeURIComponent(token),Accept:'application/json'}});
 expect(saved.status()).toBe(200);await page.reload();await settled(page);
}
export async function chooseLocale(page:Page,value:'id'|'en'){
 await settled(page);
 // On WebKit, the login navigate event can apply account preferences after html.lang was observed.
 // Synchronize with server truth before deciding that the requested locale is already active.
 const response=await page.request.get(page.url());expect(response.status()).toBe(200);
 const prefs=await page.evaluate(html=>JSON.parse(new DOMParser().parseFromString(html,'text/html').querySelector('script[data-page="app"]')!.textContent!).props.preferences,await response.text());
 await expect(page.locator('html')).toHaveAttribute('lang',prefs.locale);
 if(prefs.locale===value)return;
 if(new URL(page.url()).pathname!=='/settings'){await configure(page,{locale:value});return;}
 const savedResponse=page.waitForResponse(r=>r.url().endsWith('/preferences')&&r.request().method()==='PATCH');
 await page.locator('select[aria-label="Bahasa"],select[aria-label="Language"]').selectOption(value);expect((await savedResponse).status()).toBe(200);await expect(page.locator('html')).toHaveAttribute('lang',value);
}
export async function chooseTheme(page:Page,mode:'light'|'dark'){
 await settled(page);
 if(await page.locator('html').getAttribute('data-theme')===mode)return;
 if(new URL(page.url()).pathname!=='/settings'){await configure(page,{theme:mode});return;}
 const savedResponse=page.waitForResponse(r=>r.url().endsWith('/preferences')&&r.request().method()==='PATCH');
 await page.getByLabel(/Tema tampilan|Appearance/).selectOption(mode);expect((await savedResponse).status()).toBe(200);await expect(page.locator('html')).toHaveAttribute('data-theme',mode);
}
