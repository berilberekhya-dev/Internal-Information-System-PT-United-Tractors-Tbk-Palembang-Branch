import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export const root=fileURLToPath(new URL('..',import.meta.url));
export const runtime=path.join(root,'.runtime'),prepilot=path.join(runtime,'prepilot-adm');
export async function demoEnvironment(){const content=await fs.readFile(path.join(root,'.env'),'utf8');return Object.fromEntries(content.split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>{const i=l.indexOf('=');return[l.slice(0,i),l.slice(i+1).replace(/^["']|["']$/g,'')];}));}
export async function selectedEnvironment(mode){mode??=await fs.readFile(path.join(runtime,'active-local-environment.txt'),'utf8').then(s=>s.trim()).catch(()=>'demo');if(!['demo','prepilot'].includes(mode))throw Error('Invalid local environment.');const saved=mode==='prepilot'?JSON.parse(await fs.readFile(path.join(prepilot,'environment.json'),'utf8')):await demoEnvironment();return {mode,env:{...process.env,...saved},directory:mode==='prepilot'?prepilot:runtime};}
export const php=path.join(runtime,'php/php.exe');
export async function phpServerArguments(address, {publicDirectory = path.join(root,'public'), router = path.join(root,'scripts/server-router.php')} = {}){
 const opcache=path.join(runtime,'php/ext/php_opcache.dll');
 const present=await fs.access(opcache).then(()=>true).catch(()=>false);
 const cache=present&&process.env.PORTAL_DISABLE_OPCACHE!=='true'?['-d','zend_extension='+opcache,'-d','opcache.enable_cli=1','-d','opcache.validate_timestamps=1','-d','opcache.revalidate_freq=0']:[];
 return [...cache,'-S',address,'-t',publicDirectory,router];
}
export const pg=name=>path.join(runtime,'postgres/pgsql/bin',name+'.exe');
export function connection(env){if(!['127.0.0.1','localhost'].includes(env.DB_HOST))throw Error('Local PostgreSQL must remain loopback.');return ['-h',env.DB_HOST,'-p',env.DB_PORT,'-U',env.DB_USERNAME];}
