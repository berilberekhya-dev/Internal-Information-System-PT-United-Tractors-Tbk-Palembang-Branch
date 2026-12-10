import {launchHidden,runHidden} from './windows-process.mjs';
// Resume the current isolated QA database without resetting fixtures or accounts.
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {root,php,phpServerArguments} from './local-environment.mjs';
const current=JSON.parse(await fs.readFile(path.join(root,'.runtime/browser-current.json'),'utf8'));
if(!/^ut_portal_browser_\d+$/.test(current.database)||current.baseURL!=='http://127.0.0.1:8090')throw Error('Not an isolated loopback QA runtime.');
const saved=JSON.parse(await fs.readFile(path.join(current.directory,'environment.json'),'utf8'));
if(saved.DB_DATABASE!==current.database)throw Error('QA database mismatch.');
if(process.argv.includes('--restart')){
 const pid=Number(await fs.readFile(path.join(current.directory,'server.pid'),'utf8'));
 if(!Number.isInteger(pid)||pid<=0)throw Error('Invalid QA process identity.');
 await runHidden('pwsh',['-NoProfile','-Command',`$p=Get-CimInstance Win32_Process -Filter "ProcessId=${pid}";if($p -and $p.ExecutablePath -eq '${php.replaceAll("'","''")}' -and $p.CommandLine -like '*127.0.0.1:8090*'){Stop-Process -Id ${pid}}`]);
}
const healthy=await fetch(current.baseURL+'/health',{signal:AbortSignal.timeout(3000)}).then(async r=>{await r.arrayBuffer();return r.ok;}).catch(()=>false);
if(healthy){console.log('Existing QA runtime healthy.');}
else{
 await launchHidden(php,await phpServerArguments('127.0.0.1:8090'),{env:{...process.env,...saved},directory:current.directory,name:'qa-server',pidFile:path.join(current.directory,'server.pid')});
 let ready=false;
 for(let i=0;i<40;i++){if(await fetch(current.baseURL+'/health',{signal:AbortSignal.timeout(3000)}).then(async r=>{await r.arrayBuffer();return r.ok;}).catch(()=>false)){ready=true;break;}await new Promise(r=>setTimeout(r,250));}
 if(!ready)throw Error('QA runtime did not become healthy.');
 console.log('QA resumed on loopback8090; data retained.');
}
