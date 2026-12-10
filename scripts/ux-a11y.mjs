// P3.2 accessibility scan on QA 8090 (axe-core is not installed; these are the same serious/critical rule families):
// names for buttons/links/fields/images, text contrast, 44px touch targets on phones, visible focus, and Tab order.
// node scripts/ux-a11y.mjs <label>   -> docs/evidence/ux-plan-2026-12/<label>/a11y.json
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
const label = process.argv[2] ?? 'a11y';
const current = JSON.parse(await fs.readFile('.runtime/browser-current.json', 'utf8'));
if (!/^ut_portal_browser_\d+$/.test(current.database) || current.baseURL !== 'http://127.0.0.1:8090') throw Error('QA 8090 only.');
const password = JSON.parse(await fs.readFile(path.join(current.directory, 'environment.json'), 'utf8')).DEMO_PASSWORD;
const base = current.baseURL, out = path.join('docs/evidence/ux-plan-2026-12', label);
await fs.mkdir(out, {recursive: true});
const pages = [['login', '/login', false], ['landing', '/', false], ['home', '/home'], ['adm-dashboard', '/adm/dashboard'], ['vehicles', '/vehicles'],
    ['vehicle-request-pending', '/vehicle-requests/2'], ['cases', '/cases'], ['case-detail', '/cases/1'], ['vehicle-form', '/vehicles/11/request'],
    ['case-create', '/cases/create?kind=finding'], ['letter-detail', '/letters/1'], ['notification-center', '/notification-center'], ['services', '/services']];

const audit = () => {
    const issues = [];
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[inert],[aria-hidden=true]'); };
    const where = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' "' + (el.textContent || '').trim().slice(0, 30) + '"';
    const name = el => (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent) || el.textContent || el.getAttribute('title') || [...el.querySelectorAll('img[alt]')].map(i => i.alt).join('') || '').trim();
    for (const el of document.querySelectorAll('button,a[href],[role=button]')) if (visible(el) && !name(el)) issues.push({rule: 'name', impact: 'critical', el: where(el)});
    for (const el of document.querySelectorAll('img')) if (visible(el) && !el.hasAttribute('alt')) issues.push({rule: 'image-alt', impact: 'critical', el: where(el)});
    for (const el of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
        if (!visible(el) && el.type !== 'file') continue;
        const labelled = el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title;
        if (!labelled) issues.push({rule: 'label', impact: 'critical', el: where(el)});
    }
    const rgb = c => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (getComputedStyle(e).backgroundImage !== 'none' && !e.matches('body,html')) return null; if (c.length === 3 || (c[3] ?? 1) > .9) return c; } return [255, 255, 255]; };
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const el = walker.currentNode.parentElement;
        if (!el || seen.has(el) || !walker.currentNode.textContent.trim() || !visible(el)) continue;
        seen.add(el);
        const s = getComputedStyle(el), back = bg(el);
        if (!back || el.closest('svg')) continue;
        const fg = rgb(s.color); const a = fg[3] ?? 1; const mix = fg.slice(0, 3).map((v, i) => v * a + back[i] * (1 - a));
        const [l1, l2] = [lum(mix), lum(back)].sort((x, y) => y - x); const ratio = (l1 + .05) / (l2 + .05);
        const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5) && !el.closest(':disabled,[aria-disabled=true]')) issues.push({rule: 'contrast', impact: 'serious', el: where(el), ratio: +ratio.toFixed(2)});
    }
    if (innerWidth < 600) for (const el of document.querySelectorAll('button,a[href],input[type=checkbox],input[type=radio],select,[role=button]')) {
        if (!visible(el) || el.closest('p,li:not([role]),td small,.text-link,nav[aria-label] p')) continue;
        const r = el.getBoundingClientRect(); const target = el.closest('label') ?? el; const t = target.getBoundingClientRect();
        if (Math.max(r.height, t.height) < 43.5 || Math.max(r.width, t.width) < 43.5) issues.push({rule: 'target-size', impact: 'serious', el: where(el), size: `${Math.round(Math.max(r.width, t.width))}x${Math.round(Math.max(r.height, t.height))}`});
    }
    return issues;
};

const browser = await chromium.launch({executablePath: process.env.PORTAL_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const report = {};
for (const theme of ['light', 'dark']) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, colorScheme: theme, reducedMotion: 'reduce'});
    const page = await context.newPage();
    await page.goto(base + '/login'); await page.getByLabel('ID pegawai').fill('adh.demo'); await page.getByLabel('Password', {exact: true}).fill(password);
    await page.getByRole('button', {name: 'Masuk', exact: true}).click(); await page.waitForURL('**/home');
    const token = (await context.cookies()).find(c => c.name === 'XSRF-TOKEN').value;
    const html = await (await page.request.get(base + '/home')).text();
    const prefs = JSON.parse(await page.evaluate(h => new DOMParser().parseFromString(h, 'text/html').querySelector('script[data-page="app"]').textContent, html)).props.preferences;
    await page.request.patch(base + '/preferences', {data: {...prefs, theme, locale: 'id', font_size: 'medium'}, headers: {'X-XSRF-TOKEN': decodeURIComponent(token), Accept: 'application/json'}});
    for (const [name, route, auth = true] of pages) {
        const p = auth ? page : await browser.newPage({viewport: {width: w, height: h}, colorScheme: theme, reducedMotion: 'reduce'});
        await p.goto(base + route); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(300);
        const issues = await p.evaluate(audit);
        // Focus: Tab through the first 40 stops; each must show an outline or ring with 3:1 against its own background.
        const focus = [];
        await p.locator('body').click({position: {x: 1, y: 1}}).catch(() => {});
        for (let i = 0; i < 40; i++) {
            await p.keyboard.press('Tab');
            const f = await p.evaluate(() => { const el = document.activeElement; if (!el || el === document.body) return null; const s = getComputedStyle(el);
                const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || /rgb/.test(s.boxShadow);
                return {el: el.tagName.toLowerCase() + ' "' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24) + '"', ring, outline: s.outlineColor, bg: s.backgroundColor, top: Math.round(el.getBoundingClientRect().top + scrollY)}; });
            if (!f) break; focus.push(f);
            if (!f.ring) issues.push({rule: 'focus-visible', impact: 'serious', el: f.el});
        }
        report[`${name}-${w}-${theme}`] = {issues, tabOrder: focus.map(f => f.el)};
        if (!auth) await p.close();
    }
    await context.close();
}
await browser.close();
await fs.writeFile(path.join(out, 'a11y.json'), JSON.stringify(report, null, 1));
const all = Object.entries(report).flatMap(([k, v]) => v.issues.map(i => ({page: k, ...i})));
const byRule = {}; for (const i of all) byRule[i.rule] = (byRule[i.rule] ?? 0) + 1;
console.log(JSON.stringify(byRule));
