import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

// Readiness retries and short CLI helpers must not open transient Windows consoles.
const execute=promisify(execFile);
export function runHidden(file,args,options={}){return execute(file,args,{...options,windowsHide:true});}

export async function launchHidden(executable,args,{env,directory,name,pidFile}){
 const root=fileURLToPath(new URL('..',import.meta.url)),file=path.join(root,'.runtime','launch-'+crypto.randomUUID()+'.json');
 await fs.mkdir(directory,{recursive:true});
 await fs.writeFile(file,JSON.stringify({executable,arguments:args,stdout:path.join(directory,name+'.log'),stderr:path.join(directory,name+'-error.log'),pidFile}));
 try{
  // Do not capture pipes from a launcher: Windows children can retain those handles.
  // Wait for the launcher itself to exit; the hidden service continues independently.
  await new Promise((resolve,reject)=>{
   const launcher=spawn('pwsh',['-NoProfile','-File',path.join(root,'scripts/start-hidden-process.ps1'),'-SpecFile',file],{cwd:root,env,windowsHide:true,stdio:'ignore'});
   launcher.once('error',reject);launcher.once('exit',code=>code===0?resolve():reject(Error('Hidden background launcher failed: '+code)));
  });
 }
 finally{await fs.rm(file,{force:true});}
}
