import {request} from '@playwright/test';
import fs from 'node:fs';
import {performance} from 'node:perf_hooks';
const env=fs.readFileSync('.env','utf8');const password=process.env.DEMO_PASSWORD??env.match(/^DEMO_PASSWORD=(.+)$/m)[1].replace(/^["']|["']$/g,'');
const baseURL=process.env.PORTAL_BASE_URL??'http://127.0.0.1:8000';
const roles=['bm','adh','secretary','cashier','ga_officer','ga_maintenance','it_officer','ar_officer','security','pdh','pto','cop','warehouse','asc','psc','part_admin','sdh','service_admin','boo','scheduler'];
const times=[];const failures=[];const start=performance.now();
await Promise.all(roles.map(async(role)=>{
 const ctx=await request.newContext({baseURL});await ctx.get('/login');const token=(await ctx.storageState()).cookies.find(c=>c.name==='XSRF-TOKEN')?.value;
 const login=await ctx.post('/login',{headers:{'X-XSRF-TOKEN':decodeURIComponent(token??''),'Accept':'application/json'},data:{employee_id:role+'.demo',password}});
 if(!login.ok()){failures.push({role,route:'/login',status:login.status()});await ctx.dispose();return;}
 for(let round=0;round<3;round++)for(const route of ['/home','/vehicles','/assets','/notifications']){
  const t=performance.now();const res=await ctx.get(route);times.push(performance.now()-t);if(res.status()!==200)failures.push({role,route,status:res.status()});
 }
 await ctx.dispose();
}));
times.sort((a,b)=>a-b);const report={at:new Date().toISOString(),users:20,requests:times.length,failures,p50_ms:Math.round(times[Math.floor(times.length*.5)]??0),p95_ms:Math.round(times[Math.floor(times.length*.95)]??0),max_ms:Math.round(times.at(-1)??0),elapsed_s:Math.round((performance.now()-start)/1000),environment:process.env.PORTAL_LOAD_ENVIRONMENT??'Windows PHP built-in server, PostgreSQL lokal; bukan benchmark Linux/FPM produksi'};
fs.mkdirSync('work',{recursive:true});fs.writeFileSync('work/load-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(failures.length)process.exitCode=1;
