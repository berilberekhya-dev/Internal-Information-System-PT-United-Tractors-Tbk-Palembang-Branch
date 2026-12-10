import {runHidden} from './windows-process.mjs';
import fs from 'node:fs/promises';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
const run=runHidden,stamp=Date.now(),database='ut_portal_browser_'+stamp;
if((await run('docker',['ps','-aq','--filter','label=com.docker.compose.project=ut-palembang-browser'])).stdout.trim())throw Error('Isolated container project already exists; preserve its environment and resume using compose.');
const source=await fs.readFile('.runtime/container-verification.env','utf8');
const env=Object.fromEntries(source.split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>{const i=l.indexOf('=');return[l.slice(0,i),l.slice(i+1).replace(/^["']|["']$/g,'')];}));
Object.assign(env,{DB_DATABASE:database,APP_URL:'http://127.0.0.1:8091',PORTAL_ENV_FILE:'.runtime/browser-container.env',SESSION_COOKIE:'ut_container_browser_'+stamp,QUEUE_CONNECTION:'database'});
delete env.PORTAL_PRIVATE_STORAGE_ROOT;
await fs.writeFile('.runtime/browser-container.env',Object.entries(env).map(([k,v])=>k+'='+JSON.stringify(v)).join('\n'));
await fs.writeFile('.runtime/compose.browser.yaml',(await fs.readFile('compose.yaml','utf8')).replace('context: .','context: ..').replace('context: .','context: ..').replace('127.0.0.1:8080:80','127.0.0.1:8091:80'));
const common=['compose','--project-directory',process.cwd(),'--env-file','.runtime/browser-container.env','-p','ut-palembang-browser','-f','.runtime/compose.browser.yaml'];
for(const args of [['up','-d','--no-build','--wait'],['exec','-T','app','php','artisan','migrate','--force'],['exec','-T','app','php','artisan','portal:demo'],['exec','-T','app','php','artisan','portal:showcase-examples'],['exec','-T','app','php','scripts/browser-fixtures.php']]){const r=await run('docker',[...common,...args],{maxBuffer:2*1024*1024});process.stdout.write(r.stdout);}
await fs.writeFile('.runtime/browser-container-current.json',JSON.stringify({database,baseURL:env.APP_URL,project:'ut-palembang-browser'}));
console.log(JSON.stringify({database,baseURL:env.APP_URL,isolated_volumes:true}));
