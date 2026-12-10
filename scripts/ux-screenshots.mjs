// UX plan evidence: same routes/viewports/themes before and after each step. QA 8090 only.
// node scripts/ux-screenshots.mjs <label> [route-filter]
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
const label=process.argv[2]??'shot',filter=process.argv[3];
const current=JSON.parse(await fs.readFile('.runtime/browser-current.json','utf8'));
if(!/^ut_portal_browser_\d+$/.test(current.database)||current.baseURL!=='http://127.0.0.1:8090')throw Error('QA 8090 only.');
const password=JSON.parse(await fs.readFile(path.join(current.directory,'environment.json'),'utf8')).DEMO_PASSWORD;
const base=current.baseURL,out=path.join('docs/evidence/ux-plan-2026-12',label);await fs.mkdir(out,{recursive:true});
const pages=[['login','/login',false],['landing','/',false],['home','/home'],['adm-dashboard','/adm/dashboard'],['vehicles','/vehicles'],['vehicle-request','/vehicle-requests/1'],['vehicle-request-pending','/vehicle-requests/2'],['cases','/cases'],['case-detail','/cases/1'],['vehicle-form','/vehicles/11/request'],['case-create','/cases/create?kind=finding'],['letter-detail','/letters/1'],['public-request','/public/requests'],['notification-center','/notification-center'],['st-list','/st/tasks'],['services','/services'],['notifications','/notifications']].filter(p=>!filter||p[0].includes(filter));
const browser=await chromium.launch({executablePath:process.env.PORTAL_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const heights={};
for(const theme of ['light','dark'])for(const [w,h] of [[1440,900],[390,844]]){
 const context=await browser.newContext({viewport:{width:w,height:h},colorScheme:theme,reducedMotion:'reduce'});
 const page=await context.newPage();
 await page.goto(base+'/login');await page.getByLabel('ID pegawai').fill('adh.demo');await page.getByLabel('Password',{exact:true}).fill(password);
 await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');
 const html=await (await page.request.get(base+'/home')).text();
 const prefs=JSON.parse(html.match(/<script data-page="app" type="application\/json">([\s\S]*?)<\/script>/)?.[1]??await page.evaluate(h=>new DOMParser().parseFromString(h,'text/html').querySelector('script[data-page="app"]').textContent,html)).props.preferences;
 const token=(await context.cookies()).find(c=>c.name==='XSRF-TOKEN').value;
 const saved=await page.request.patch(base+'/preferences',{data:{...prefs,theme,locale:'id',font_size:'medium'},headers:{'X-XSRF-TOKEN':decodeURIComponent(token),Accept:'application/json'}});if(saved.status()!==200)throw Error('prefs '+saved.status());
 for(const [name,route,auth=true] of pages){
  const p=auth?page:await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,reducedMotion:'reduce'});
  const response=await p.goto(base+route);await p.waitForLoadState('networkidle').catch(()=>{});await p.waitForTimeout(400);
  const file=`${name}-${w}-${theme}.png`;await p.screenshot({path:path.join(out,file),fullPage:true});
  heights[file]={status:response?.status(),height:await p.evaluate(()=>document.documentElement.scrollHeight)};
  if(!auth)await p.close();
 }
 await context.close();
}
await browser.close();
await fs.writeFile(path.join(out,'heights.json'),JSON.stringify(heights,null,1));
console.log(JSON.stringify(heights));
