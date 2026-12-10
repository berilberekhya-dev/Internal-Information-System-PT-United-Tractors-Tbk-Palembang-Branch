import fs from 'node:fs/promises';import {spawn} from 'node:child_process';
const current=JSON.parse(await fs.readFile('.runtime/browser-current.json','utf8'));
if(!/^ut_portal_browser_\d+$/.test(current.database))throw Error('Requires isolated browser database.');
const saved=JSON.parse(await fs.readFile(current.directory+'/environment.json','utf8'));
const baseURL=process.env.PORTAL_BASE_URL??current.baseURL;
if(!['http://127.0.0.1:8090','http://127.0.0.1:8091'].includes(baseURL))throw Error('Browser tests only run on isolated local ports 8090/8091.');
let password=saved.DEMO_PASSWORD;
if(baseURL.endsWith(':8091')){const container=JSON.parse(await fs.readFile('.runtime/browser-container-current.json','utf8'));if(!/^ut_portal_browser_\d+$/.test(container.database))throw Error('Container database is not isolated.');password=JSON.parse((await fs.readFile('.runtime/browser-container.env','utf8')).match(/^DEMO_PASSWORD=(.+)$/m)[1]);}
const command=spawn(process.execPath,['node_modules/@playwright/test/cli.js','test',...process.argv.slice(2)],{stdio:'inherit',windowsHide:true,env:{...process.env,DEMO_PASSWORD:password,PORTAL_BASE_URL:baseURL,PORTAL_BROWSER_ISOLATED:'true'}});
command.on('exit',code=>process.exitCode=code??1);
