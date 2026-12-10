import {defineConfig} from '@playwright/test';
if(process.env.PORTAL_BROWSER_ISOLATED!=='true')throw Error('Use scripts/browser-runtime.mjs and scripts/browser-check.mjs; tests must not use the active demo database.');
const runtime=process.env.PORTAL_BASE_URL?.endsWith(':8091')?'container':'windows';
const browserName=process.env.PORTAL_BROWSER_ENGINE==='webkit'?'webkit':'chromium';
export default defineConfig({
 testDir:'./tests/browser',globalSetup:'./tests/browser/global-setup.ts',fullyParallel:false,workers:1,timeout:45000,
 outputDir:'test-results/'+runtime,
 reporter:[['list'],['html',{open:'never',outputFolder:'playwright-report/'+runtime}],['json',{outputFile:'work/browser-'+runtime+'.json'}]],
 use:{browserName,baseURL:process.env.PORTAL_BASE_URL??'http://127.0.0.1:8000',trace:'retain-on-failure',screenshot:'only-on-failure',launchOptions:{executablePath:browserName==='chromium'?(process.env.PORTAL_CHROME??(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)):undefined}},
});
