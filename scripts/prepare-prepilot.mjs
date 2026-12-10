import {runHidden} from './windows-process.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {root,prepilot,php,pg,connection,demoEnvironment} from './local-environment.mjs';
const run=runHidden,savedPath=path.join(prepilot,'environment.json');
await fs.mkdir(prepilot,{recursive:true});
for(const name of ['private','backups','exports','evidence','logs'])await fs.mkdir(path.join(prepilot,name),{recursive:true});
let saved=await fs.readFile(savedPath,'utf8').then(JSON.parse).catch(()=>null);
if(!saved){const source=await demoEnvironment();saved={...source,APP_ENV:'local',APP_DEBUG:'false',APP_URL:'http://127.0.0.1:8000',APP_KEY:'base64:'+crypto.randomBytes(32).toString('base64'),DB_DATABASE:'ut_portal_prepilot_adm',PORTAL_DEMO_MODE:'true',DEMO_PASSWORD:crypto.randomBytes(15).toString('base64url'),SUPERADMIN_PASSWORD:crypto.randomBytes(18).toString('base64url'),DEVELOPER_PASSWORD:crypto.randomBytes(18).toString('base64url'),PORTAL_PRIVATE_STORAGE_ROOT:path.join(prepilot,'private'),PORTAL_BACKUP_STATUS_PATH:path.join(prepilot,'private/operations/backup-status.json'),SESSION_COOKIE:'ut_prepilot_adm',APP_CONFIG_CACHE:path.join(prepilot,'config.php'),PORTAL_LOG_PATH:path.join(prepilot,'logs/laravel.log'),LOG_CHANNEL:'single',CACHE_STORE:'database',QUEUE_CONNECTION:'database'};await fs.writeFile(savedPath,JSON.stringify(saved,null,2));}
saved.PORTAL_LOG_PATH=path.join(prepilot,'logs/laravel.log');await fs.writeFile(savedPath,JSON.stringify(saved,null,2));
if(saved.DB_DATABASE!=='ut_portal_prepilot_adm')throw Error('Wrong prepilot database.');
const env={...process.env,...saved},options={cwd:root,env:{...env,PGPASSWORD:env.DB_PASSWORD},maxBuffer:4*1024*1024};
const exists=(await run(pg('psql'),[...connection(env),'-d','postgres','-t','-A','-c',"select count(*) from pg_database where datname='ut_portal_prepilot_adm'"],options)).stdout.trim()==='1';
if(!exists)await run(pg('createdb'),[...connection(env),env.DB_DATABASE],options);
if(exists)await run(process.execPath,[path.join(root,'scripts/prepilot-backup.mjs'),'--mode','prepilot','--verify'],options);
await run(php,[path.join(root,'scripts/artisan.php'),'migrate','--force'],options);
const count=(await run(pg('psql'),[...connection(env),'-d',env.DB_DATABASE,'-t','-A','-c','select count(*) from users'],options)).stdout.trim();
if(count==='0'){await run(php,[path.join(root,'scripts/artisan.php'),'portal:demo'],options);await run(php,[path.join(root,'scripts/artisan.php'),'portal:showcase-examples'],options);}
await run(php,[path.join(root,'scripts/prepilot-fixtures.php')],options);
// This file is ignored and never printed to the tool output.
if(!await fs.stat(path.join(prepilot,'credentials.txt')).catch(()=>null)){const users=JSON.parse((await run(pg('psql'),[...connection(env),'-d',env.DB_DATABASE,'-t','-A','-c',"select json_agg(json_build_object('login',employee_id,'name',name,'role',role_code) order by id) from users"],options)).stdout);await fs.writeFile(path.join(prepilot,'credentials.txt'),users.map(u=>`${u.login} | ${u.name} | ${u.role} | ${u.role==='SUPERADMIN'?env.SUPERADMIN_PASSWORD:u.role==='DEVELOPER'?env.DEVELOPER_PASSWORD:env.DEMO_PASSWORD}`).join('\n')+'\n');}
const catalogSQL="select json_build_object('vehicles',(select json_agg(json_build_object('id',id,'plate',plate,'kind',kind,'holder_id',holder_id,'approver_id',approver_id,'backup_approver_id',backup_approver_id) order by id) from vehicles),'assets',(select json_agg(json_build_object('id',id,'number',asset_number,'serial',serial_number,'user_id',user_id,'pic_id',pic_id,'external_name',external_name) order by id) from assets),'users',(select json_agg(json_build_object('id',id,'login',employee_id,'name',name,'role',role_code) order by id) from users),'teams',(select json_agg(json_build_object('id',id,'code',code,'name',name) order by id) from teams),'stocktakes',(select json_agg(json_build_object('id',id,'title',title,'starts_on',starts_on,'ends_on',ends_on) order by id) from stocktakes))";
const catalog=JSON.parse((await run(pg('psql'),[...connection(env),'-d',env.DB_DATABASE,'-t','-A','-c',catalogSQL],options)).stdout);await fs.writeFile(path.join(prepilot,'scenario-data.json'),JSON.stringify(catalog,null,2));
console.log(JSON.stringify({environment:'prepilot',database:saved.DB_DATABASE,directory:prepilot,initialized:count==='0',credentials:'ignored local catalog',retainsExistingData:true}));
