import {test,expect} from '@playwright/test';

test('wheel over desktop record lists scrolls the page',async({page})=>{
 if(process.env.PORTAL_BROWSER_ISOLATED!=='true')throw Error('Requires the isolated browser runtime.');
 await page.setViewportSize({width:1366,height:450});
 await page.goto('/masuk');
 await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill('it_officer.demo');
 await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Masuk',exact:true}).click();
 await page.waitForURL('**/beranda');

 for(const path of ['/cases?kind=it&scope=team','/aset?scope=manage','/kelola/akun']){
  await page.goto(path);
  const list=page.locator('.record-table-wrap:visible').first();
  await expect(list).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollHeight>innerHeight+100)).toBe(true);
  const top=await list.evaluate(element=>element.getBoundingClientRect().top+scrollY);
  await page.evaluate(y=>{
   const remaining=document.documentElement.scrollHeight-innerHeight;
   scrollTo(0,Math.min(Math.max(0,y-120),Math.max(0,remaining-150)));
  },top);
  const before=await page.evaluate(()=>scrollY);
  const box=await list.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x+Math.min(box!.width/2,150),box!.y+Math.min(40,box!.height/2));
  await page.mouse.wheel(0,360);
  await expect.poll(()=>page.evaluate(()=>scrollY),{message:`Wheel did not scroll ${path}`}).toBeGreaterThan(before+50);
 }
});
