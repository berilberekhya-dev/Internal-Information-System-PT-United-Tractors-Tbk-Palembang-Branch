import fs from 'node:fs/promises';
import path from 'node:path';
import {root,php,selectedEnvironment} from './local-environment.mjs';
import {runHidden} from './windows-process.mjs';
const mode=process.argv[2];let env;
if(mode==='qa'){const qa=JSON.parse(await fs.readFile(path.join(root,'.runtime/browser-current.json'),'utf8'));if(!/^ut_portal_browser_\d+$/.test(qa.database)||qa.baseURL!=='http://127.0.0.1:8090')throw Error('Isolated QA only.');env=JSON.parse(await fs.readFile(path.join(qa.directory,'environment.json'),'utf8'));}
else if(mode==='prepilot'){({env}=await selectedEnvironment(mode));
 const backupRoot=path.join(root,'.runtime/prepilot-adm/backups');const candidates=(await fs.readdir(backupRoot)).filter(n=>n.startsWith(env.DB_DATABASE+'-')).sort().reverse();
 if(!candidates.length)throw Error('Backup required.');const report=JSON.parse(await fs.readFile(path.join(backupRoot,candidates[0],'report.json'),'utf8'));
 if(report.database!==env.DB_DATABASE||!report.encrypted||Date.now()-Date.parse(report.at)>86400000)throw Error('Recent encrypted backup required.');
}else throw Error('Use qa/prepilot. Demo changes require separate explicit authorization.');
if(!['127.0.0.1','localhost'].includes(env.DB_HOST))throw Error('Loopback PostgreSQL required.');
const options={cwd:root,env:{...process.env,...env},windowsHide:true,maxBuffer:1024*1024};
const migrated=await runHidden(php,[path.join(root,'scripts/artisan.php'),'migrate','--force'],options);process.stdout.write(migrated.stdout);
const applied=await runHidden(php,[path.join(root,'scripts/apply-dec053.php')],options);process.stdout.write(applied.stdout);
