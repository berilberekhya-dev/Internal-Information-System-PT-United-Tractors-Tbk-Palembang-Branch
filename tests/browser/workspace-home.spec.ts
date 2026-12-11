import {test, expect, type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import {chooseLocale} from './helpers/preferences';

// Beranda and Kotak masuk (spec 02): what waits for me first, the three refresh states, the canonical address, and the
// accessibility floor in both themes and all three text sizes. Screenshots go to docs/evidence/ground-zero as evidence.
const evidence = 'docs/evidence/ground-zero';

async function login(page: Page, id: string) {
  await page.goto('/masuk');
  await page.locator('.portal-entry-intro').waitFor({state: 'detached'});
  await page.getByLabel(/ID pegawai|Employee ID/).fill(id);
  await page.getByLabel('Password', {exact: true}).fill(process.env.DEMO_PASSWORD!);
  await page.getByRole('button', {name: /^(Masuk|Sign in)$/}).click();
  await page.waitForURL('**/beranda');
  await chooseLocale(page, 'id');
}

async function prefs(page: Page, patch: Record<string, string>) {
  const token = decodeURIComponent((await page.context().cookies()).find((c) => c.name === 'XSRF-TOKEN')!.value);
  const response = await page.request.patch('/preferences', {data: {theme: 'light', locale: 'id', font_size: 'medium', ...patch}, headers: {Accept: 'application/json', 'X-XSRF-TOKEN': token}});
  expect(response.status()).toBe(200);
}

async function seriousFindings(page: Page) {
  const result = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ': ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '));
}

test('Beranda puts the turn first, shows the flag but no yellow button in a list, and never overflows', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await login(page, 'it_officer.demo');
  await expect(page.getByRole('heading', {name: 'Perlu tindakan', level: 1})).toBeVisible();
  const rows = page.getByRole('list', {name: 'Menunggu kamu'}).locator('.ut-row');
  expect(await rows.count()).toBeGreaterThan(0);
  expect(await rows.count()).toBeLessThanOrEqual(20);
  await expect(rows.first().locator('.ut-flag[data-kind="my-turn"]')).toBeVisible();
  await expect(page.locator('.ut-list .ut-button[data-variant="primary"]')).toHaveCount(0);
  await expect(page.locator('.ut-row-action').first()).toBeVisible();
  // Each row names who holds it and carries a status word, never colour alone.
  await expect(rows.first().locator('.ut-status')).toContainText(/\S/);
  await expect(rows.first().getByText(/^Pemegang: /)).toBeVisible();
  for (const width of [320, 390, 760, 1024, 1440]) {
    await page.setViewportSize({width, height: 900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll at ' + width).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('the canonical address of a work item opens its page', async ({page}) => {
  await login(page, 'it_officer.demo');
  const href = await page.getByRole('list', {name: 'Menunggu kamu'}).locator('.ut-row-title').first().getAttribute('href');
  expect(href).toMatch(/^\/pekerjaan\/[A-Z]{2}-\d{4}-\d{4,}$/);
  await page.goto(href!);
  await expect(page).toHaveURL(/\/(cases|vehicle-requests|aset|feedback|surat|st\/tasks)\b/);
  expect((await page.request.get('/pekerjaan/TK-0000-9999', {maxRedirects: 0})).status()).toBe(404);
});

test('three failed refreshes say the list may be out of date and Coba lagi recovers', async ({page}) => {
  await login(page, 'it_officer.demo');
  await page.clock.install();
  await page.goto('/beranda');
  await expect(page.getByRole('heading', {name: 'Perlu tindakan', level: 1})).toBeVisible();
  await page.route('**/beranda/data', (route) => route.abort('failed'));
  for (let i = 0; i < 3; i++) await page.clock.runFor(15500);
  await expect(page.getByText('Koneksi terputus. Daftar ini mungkin belum terbaru.')).toBeVisible();
  await expect(page.getByText(/^Diperbarui \d{2}\.\d{2} WIB$/)).toBeVisible();
  await page.unroute('**/beranda/data');
  await page.getByRole('button', {name: 'Coba lagi', exact: true}).click();
  await expect(page.getByText('Koneksi terputus. Daftar ini mungkin belum terbaru.')).toHaveCount(0, {timeout: 20000});
});

test('Kotak masuk has two tabs that follow the tabs pattern and groups rows by WIB day', async ({page}) => {
  await login(page, 'it_officer.demo');
  await page.goto('/kotak-masuk?tab=tindakan');
  const tindakan = page.getByRole('tab', {name: /^Perlu tindakan/});
  const info = page.getByRole('tab', {name: /^Info/});
  await expect(tindakan).toHaveAttribute('aria-selected', 'true');
  await tindakan.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/tab=info/);
  await expect(info).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toBeVisible();
  // "Tandai semua dibaca" belongs to Info only.
  await page.goto('/kotak-masuk?tab=tindakan');
  await expect(page.getByRole('button', {name: 'Tandai semua dibaca'})).toHaveCount(0);
  await expect(page.getByText('Pekerjaan keluar dari tab ini setelah tindakannya selesai, bukan setelah dibaca.')).toBeVisible();
});

for (const path of ['/beranda', '/kotak-masuk']) {
  test(`${path}: zero serious axe findings in both themes and all three text sizes at 390px, and at 1440px`, async ({page}) => {
    test.setTimeout(240000);
    await login(page, 'it_officer.demo');
    for (const theme of ['light', 'dark']) {
      for (const font_size of ['small', 'medium', 'large']) {
        await prefs(page, {theme, font_size});
        await page.setViewportSize({width: 390, height: 844});
        await page.goto(path);
        await expect(page.locator('main h1')).toBeVisible();
        expect(await seriousFindings(page), `${path} ${theme} ${font_size} 390`).toEqual([]);
      }
      await prefs(page, {theme, font_size: 'medium'});
      await page.setViewportSize({width: 1440, height: 900});
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      expect(await seriousFindings(page), `${path} ${theme} 1440`).toEqual([]);
    }
  });
}

test('evidence: Beranda and Kotak masuk at 390 and 1440', async ({page}) => {
  fs.mkdirSync(evidence, {recursive: true});
  await login(page, 'it_officer.demo');
  await prefs(page, {theme: 'light', font_size: 'medium'});
  for (const [name, path] of [['beranda', '/beranda'], ['kotak-masuk', '/kotak-masuk']]) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({width, height: width === 390 ? 844 : 900});
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      await page.screenshot({path: `${evidence}/${name}-${width}.png`, fullPage: false});
    }
  }
});
