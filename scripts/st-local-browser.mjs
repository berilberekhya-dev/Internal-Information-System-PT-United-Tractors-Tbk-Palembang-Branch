import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {root, runtime} from './local-environment.mjs';

const engine = process.argv[2];
if (!['chromium', 'webkit'].includes(engine)) throw Error('Pilih chromium atau webkit.');
const url = 'http://127.0.0.1:8097';
const ready = await fetch(url + '/health', {signal: AbortSignal.timeout(5000)});
if (!ready.ok || ready.headers.get('X-Portal-ST-Preview') !== 'ut_portal_st_browser') {
    throw Error('Jalankan node scripts/st-local.mjs --browser untuk memulai QA Surat Tugas.');
}
const folder = path.join(runtime, 'st-local', 'browser');
const {fixtures: password} = JSON.parse(await fs.readFile(path.join(folder, 'keys.json'), 'utf8'));
const child = spawn(process.execPath, [
    path.join(root, 'node_modules/@playwright/test/cli.js'), 'test', 'st-local.spec.ts',
    '--reporter', 'list,json', '--output', path.join(folder, 'evidence-' + engine), '--trace', 'off',
], {
    cwd: root, windowsHide: true, stdio: 'inherit', env: {
        ...process.env, PORTAL_BROWSER_ISOLATED: 'true', PORTAL_BASE_URL: url, PORTAL_BROWSER_ENGINE: engine,
        PLAYWRIGHT_BROWSERS_PATH: path.join(runtime, 'playwright'), PORTAL_ST_BROWSER: 'true',
        ST_LOCAL_FIXTURE_PASSWORD: password, PLAYWRIGHT_JSON_OUTPUT_FILE: path.join(folder, engine + '-results.json'),
    },
});
child.once('error', error => { console.error(error.message); process.exitCode = 1; });
child.once('exit', code => { process.exitCode = code ?? 1; });
