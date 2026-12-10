import {request} from '@playwright/test';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {performance} from 'node:perf_hooks';
const current=JSON.parse(await fs.readFile('.runtime/browser-current.json','utf8'));
if(!/^ut_portal_browser_\d+$/.test(current.database)||current.baseURL!=='http://127.0.0.1:8090')throw Error('Load must use isolated loopback QA.');
const saved=JSON.parse(await fs.readFile(current.directory+'/environment.json','utf8'));
const size=Number(process.argv[2]??8);if(![8,20].includes(size))throw Error('Use eight ADM or twenty review sessions.');
const adm=['adh','secretary','cashier','ga_officer','ga_maintenance','it_officer','ar_officer','security'];
const roles=size===8?adm:[...adm,'bm','pdh','pto','cop','warehouse','asc','psc','part_admin','sdh','service_admin','boo','scheduler'];
const samples=[],failures=[],image=await fs.readFile('storage/app/demo-evidence.jpg'),stamp=Date.now(),start=performance.now();
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
await Promise.all(roles.map(async(role,index)=>{
 const client=await request.newContext({baseURL:current.baseURL,timeout:60000});
 async function call(method,url,options={},upload=false){const t=performance.now();try{const r=await client[method](url,options);samples.push({method,url,status:r.status(),ms:performance.now()-t,upload});if(!r.ok())failures.push({role,method,url,status:r.status()});return r;}catch{failures.push({role,method,url,status:'network/timeout'});return null;}}
 try{
  await client.get('/login');let token=(await client.storageState()).cookies.find(c=>c.name==='XSRF-TOKEN')?.value;
  const signed=await call('post','/login',{headers:{'X-XSRF-TOKEN':decodeURIComponent(token??''),Accept:'application/json'},data:{employee_id:role+'.demo',password:saved.DEMO_PASSWORD}});if(!signed?.ok())return;
  token=(await client.storageState()).cookies.find(c=>c.name==='XSRF-TOKEN')?.value;const headers={'X-XSRF-TOKEN':decodeURIComponent(token??''),Accept:'application/json'};
  for(let round=0;round<3;round++)for(const url of ['/home','/vehicles','/assets?scope=mine','/notifications?per_page=10','/feedback'])await call('get',url);
  const data={type:'idea',title:'QA ADM load '+stamp+' '+role,description:'Masukan fiktif pada database pengujian terisolasi.',page:'/services',scenario_code:'ADM-LOAD',submission_key:crypto.randomUUID()};
  const options=index%4===0?{headers,multipart:{...data,'photos[0]':{name:'load.jpg',mimeType:'image/jpeg',buffer:image}}}:{headers,data};
  const sent=await call('post','/feedback',options,index%4===0);if(!sent?.ok())return;const url=new URL(sent.url()).pathname;
  if(!/^\/feedback\/\d+$/.test(url)){failures.push({role,check:'feedback destination'});return;}
  const retry=await call('post','/feedback',{headers,data});if(retry&&new URL(retry.url()).pathname!==url)failures.push({role,check:'duplicate feedback after retry'});
  if(index%4===0){const page=JSON.parse((await sent.text()).match(/<script[^>]*data-page="[^"]+"[^>]*>([\s\S]*?)<\/script>/)[1]);const a=page.props.record.attachments[0];const photo=await call('get','/attachments/'+a.id);if(!photo||hash(await photo.body())!==hash(image))failures.push({role,check:'original screenshot hash'});}
 }finally{await client.dispose();}
}));
const values=samples.filter(s=>!s.upload).map(s=>s.ms).sort((a,b)=>a-b),p95=Math.round(values[Math.min(values.length-1,Math.floor(values.length*.95))]??0);
const report={at:new Date().toISOString(),users:size,roles,database:current.database,requests:samples.length,uploads:samples.filter(s=>s.upload).length,failures,p95_non_upload_ms:p95,target_p95_ms:1000,target_met:p95<=1000,elapsed_s:Math.round((performance.now()-start)/1000),environment:'Windows PHP built-in/PostgreSQL portable, isolated QA',limits:'Concurrent API simulation, not physical users or production capacity'};
await fs.mkdir('work/prepilot',{recursive:true});await fs.writeFile('work/prepilot/load-'+size+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(failures.length)process.exitCode=1;
