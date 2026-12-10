import {runHidden,launchHidden} from './windows-process.mjs';
import {phpServerArguments} from './local-environment.mjs';
// Disposable database and private files; never seed or reset the user's demo database.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import crypto from 'node:crypto';
const root=process.cwd(),run=runHidden,windows=process.platform==='win32';
try{const response=await fetch('http://127.0.0.1:8090/health');if(response.ok)throw Error('Port 8090 is already active; use browser-check.mjs for the existing isolated runtime.');}catch(error){if(error.message?.startsWith('Port 8090'))throw error;}
const source=Object.fromEntries((await fs.readFile('.env','utf8')).split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>{const i=l.indexOf('=');return[l.slice(0,i),l.slice(i+1).replace(/^["']|["']$/g,'')];}));
const stamp=Date.now(),database='ut_portal_browser_'+stamp;
const directory=path.join(root,'.runtime','browser-'+stamp);await fs.mkdir(directory,{recursive:true});
const env={...process.env,...source,PORTAL_PUBLIC_SIMULATION:'true',PORTAL_PUBLIC_MAIL_ENABLED:'false',APP_ENV:'local',APP_DEBUG:'true',APP_URL:'http://127.0.0.1:8090',APP_KEY:source.APP_KEY||'base64:'+crypto.randomBytes(32).toString('base64'),DB_DATABASE:database,PORTAL_DEMO_MODE:'true',DEMO_PASSWORD:crypto.randomBytes(18).toString('base64url'),QUEUE_CONNECTION:'sync',PORTAL_PRIVATE_STORAGE_ROOT:path.join(directory,'private'),SESSION_COOKIE:'ut_browser_'+stamp,APP_CONFIG_CACHE:path.join(directory,'config.php')};
// CI variables override the sample .env database connection.
for(const key of ['DB_HOST','DB_PORT','DB_USERNAME','DB_PASSWORD'])env[key]=process.env[key]??source[key];
const pg=name=>windows?path.join(root,'.runtime/postgres/pgsql/bin',name+'.exe'):name;
await run(pg('createdb'),['-h',env.DB_HOST,'-p',env.DB_PORT,'-U',env.DB_USERNAME,database],{env:{...env,PGPASSWORD:env.DB_PASSWORD}});
const php=windows?path.join(root,'.runtime/php/php.exe'):'php';
for(const args of [['migrate','--force'],['portal:demo'],['portal:showcase-examples']]){
 const result=await run(php,['scripts/artisan.php',...args],{cwd:root,env,maxBuffer:1024*1024});process.stdout.write(result.stdout);
}
await run(php,['scripts/prepilot-fixtures.php'],{cwd:root,env});
await run(php,['scripts/browser-fixtures.php'],{cwd:root,env});
await run(php,['scripts/apply-dec053.php'],{cwd:root,env});
// Frozen copy of the seeded state; tests/browser/global-setup.ts restores it before every Playwright run.
await run(pg('createdb'),['-h',env.DB_HOST,'-p',env.DB_PORT,'-U',env.DB_USERNAME,'-T',database,database+'_seed'],{env:{...env,PGPASSWORD:env.DB_PASSWORD}});
await fs.cp(env.PORTAL_PRIVATE_STORAGE_ROOT,path.join(directory,'private-seed'),{recursive:true}).catch(error=>{if(error.code!=='ENOENT')throw error;});
await fs.writeFile(path.join(directory,'environment.json'),JSON.stringify(env));
await fs.writeFile('.runtime/browser-current.json',JSON.stringify({directory,database,baseURL:env.APP_URL}));
if(windows){await launchHidden(php,await phpServerArguments('127.0.0.1:8090'),{env,directory,name:'qa-server',pidFile:path.join(directory,'server.pid')});}else{
const out=await fs.open(path.join(directory,'server.log'),'a'),err=await fs.open(path.join(directory,'server-error.log'),'a');
const server=spawn(php,['-S','127.0.0.1:8090','-t',path.join(root,'public'),path.join(root,'scripts/server-router.php')],{cwd:root,env,detached:true,windowsHide:true,stdio:['ignore',out.fd,err.fd]});server.unref();await out.close();await err.close();
await fs.writeFile(path.join(directory,'server.pid'),String(server.pid));
}
let ready=false;
for(let i=0;i<40;i++){try{if((await fetch(env.APP_URL+'/health',{signal:AbortSignal.timeout(3000)})).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}
if(!ready)throw Error('Isolated browser runtime did not become healthy.');
console.log(JSON.stringify({isolated:true,database,baseURL:env.APP_URL}));
