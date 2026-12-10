import fs from 'node:fs/promises';
import path from 'node:path';
import {root,pg,connection,selectedEnvironment} from './local-environment.mjs';
import {runHidden} from './windows-process.mjs';
const [mode,phase]=process.argv.slice(2);if(!['prepilot','demo'].includes(mode)||!['before','after'].includes(phase))throw Error('Use prepilot/demo before/after.');
const {env}=await selectedEnvironment(mode);if(env.APP_ENV!=='local')throw Error('Local only.');
const tables=['users','vehicles','vehicle_requests','request_revisions','case_records','case_events','assets','asset_claims','stocktakes','stocktake_targets','attachments','employee_achievements','portal_drafts','feedback_reports','feedback_comments','feedback_events'];
const ignored={users:['capabilities','updated_at'],vehicles:['portal_enabled','gate_position','gate_version','updated_at'],vehicle_requests:['permit_revoked_at','permit_revoked_by','permit_revocation_reason']};
const snapshot={};
for(const table of tables){const subtract=ignored[table]?.map(k=>` - '${k}'`).join('')??'';const caps=table==='users'?` || jsonb_build_object('capabilities',case when role_code='SECRETARY' then coalesce(to_jsonb(t)->'capabilities','[]'::jsonb)-'manage_letters' else to_jsonb(t)->'capabilities' end)`:'';const sql=`select json_build_object('count',count(*),'digest',md5(coalesce(jsonb_agg((to_jsonb(t)${subtract}${caps}) order by id)::text,'[]'))) from ${table} t`;
 const out=await runHidden(pg('psql'),[...connection(env),'-d',env.DB_DATABASE,'-t','-A','-c',sql],{env:{...env,PGPASSWORD:env.DB_PASSWORD},windowsHide:true,maxBuffer:1024*1024});snapshot[table]=JSON.parse(out.stdout);
}
const directory=path.join(root,'.runtime/prepilot-adm/dec053-evidence');await fs.mkdir(directory,{recursive:true});const file=path.join(directory,mode+'-'+phase+'.json');await fs.writeFile(file,JSON.stringify(snapshot,null,2));
if(phase==='after'){const before=JSON.parse(await fs.readFile(path.join(directory,mode+'-before.json'),'utf8'));const changed=tables.filter(t=>JSON.stringify(snapshot[t])!==JSON.stringify(before[t]));if(changed.length)throw Error('Unexpected legacy changes: '+changed.join(','));console.log(JSON.stringify({database:env.DB_DATABASE,legacy_tables_verified:tables.length,accounts_passwords_transactions_feedback_preserved:true}));}
else console.log(JSON.stringify({database:env.DB_DATABASE,baseline_captured:true,tables:tables.length}));
