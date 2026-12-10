// P3.3 timing on QA 8090, same scenarios as docs/27: open /, Sign In to a fillable form, login to Beranda,
// sidebar navigation across 13 routes, GET /health. Median of N runs. node scripts/ux-speed.mjs <label> [runs]
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
const label = process.argv[2] ?? 'speed', runs = Number(process.argv[3] ?? 5);
const current = JSON.parse(await fs.readFile('.runtime/browser-current.json', 'utf8'));
if (!/^ut_portal_browser_\d+$/.test(current.database) || current.baseURL !== 'http://127.0.0.1:8090') throw Error('QA 8090 only.');
const password = JSON.parse(await fs.readFile(path.join(current.directory, 'environment.json'), 'utf8')).DEMO_PASSWORD;
const base = current.baseURL, out = path.join('docs/evidence/ux-plan-2026-12', label);
await fs.mkdir(out, {recursive: true});
const routes = ['Layanan', 'Dashboard operasional', 'Ringkasan laporan cabang', 'Persetujuan kendaraan', 'Register nomor surat keluar', 'Pengajuan Surat Tugas',
    'Pinjam kendaraan', 'Tiket saya', 'Laporan saya', 'Perangkat saya', 'Konfirmasi perangkat', 'Feedback & Bug', 'Beranda'];
const median = xs => { const s = [...xs].sort((a, b) => a - b); return Math.round(s[Math.floor(s.length / 2)]); };
const browser = await chromium.launch({executablePath: process.env.PORTAL_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const t = {open: [], signIn: [], login: [], health: [], bytesOpen: []};
const nav = Object.fromEntries(routes.map(r => [r, []]));
for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({viewport: {width: 1440, height: 900}});
    const page = await context.newPage();
    let bytes = 0; page.on('response', async r => { const len = Number((await r.allHeaders())['content-length'] ?? 0); bytes += len; });
    let s = Date.now();
    await page.goto(base + '/'); await page.getByRole('searchbox').waitFor(); await page.getByRole('heading', {name: 'Layanan UT Palembang'}).waitFor();
    t.open.push(Date.now() - s); await page.waitForLoadState('networkidle'); t.bytesOpen.push(bytes);
    s = Date.now(); await page.getByRole('link', {name: 'Sign In', exact: true}).click();
    await page.getByLabel('ID pegawai').waitFor(); await page.getByLabel('ID pegawai').fill('adh.demo'); t.signIn.push(Date.now() - s);
    await page.getByLabel('Password', {exact: true}).fill(password);
    s = Date.now(); await page.getByRole('button', {name: 'Masuk', exact: true}).click(); await page.waitForURL('**/home');
    await page.locator('main h1').waitFor(); t.login.push(Date.now() - s);
    await page.waitForLoadState('networkidle');
    for (let g = 0; g < 6 && await page.locator('.nav-group-toggle[aria-expanded=false]').count(); g++) await page.locator('.nav-group-toggle[aria-expanded=false]').first().click();
    for (const name of routes) {
        const link = page.locator('.sidebar').getByRole('link', {name, exact: true}).first();
        const href = await link.getAttribute('href');
        // HOVER_MS>0 models a person pointing before clicking (what hover prefetch relies on); the clock starts at the click.
        if (Number(process.env.HOVER_MS)) { await link.hover(); await page.waitForTimeout(Number(process.env.HOVER_MS)); }
        s = Date.now(); await link.click();
        await page.waitForURL(u => u.pathname + u.search === href || u.pathname === href);
        await page.waitForFunction(() => !document.querySelector('main[aria-busy=true]') && document.querySelector('main h1'));
        nav[name].push(Date.now() - s);
        await page.waitForLoadState('networkidle');
    }
    for (let k = 0; k < 3; k++) { s = Date.now(); await page.request.get(base + '/health'); t.health.push(Date.now() - s); }
    await context.close();
}
await browser.close();
const result = {runs, medianMs: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, median(v)])), navMedianMs: Object.fromEntries(Object.entries(nav).map(([k, v]) => [k, median(v)]))};
const navs = Object.values(result.navMedianMs); result.navRangeMs = [Math.min(...navs), Math.max(...navs)]; result.navMedianOfMedians = median(navs);
await fs.writeFile(path.join(out, 'speed.json'), JSON.stringify(result, null, 1));
console.log(JSON.stringify(result));
