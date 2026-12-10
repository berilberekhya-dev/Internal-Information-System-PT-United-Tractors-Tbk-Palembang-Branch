import {request} from '@playwright/test';import fs from 'node:fs/promises';import {performance} from 'node:perf_hooks';import crypto from 'node:crypto';
const baseURL=process.env.PORTAL_BASE_URL??'http://127.0.0.1:8091';
if(!['http://127.0.0.1:8090','http://127.0.0.1:8091'].includes(baseURL))throw Error('Only isolated browser runtimes are allowed.');
const source=baseURL.endsWith(':8091')?Object.fromEntries((await fs.readFile('.runtime/browser-container.env','utf8')).split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>{const i=l.indexOf('=');return[l.slice(0,i),JSON.parse(l.slice(i+1))];})):JSON.parse(await fs.readFile(JSON.parse(await fs.readFile('.runtime/browser-current.json')).directory+'/environment.json'));
if(!/^ut_portal_browser_\d+$/.test(source.DB_DATABASE))throw Error('Database must be isolated.');
const roles=['bm','adh','secretary','cashier','ga_officer','ga_maintenance','it_officer','ar_officer','security','pdh','pto','cop','warehouse','asc','psc','part_admin','sdh','service_admin','boo','scheduler'];
const samples=[],failures=[],clients=new Map(),evidence=await fs.readFile('storage/app/demo-evidence.jpg'),stamp=Date.now(),started=performance.now();
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function call(client,role,method,url,options={},allowed=[200],upload=false){const begin=performance.now();const response=await client[method](url,options);samples.push({route:url,method,ms:performance.now()-begin,upload,status:response.status()});if(!allowed.includes(response.status()))failures.push({role,method,url,status:response.status(),errors:(await response.json().catch(()=>({}))).errors});return response;}
await Promise.all(roles.map(async(role,index)=>{
 const client=await request.newContext({baseURL});await client.get('/login');const token=(await client.storageState()).cookies.find(c=>c.name==='XSRF-TOKEN')?.value;const headers={'X-XSRF-TOKEN':decodeURIComponent(token??''),Accept:'application/json'};
 const signed=await client.post('/login',{headers,data:{employee_id:role+'.demo',password:source.DEMO_PASSWORD}});if(!signed.ok()){failures.push({role,url:'/login',status:signed.status()});return;}
 const version=JSON.parse((await signed.text()).match(/<script[^>]*data-page="[^"]+"[^>]*>([\s\S]*?)<\/script>/)[1]).version;
 headers['X-XSRF-TOKEN']=decodeURIComponent((await client.storageState()).cookies.find(c=>c.name==='XSRF-TOKEN').value);clients.set(role,{client,headers});
 for(let round=0;round<3;round++)for(const url of ['/home','/cases?scope=mine&q=perangkat','/assets?scope=mine&q=UT','/notifications?per_page=10'])await call(client,role,'get',url);
 let draft=await(await call(client,role,'post','/drafts',{headers,data:{type:'finding',payload:{title:'Load '+stamp+' '+role,description:'Isolated concurrent traffic',team_id:1}}},[201])).json();
 draft=await(await call(client,role,'patch','/drafts/'+draft.id,{headers,data:{revision:draft.revision,payload:{...draft.payload,description:'Autosave after typing '+index}}})).json();
 if(index%4===0){draft=await(await call(client,role,'post','/drafts/'+draft.id+'/photos',{headers,multipart:{revision:String(draft.revision),client_key:crypto.randomUUID(),photo:{name:'traffic.jpg',mimeType:'image/jpeg',buffer:evidence}}},[200],true)).json();
  const photo=await call(client,role,'get','/attachments/'+draft.photos[0].id);if(hash(await photo.body())!==hash(evidence))failures.push({role,check:'original photo hash'});
  const sent=await call(client,role,'post','/cases',{headers,data:{kind:'finding',team_id:1,title:draft.payload.title,description:draft.payload.description,draft_id:draft.id,draft_revision:draft.revision}},[200]);
  const location=new URL(sent.url()).pathname;if(!/^\/cases\/\d+$/.test(location))failures.push({role,check:'submission destination',location});
  const detail=await(await call(client,role,'get',location,{headers:{'X-Inertia':'true','X-Inertia-Version':version}})).json();
  if(detail.props.record.attachments.length!==1)failures.push({role,check:'committed evidence count'});
  else if(hash(await(await call(client,role,'get','/attachments/'+detail.props.record.attachments[0].id)).body())!==hash(evidence))failures.push({role,check:'committed original evidence hash'});
  // Same draft retry must land on the same committed case.
  const retry=await call(client,role,'post','/cases',{headers,data:{kind:'finding',team_id:1,title:draft.payload.title,description:draft.payload.description,draft_id:draft.id,draft_revision:draft.revision}},[200]);if(new URL(retry.url()).pathname!==location)failures.push({role,check:'duplicate case'});
 }else await call(client,role,'delete','/drafts/'+draft.id,{headers,data:{revision:draft.revision}});
}));
const {client:approver,headers:approvalHeaders}=clients.get('adh'),requesters=['warehouse','ar_officer'],pending=[];
const inspection=await(await clients.get('warehouse').client.get('/vehicles/40/inspection')).json();
function flatten(value,key='',out={}){for(const [k,v]of Object.entries(value)){const field=key?key+'['+k+']':k;if(v&&typeof v==='object')flatten(v,field,out);else out[field]=typeof v==='boolean'?(v?'1':'0'):String(v);}return out;}
for(const role of requesters){const {client,headers}=clients.get(role),data={vehicle_id:40,submission_key:crypto.randomUUID(),purpose:'Approval concurrency '+stamp,snapshot_version:inspection.vehicle.version,inspection_kind:inspection.kind,inspection_day:inspection.day,inspection_metadata:{odometer:1500},answers:Object.fromEntries(inspection.fields.map(f=>[f.key,f.optional?'na':'ok'])),fitness:{rest:'gt6',no_drowsy_medication:true,no_concentration_issue:true,healthy:true,driver_ready:true,counselling_confirmed:false},conclusion:'fit',consent:{unit:true,fitness:true,risk:true},consent_locale:'id'};
 const result=await call(client,role,'post','/vehicle-requests',{headers,multipart:{...flatten(data),'photos[0]':{name:'traffic.jpg',mimeType:'image/jpeg',buffer:evidence}}},[200],true);pending.push(new URL(result.url()).pathname);
}
const decisions=await Promise.all(pending.map(url=>call(approver,'adh','post',url+'/approve',{headers:approvalHeaders,maxRedirects:0,data:{}},[302,303,422])));
if(decisions.filter(r=>[302,303].includes(r.status())).length!==1||decisions.filter(r=>r.status()===422).length!==1)failures.push({check:'one approval wins; conflicting inspection requires refresh',statuses:decisions.map(r=>r.status())});
const security=await(await clients.get('security').client.get('/security/vehicles',{headers:{Accept:'application/json'}})).json(),unit=security.vehicles.find(v=>v.id===40);
if(unit.current_request?.status!=='approved')failures.push({check:'Security sees committed approval'});
for(const {client}of clients.values())await client.dispose();
const operational=samples.filter(s=>!s.upload).map(s=>s.ms).sort((a,b)=>a-b),p95=operational[Math.floor(operational.length*.95)];
const report={at:new Date().toISOString(),users:20,database:source.DB_DATABASE,requests:samples.length,uploads:samples.filter(s=>s.upload).length,failures,p95_non_upload_ms:Math.round(p95),target_p95_ms:1000,target_met:p95<=1000,elapsed_s:Math.round((performance.now()-started)/1000),approval_conflicts_expected:1,environment:baseURL.endsWith(':8091')?'Local Docker Linux PHP-FPM/PostgreSQL 17, Windows API clients':'Local Windows PHP built-in server/PostgreSQL 17',limits:'Local lab only; user experience and target hosting remain separate.'};
await fs.mkdir('work',{recursive:true});await fs.writeFile('work/pilot-load-'+(baseURL.endsWith(':8091')?'container':'windows')+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(failures.length||!report.target_met)process.exitCode=1;
