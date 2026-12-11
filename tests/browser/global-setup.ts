// Every Playwright run starts from the seeded QA state (scripts/browser-runtime.mjs keeps <db>_seed),
// so counts such as unread notifications do not drift between runs. Only touches ut_portal_browser_* on 8090/8091.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

export default async function globalSetup(){
 if(process.env.PORTAL_RESEED==='false')return;
 if(process.env.PORTAL_ST_BROWSER==='true')return; // the Surat Tugas runtime (8097, scripts/st-local.mjs) has its own database and lifecycle
 const current=JSON.parse(await fs.readFile('.runtime/browser-current.json','utf8'));
 if(!/^ut_portal_browser_\d+$/.test(current.database)||!['http://127.0.0.1:8090','http://127.0.0.1:8091'].includes(process.env.PORTAL_BASE_URL??''))throw Error('Reseed only runs against the isolated QA database.');
 if(process.env.PORTAL_BASE_URL?.endsWith(':8091'))return; // container runtime has its own lifecycle
 const env=JSON.parse(await fs.readFile(path.join(current.directory,'environment.json'),'utf8'));
 if(env.DB_DATABASE!==current.database)throw Error('QA database mismatch.');
 const bin=(name:string)=>process.platform==='win32'?path.resolve('.runtime/postgres/pgsql/bin',name+'.exe'):name;
 const connection=['-h',env.DB_HOST,'-p',String(env.DB_PORT),'-U',env.DB_USERNAME];
 const options={env:{...process.env,PGPASSWORD:env.DB_PASSWORD},windowsHide:true,stdio:'pipe' as const};
 const template=current.database+'_seed';
 const exists=execFileSync(bin('psql'),[...connection,'-d','postgres','-tAc',`select 1 from pg_database where datname='${template}'`],options).toString().trim()==='1';
 if(!exists){console.warn(`[reseed] ${template} missing (runtime created before Step 0); running on current data.`);return;}
 execFileSync(bin('psql'),[...connection,'-d','postgres','-c',`drop database if exists "${current.database}" with (force)`],options);
 execFileSync(bin('createdb'),[...connection,'-T',template,current.database],options);
 const seed=path.join(current.directory,'private-seed');
 if(await fs.stat(seed).then(()=>true,()=>false)){await fs.rm(env.PORTAL_PRIVATE_STORAGE_ROOT,{recursive:true,force:true});await fs.cp(seed,env.PORTAL_PRIVATE_STORAGE_ROOT,{recursive:true});}
 console.log(`[reseed] ${current.database} restored from ${template}`);
 // The DEC-053 gate vehicle lives outside the frozen seed, so it is prepared again after every restore (isolated QA only).
 execFileSync(process.execPath,['scripts/prepare-dec053-browser.mjs'],{stdio:'pipe',windowsHide:true});
}
