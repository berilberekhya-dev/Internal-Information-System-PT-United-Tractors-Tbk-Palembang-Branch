import {runHidden,launchHidden} from './windows-process.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {root,runtime,php,pg,selectedEnvironment,phpServerArguments} from './local-environment.mjs';
const run=runHidden,args=process.argv.slice(2),value=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:undefined;
const mode=value('--mode'),wifi=value('--wifi'),stop=args.includes('--stop'),onlyWifi=args.includes('--wifi-only');
const selected=await selectedEnvironment(mode),env=selected.env;
if(wifi&&!/^\d{1,3}(\.\d{1,3}){3}$/.test(wifi))throw Error('Invalid Wi-Fi IPv4.');
async function stopOwned(name){const file=path.join(runtime,name+'.pid');const pid=Number(await fs.readFile(file,'utf8').catch(()=>0));if(!Number.isInteger(pid)||pid<=0)return;const signature={http:'127[.]0[.]0[.]1:8000','office-review-http':':8002',worker:'queue:work',scheduler:'schedule:work'}[name];if(!signature)throw Error('Unknown managed process.');const query=`$p=Get-CimInstance Win32_Process -Filter "ProcessId=${pid}";if($p -and $p.ExecutablePath -eq '${php.replaceAll("'","''")}' -and $p.CommandLine -match '${signature}'){Stop-Process -Id ${pid}}`;await run('pwsh',['-NoProfile','-Command',query],{windowsHide:true});await fs.rm(file,{force:true});}
async function start(name,argv){await launchHidden(php,argv,{env,directory:path.join(selected.directory,'logs'),name,pidFile:path.join(runtime,name+'.pid')});}
if(stop){if(onlyWifi)await stopOwned('office-review-http');else for(const name of ['office-review-http','http','worker','scheduler'])await stopOwned(name);console.log(onlyWifi?'Wi-Fi listener stopped; localhost retained.':'Project web/worker/scheduler stopped; PostgreSQL retained.');process.exit(0);}
if(!onlyWifi){
 try{await run(pg('pg_isready'),['-h','127.0.0.1','-p',env.DB_PORT]);}catch{await launchHidden(pg('postgres'),['-D',path.join(runtime,'pgdata'),'-h','127.0.0.1','-p',env.DB_PORT],{env,directory:runtime,name:'postgres',pidFile:path.join(runtime,'postgres-launch.pid')});let ready=false;for(let i=0;i<60;i++){try{await run(pg('pg_isready'),['-h','127.0.0.1','-p',env.DB_PORT]);ready=true;break;}catch{await new Promise(r=>setTimeout(r,500));}}if(!ready)throw Error('PostgreSQL not ready.');}
 if(selected.mode==='demo'){const checked=await run(pg('psql'),['-h','127.0.0.1','-p',env.DB_PORT,'-U',env.DB_USERNAME,'-d',env.DB_DATABASE,'-t','-A','-c',"select exists(select 1 from information_schema.columns where table_name='vehicles' and column_name='portal_enabled')"],{env:{...env,PGPASSWORD:env.DB_PASSWORD},windowsHide:true});if(checked.stdout.trim()!=='t')throw Error('Demo lama belum memakai schema DEC-053. Gunakan prepilot; migrasi demo memerlukan otorisasi terpisah.');}
 const current=await fs.readFile(path.join(runtime,'managed-local-state.json'),'utf8').then(JSON.parse).catch(()=>null);
 const healthy=await fetch('http://127.0.0.1:8000/health',{signal:AbortSignal.timeout(3000)}).then(r=>r.ok).catch(()=>false);
 if(!healthy||current?.mode!==selected.mode){for(const name of ['office-review-http','http','worker','scheduler'])await stopOwned(name);await start('http',await phpServerArguments('127.0.0.1:8000'));await start('worker',[path.join(root,'scripts/artisan.php'),'queue:work','--sleep=2','--tries=5','--timeout=60']);await start('scheduler',[path.join(root,'scripts/artisan.php'),'schedule:work']);await fs.writeFile(path.join(runtime,'managed-local-state.json'),JSON.stringify({mode:selected.mode}));}
 else if(args.includes('--restart-web')){await stopOwned('http');await start('http',await phpServerArguments('127.0.0.1:8000'));}
 if(healthy&&current?.mode===selected.mode){for(const name of ['worker','scheduler']){const pid=Number(await fs.readFile(path.join(runtime,name+'.pid'),'utf8').catch(()=>0));let alive=false;try{if(pid>0){process.kill(pid,0);alive=true;}}catch{}if(!alive)await start(name,[path.join(root,'scripts/artisan.php'),...(name==='worker'?['queue:work','--sleep=2','--tries=5','--timeout=60']:['schedule:work'])]);}}
 await fs.writeFile(path.join(runtime,'active-local-environment.txt'),selected.mode);
}
if(wifi){await stopOwned('office-review-http');await start('office-review-http',await phpServerArguments(wifi+':8002'));}
for(const url of ['http://127.0.0.1:8000',...(wifi?['http://'+wifi+':8002']:[])]){let ready=false;for(let i=0;i<40;i++){if(await fetch(url+'/health',{signal:AbortSignal.timeout(3000)}).then(r=>r.ok).catch(()=>false)){ready=true;break;}await new Promise(r=>setTimeout(r,250));}if(!ready)throw Error('Runtime health failed: '+url);}
console.log(JSON.stringify({environment:selected.mode,localhost:'http://127.0.0.1:8000/login',wifi:wifi?'http://'+wifi+':8002/login':null,databaseBinding:'loopback'}));
