import fs from 'node:fs/promises';
import path from 'node:path';
import {root,php} from './local-environment.mjs';
import {runHidden} from './windows-process.mjs';
const current=JSON.parse(await fs.readFile(path.join(root,'.runtime/browser-current.json'),'utf8'));if(!/^ut_portal_browser_\d+$/.test(current.database)||current.baseURL!=='http://127.0.0.1:8090')throw Error('QA only.');
const env=JSON.parse(await fs.readFile(path.join(current.directory,'environment.json'),'utf8'));
const result=await runHidden(php,[path.join(root,'scripts/dec053-browser-fixtures.php')],{cwd:root,env:{...process.env,...env},maxBuffer:1024*1024});
const data=JSON.parse(result.stdout);await fs.writeFile(path.join(root,'.runtime/dec053-browser-fixture.json'),JSON.stringify(data));console.log('Prepared fictitious gate vehicle on isolated QA; no account/password changes.');
