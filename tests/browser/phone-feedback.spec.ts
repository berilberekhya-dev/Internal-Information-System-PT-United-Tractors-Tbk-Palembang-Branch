import {answerDiscard} from './helpers/portal-actions';
import {test,expect,type Page,type Route} from '@playwright/test';
import {chooseLocale,chooseTheme} from './helpers/preferences';

if(process.env.PORTAL_BROWSER_ENGINE!=='webkit')test.use({launchOptions:{executablePath:process.env.PORTAL_CHROME??'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--host-resolver-rules=MAP qa-http.test 127.0.0.1','--no-proxy-server']}});
const evidence='storage/app/demo-evidence.jpg';
async function login(page:Page,role='it_officer',origin=''){
 await page.goto(origin+'/login');await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(role+'.demo');
 await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
 await page.getByRole('button',{name:'Masuk',exact:true}).click();await page.waitForURL('**/home');
 if(!origin)await chooseLocale(page,'id');
}
async function createTicket(page:Page){
 await page.goto('/cases/create?kind=it');const title='Phone feedback '+Date.now();
 await page.getByLabel('Judul',{exact:true}).fill(title);
 await page.getByLabel('Deskripsi',{exact:true}).fill('Pengujian QA penanganan tiket IT.');
 await page.getByLabel('Jenis Perangkat',{exact:true}).selectOption('PC');
 await page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/}).click();await page.waitForURL(/\/cases\/\d+$/);
 return new URL(page.url()).pathname;
}
async function pageData(page:Page){
 const html=await (await page.request.get(page.url())).text();
 return page.evaluate(source=>JSON.parse(new DOMParser().parseFromString(source,'text/html').querySelector('script[data-page="app"]')!.textContent!),html);
}
async function assignSelf(page:Page){
 const data=await pageData(page);await page.getByLabel('Tentukan PIC').selectOption(String(data.props.auth.user.id));
 await page.locator('#case-handling').getByRole('button',{name:'Tetapkan PIC',exact:true}).click();
 await expect(page.getByLabel('Pekerjaan yang diselesaikan')).toBeVisible();
}

test('shared vehicle submits from insecure HTTP without randomUUID and keeps its submission key',async({page})=>{test.skip(process.env.PORTAL_BROWSER_ENGINE==='webkit','Insecure hostname resolver override is Chromium only.');
 // The hostname is resolved locally by Chromium; QA stays bound to loopback.
 await page.setViewportSize({width:390,height:844});const origin='http://qa-http.test:8090';
 await login(page);await page.goto(origin+'/login');
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await login(page,'it_officer',origin);
 expect(await page.evaluate(()=>({secure:isSecureContext,uuid:typeof crypto.randomUUID}))).toEqual({secure:false,uuid:'undefined'});
 await page.goto(origin+'/vehicles/11/request');await expect(page.getByLabel('Tujuan pemakaian')).toBeVisible();
 const purpose='QA HTTP pemakaian mobil bersama '+Date.now();await page.getByLabel('Tujuan pemakaian').fill(purpose);
 await page.getByLabel('Kilometer saat pemeriksaan',{exact:true}).fill('1700');
 await page.getByRole('button',{name:'Lanjut',exact:true}).click();
 for(const radio of await page.getByRole('radio',{name:'Baik',exact:true}).all())await radio.check();
 await page.getByLabel('Waktu istirahat sebelum aktivitas').selectOption('gt6');
 for(const checkbox of await page.locator('.fitness-grid input[type=checkbox]').all())await checkbox.check();
 await page.getByLabel('Kesimpulan kondisi unit').selectOption('fit');
 await page.locator('input[type=file][multiple]').setInputFiles(evidence);
 await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);
 await page.getByRole('button',{name:'Lanjut',exact:true}).click();
 for(const checkbox of await page.locator('.consent-block input').all())await checkbox.check();
 await expect.poll(()=>page.evaluate(async value=>(await(await fetch('/drafts')).json()).items.find((d:{payload:{purpose?:string}})=>d.payload.purpose===value)?.payload.step,purpose)).toBe(2);
 const saved=await page.evaluate(async value=>(await(await fetch('/drafts')).json()).items.find((d:{payload:{purpose?:string}})=>d.payload.purpose===value),purpose);
 await page.setViewportSize({width:320,height:700});await page.setViewportSize({width:390,height:844});
 await page.goto(origin+saved.resume_url);await expect(page.locator('.consent-block input:checked')).toHaveCount(0);
 for(const checkbox of await page.locator('.consent-block input').all())await checkbox.check();
 let key='';await page.route('**/vehicle-requests',async route=>{if(route.request().method()==='POST'){key=route.request().postData()?.match(/name="submission_key"\r\n\r\n([^\r]+)/)?.[1]??'';}await route.continue();});
 await page.getByRole('button',{name:'Kirim pengajuan',exact:true}).click();await page.getByRole('button',{name:'Ya, kirim',exact:true}).click();
 await page.waitForURL(/\/vehicle-requests\/\d+$/);expect(key).toBe(saved.payload.submission_key);expect(key).toMatch(/^[0-9a-f-]{36}$/);expect(errors).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('ADH ticket resolves without photo, recovers network failure and requires reporter verification',async({browser})=>{
 const reporterContext=await browser.newContext({viewport:{width:390,height:844}}),workerContext=await browser.newContext({viewport:{width:390,height:844}});
 const reporter=await reporterContext.newPage(),worker=await workerContext.newPage();
 try{
  await login(reporter,'adh');const path=await createTicket(reporter);
  await login(worker);await worker.goto(path);await assignSelf(worker);
  let dialogs=0;worker.on('dialog',async d=>{dialogs++;await d.dismiss();});
  await worker.getByLabel('Pekerjaan yang diselesaikan').fill('dah selesai ya');
  await worker.route('**/resolve',r=>r.abort());await worker.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
  await expect(worker.locator('.navigation-error')).toBeVisible();
  await expect(worker.getByRole('button',{name:'Kirim untuk verifikasi',exact:true})).toBeEnabled();
  await expect(worker.getByLabel('Pekerjaan yang diselesaikan')).toHaveValue('dah selesai ya');
  await worker.unroute('**/resolve');await worker.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
  await expect(worker.getByText('Hasil menunggu konfirmasi pelapor.',{exact:true})).toBeVisible();expect(dialogs).toBe(0);
  const data=await pageData(worker);expect(data.props.record.status).toBe('open');expect(data.props.record.stage).toBe('awaiting_verification');
  expect(data.props.record.events.filter((e:{action:string})=>e.action==='resolved')).toHaveLength(1);
  await reporter.goto(path);await reporter.getByRole('button',{name:'Masalah selesai & aman',exact:true}).click();
  await reporter.getByRole('button',{name:'Ya, selesai & aman',exact:true}).click();
  await expect(reporter.getByText('Hasil diterima oleh pelapor.',{exact:true})).toBeVisible();
 }finally{await reporterContext.close();await workerContext.close();}
});

test('server action errors stay visible, busy clears, and IT photos remain supported',async({page})=>{
 await login(page);const path=await createTicket(page);await assignSelf(page);
 const before=await pageData(page);await page.getByLabel('Pekerjaan yang diselesaikan').fill('dah selesai ya');
 await page.route('**/resolve',route=>route.fulfill({status:200,headers:{'Content-Type':'application/json','X-Inertia':'true'},body:JSON.stringify({...before,url:path,props:{...before.props,errors:{action:'QA server action rejection'}}})}));
 await page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
 await expect(page.locator('.form-errors')).toContainText('QA server action rejection');
 await expect(page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true})).toBeEnabled();
 await expect(page.getByLabel('Pekerjaan yang diselesaikan')).toHaveValue('dah selesai ya');
 await page.unroute('**/resolve');await page.locator('input[type=file][multiple]').setInputFiles(evidence);
 await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);
 await page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
 await expect(page.getByText('Hasil menunggu konfirmasi pelapor.',{exact:true})).toBeVisible();
 const after=await pageData(page);expect(after.props.record.attachments.filter((a:{phase:string})=>a.phase==='resolution')).toHaveLength(1);
});

test('PIC assignment becomes reassignment and duplicate requests do not create history',async({page})=>{
 await login(page,'ga_officer');await page.goto('/cases/create?kind=finding');
 await page.getByLabel('Judul',{exact:true}).fill('QA PIC replacement '+Date.now());await page.getByLabel('Deskripsi',{exact:true}).fill('Pengujian pergantian PIC dalam tim GA.');
 await page.getByLabel('Tim tujuan').selectOption({label:'General Affairs'});await page.locator('input[type=file][multiple]').setInputFiles(evidence);await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);await page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/}).click();await page.waitForURL(/\/cases\/\d+$/);const path=new URL(page.url()).pathname;await assignSelf(page);
 await expect(page.getByRole('button',{name:'Alihkan PIC',exact:true})).toBeDisabled();
 const before=await pageData(page),record=before.props.record;
 const token=decodeURIComponent((await page.context().cookies()).find(c=>c.name==='XSRF-TOKEN')!.value);
 const duplicate=await page.request.post(path+'/assign',{headers:{'X-XSRF-TOKEN':token},data:{pic_id:record.pic_id}});expect(duplicate.ok()).toBe(true);
 expect((await pageData(page)).props.record.events).toHaveLength(record.events.length);
 const next=record.team.users.find((u:{id:number;active:boolean})=>u.active&&u.id!==record.pic_id);expect(next).toBeTruthy();
 await page.getByLabel('Pilih PIC pengganti').selectOption(String(next.id));await page.getByRole('button',{name:'Alihkan PIC',exact:true}).click();
 await expect(page.getByRole('button',{name:'Alihkan PIC',exact:true})).toBeDisabled();
 await expect(page.locator('.timeline')).toContainText('PIC dialihkan');await expect(page.locator('.timeline')).toContainText(record.pic.name+' → '+next.name);
});

test('Account, Notifications and Transfer dialogs use viewport width and restore focus/scroll',async({page})=>{
 test.setTimeout(120000);
 await login(page);await createTicket(page);
 for(const locale of ['id','en'] as const){
  await chooseLocale(page,locale);
  for(const theme of ['light','dark'] as const){
   await chooseTheme(page,theme);
   for(const width of [320,390,430,768,1366]){
    await page.setViewportSize({width,height:844});
    for(const name of [...(width<760?[locale==='id'?'Akun:':'Account:']:[]),locale==='id'?'Buka notifikasi':'Open notifications',locale==='id'?'Alihkan tim':'Reassign team']){
     const scope=name===(locale==='id'?'Buka notifikasi':'Open notifications')?page.locator(width<760?'.mobile-bottom-nav':'.topbar'):page;const trigger=scope.getByRole('button',{name:name.endsWith(':')?new RegExp('^'+name):name,exact:!name.endsWith(':')});await trigger.click();
     const dialog=page.locator('dialog[open]');await expect(dialog).toBeVisible();
     const box=await dialog.boundingBox();expect(box!.width).toBeCloseTo(Math.min(580,width-24),0);expect(box!.x).toBeGreaterThanOrEqual(11);
     expect(await dialog.evaluate(el=>el.parentElement===document.body)).toBe(true);
     expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
     if(width===390&&locale==='id')await page.screenshot({path:'work/phone-feedback-'+(name.endsWith(':')?'account':name==='Buka notifikasi'?'notifications':'transfer')+'-'+theme+'.png'});
     await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
     expect(await page.evaluate(()=>getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
    }
   }
  }
 }
 await chooseLocale(page,'id');await page.setViewportSize({width:390,height:400});
 await page.getByRole('button',{name:'Alihkan tim',exact:true}).click();await page.getByLabel('Alasan pengalihan').fill('Alasan yang dipertahankan selama rotasi');
 await page.setViewportSize({width:430,height:844});await expect(page.getByLabel('Alasan pengalihan')).toHaveValue('Alasan yang dipertahankan selama rotasi');
 await page.getByLabel('Alasan pengalihan').focus();
 await page.evaluate(()=>{Object.defineProperty(visualViewport!,'height',{configurable:true,value:400});visualViewport!.dispatchEvent(new Event('resize'));});
 await expect.poll(async()=>page.locator('dialog[open]').evaluate(el=>el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(388);
 await expect(page.locator('dialog[open] .modal-heading button')).toBeVisible();await page.keyboard.press('Escape');
 await page.screenshot({path:'work/phone-feedback-closed.png'});
});

test('resolution timeout and double submit recover, while actual unsaved navigation stays guarded',async({page})=>{
 await login(page);const path=await createTicket(page);await assignSelf(page);
 await page.getByLabel('Pekerjaan yang diselesaikan').fill('ok');await page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
 await expect(page.locator('.form-errors')).toContainText('5–5.000 karakter');
 await page.getByLabel('Pekerjaan yang diselesaikan').fill('dah selesai ya');
 await page.clock.install();let requests=0;let pending:Route|undefined;
 await page.route('**/resolve',route=>{requests++;pending=route;});
 await page.getByLabel('Pekerjaan yang diselesaikan').evaluate(el=>{const form=el.closest('form')!;form.requestSubmit();form.requestSubmit();});
 await expect.poll(()=>requests).toBe(1);await page.clock.runFor(30001);
 await expect(page.locator('.form-errors')).toContainText('Pengiriman belum dapat dikonfirmasi');
 await expect(page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true})).toBeEnabled();
 await pending?.abort().catch(()=>{});await page.unroute('**/resolve');await page.clock.resume();
 await page.route('**/drafts/**',route=>route.abort());await page.getByLabel('Pekerjaan yang diselesaikan').fill('Perubahan offline tetap harus dipertahankan');
 await expect(page.locator('.draft-status')).toContainText('Belum tersimpan');
 let dialogs=0;page.on('dialog',async d=>{dialogs++;await d.dismiss();});
 await page.locator('.sidebar').getByRole('link',{name:'Beranda',exact:true}).click();await answerDiscard(page,false);
 expect(dialogs).toBe(0);await expect(page).toHaveURL(new RegExp(path+'$'));
 await page.unroute('**/drafts/**');await page.locator('.draft-status').getByRole('button',{name:'Coba lagi',exact:true}).click();
 await expect(page.locator('.draft-status')).toContainText('Tersimpan');
 await page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
 await expect(page.getByText('Hasil menunggu konfirmasi pelapor.',{exact:true})).toBeVisible();expect(dialogs).toBe(0);
});

test('a form render failure shows recovery instead of a blank page',async({page})=>{
 await login(page);
 await page.route('**/vehicles/11/request',async route=>{
  const response=await route.fetch();const html=(await response.text()).replace(/(<script\b[^>]*\bdata-page="app"[^>]*>)([\s\S]*?)(<\/script>)/,(_,open,source,close)=>{
   const data=JSON.parse(source);data.props.vehicle=null;return open+JSON.stringify(data)+close;
  });await route.fulfill({response,body:html});
 });
 await page.goto('/vehicles/11/request');await expect(page.getByRole('heading',{name:'Halaman belum dapat dimuat',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Coba lagi',exact:true})).toBeVisible();await page.getByRole('link',{name:'Ke beranda',exact:true}).click();
 await page.waitForURL('**/home');await expect(page.getByRole('heading',{level:1})).toBeVisible();
});

test('finding result without photos is clearly rejected and preserves completed work',async({page})=>{
 await login(page,'ga_officer');await page.goto('/cases/create?kind=finding');
 await page.getByLabel('Judul',{exact:true}).fill('QA finding proof '+Date.now());
 await page.getByLabel('Deskripsi',{exact:true}).fill('Temuan perlu bukti hasil pekerjaan.');
 await page.getByLabel('Tim tujuan').selectOption({label:'General Affairs'});
 await page.locator('input[type=file][multiple]').setInputFiles(evidence);await expect(page.locator('.photo-upload .evidence-grid button')).toHaveCount(1);
 await page.getByRole('button',{name:/^(Kirim laporan|Kirim tiket IT)$/}).click();await page.waitForURL(/\/cases\/\d+$/);await assignSelf(page);
 await page.getByLabel('Pekerjaan yang diselesaikan').fill('Area telah diperbaiki');
 await page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true}).click();
 await expect(page.locator('.form-errors')).toContainText('Bukti hasil pekerjaan wajib dilampirkan.');
 await expect(page.getByRole('button',{name:'Kirim untuk verifikasi',exact:true})).toBeEnabled();
 await expect(page.getByLabel('Pekerjaan yang diselesaikan')).toHaveValue('Area telah diperbaiki');
 expect((await pageData(page)).props.record.stage).toBe('in_progress');
});
