import fs from 'node:fs/promises';
import path from 'node:path';
import {root,php,pg,connection,selectedEnvironment} from './local-environment.mjs';
import {runHidden} from './windows-process.mjs';
const mode=process.argv[2];let env;
if(mode==='qa'){
 const qa=JSON.parse(await fs.readFile(path.join(root,'.runtime/browser-current.json'),'utf8'));
 if(!/^ut_portal_browser_\d+$/.test(qa.database)||qa.baseURL!=='http://127.0.0.1:8090')throw Error('Isolated QA only.');
 env=JSON.parse(await fs.readFile(path.join(qa.directory,'environment.json'),'utf8'));
}else if(mode==='prepilot'){
 ({env}=await selectedEnvironment('prepilot'));
 if(env.DB_DATABASE!=='ut_portal_prepilot_adm'||env.APP_ENV!=='local')throw Error('Named local prepilot only.');
 const backupRoot=path.join(root,'.runtime/prepilot-adm/backups');
 const candidates=(await fs.readdir(backupRoot)).filter(n=>n.startsWith(env.DB_DATABASE+'-')).sort().reverse();
 if(!candidates.length)throw Error('Encrypted backup required.');
 const report=JSON.parse(await fs.readFile(path.join(backupRoot,candidates[0],'report.json'),'utf8'));
 if(report.database!==env.DB_DATABASE||!report.encrypted||Date.now()-Date.parse(report.at)>86400000)throw Error('Recent encrypted backup required.');
}else throw Error('Use qa/prepilot; demo changes are outside this rollout.');
if(!['127.0.0.1','localhost'].includes(env.DB_HOST))throw Error('Loopback PostgreSQL only.');
const options={env:{...process.env,...env,PGPASSWORD:env.DB_PASSWORD},windowsHide:true,maxBuffer:1024*1024};
const tables=['users','vehicles','vehicle_requests','case_records','case_events','assets','stocktakes','attachments','feedback_reports','feedback_comments','feedback_events','letters','letter_events','gate_devices','gate_guards','gate_shifts','gate_events'];
async function snapshot(){const out={};for(const table of tables){const sql=`select json_build_object('count',count(*),'digest',md5(coalesce(jsonb_agg(to_jsonb(t)-'font_size' order by id)::text,'[]'))) from ${table} t`;const r=await runHidden(pg('psql'),[...connection(env),'-d',env.DB_DATABASE,'-t','-A','-c',sql],options);out[table]=JSON.parse(r.stdout);}return out;}
const before=await snapshot();const result=await runHidden(php,[path.join(root,'scripts/artisan.php'),'migrate','--force'],options);process.stdout.write(result.stdout);const after=await snapshot();if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Legacy account or business state changed.');
const directory=path.join(root,'.runtime/prepilot-adm/font-size-evidence');await fs.mkdir(directory,{recursive:true});await fs.writeFile(path.join(directory,mode+'-migration.json'),JSON.stringify({at:new Date().toISOString(),database:env.DB_DATABASE,legacy_preserved:true,tables:after},null,2));console.log(JSON.stringify({database:env.DB_DATABASE,legacy_tables_preserved:tables.length,no_account_reset:true}));
