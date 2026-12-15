import {test, expect, type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import {chooseLocale} from './helpers/preferences';

// Penyimpanan Bukti Transfer (DEC-084): save, find, change, and nobody but the AR Officer. All names are fictional.
const evidence = 'docs/evidence/bukti-transfer';
const pdf = (text: string) => Buffer.from('%PDF-1.4\n% ' + text + '\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const stamp = Date.now().toString();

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

async function fill(page: Page, customer: string) {
  await page.getByLabel('Nama sales').fill('Sales Contoh ' + stamp);
  await page.getByLabel('Nama customer').fill(customer);
  await page.getByLabel('Bank tujuan').fill('Bank Contoh');
  await page.getByLabel('Rekening tujuan').fill('000111222 Rekening contoh');
  await page.getByLabel('Tujuan pembayaran').fill('Pelunasan faktur contoh untuk suku cadang');
}

test('the AR Officer saves, finds, changes and reopens a transfer proof', async ({page}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const customer = 'PT Customer Contoh ' + stamp;
  await login(page, 'ar_officer.demo');
  await page.getByRole('link', {name: 'Bukti transfer', exact: true}).first().click();
  await expect(page.getByRole('heading', {name: 'Penyimpanan Bukti Transfer', level: 1})).toBeVisible();
  await page.getByRole('link', {name: 'Simpan bukti transfer', exact: true}).click();

  // The date starts at today (WIB) and can be changed.
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Jakarta'}).format(new Date());
  await expect(page.getByLabel('Tanggal transfer')).toHaveValue(today);
  await fill(page, customer);
  await page.getByLabel('Tanggal transfer').fill('2026-12-01');

  // No file yet: the page says so, keeps the answers and sends nothing.
  const save = page.getByRole('button', {name: 'Simpan bukti transfer', exact: true});
  await save.click();
  await expect(page.getByText('Lampirkan minimal satu bukti transfer.')).toBeVisible();
  const file = page.getByLabel('Tambah bukti transfer');
  await expect(file).toBeFocused();
  await file.setInputFiles({name: 'catatan.txt', mimeType: 'text/plain', buffer: Buffer.from('x')});
  await expect(page.getByText('Lampiran harus PDF, JPG, PNG, atau WebP.')).toBeVisible();
  await file.setInputFiles([{name: 'bukti.pdf', mimeType: 'application/pdf', buffer: pdf(stamp)}]);
  await file.setInputFiles([{name: 'bukti.png', mimeType: 'image/png', buffer: png}]);

  // Leaving with unsaved answers asks first.
  await page.getByRole('link', {name: 'Batal', exact: true}).click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Nama customer')).toHaveValue(customer);

  // A dropped connection keeps everything; the retry stores one record.
  await page.route('**/bukti-transfer', (route) => route.request().method() === 'POST' ? route.abort('failed') : route.continue());
  await save.click();
  await expect(page.getByText('Koneksi terputus sebelum bukti tersimpan.')).toBeVisible();
  await page.unroute('**/bukti-transfer');
  await save.click();
  await expect(page).toHaveURL(/\/bukti-transfer\/\d+$/);
  await expect(page.getByRole('heading', {name: customer, level: 1})).toBeVisible();
  await expect(page.getByText('Transfer Selasa, 1 Desember 2026')).toBeVisible();
  await expect(page.getByText(/^Disimpan .* WIB oleh Kukuh\.$/)).toBeVisible();
  const detail = page.url();
  const pdfHref = await page.getByRole('link', {name: 'Buka bukti.pdf'}).getAttribute('href');
  const served = await page.request.get(pdfHref!);
  expect(served.status()).toBe(200);
  expect(served.headers()['content-type']).toContain('application/pdf');

  // Search and filters.
  await page.goto('/bukti-transfer');
  await page.getByLabel('Cari bukti transfer').fill(customer.toLowerCase());
  await page.getByRole('button', {name: 'Cari', exact: true}).click();
  await expect(page.getByText('1 bukti transfer', {exact: true})).toBeVisible();
  await page.getByText('Filter', {exact: true}).click();
  await page.getByLabel('Transfer mulai').fill('2026-12-02');
  await page.getByRole('button', {name: 'Cari', exact: true}).click();
  await expect(page.getByText('Tidak ada bukti transfer yang cocok')).toBeVisible();
  await page.getByRole('link', {name: 'Hapus filter', exact: true}).first().click();
  await expect(page).toHaveURL(/\/bukti-transfer$/);
  await expect(page.getByLabel('Cari bukti transfer')).toHaveValue('');

  // Change: swap the image, keep the PDF.
  await page.goto(detail);
  await page.getByRole('link', {name: 'Ubah data', exact: true}).click();
  await page.getByLabel('Nama pengirim dana').fill('CV Pengirim Contoh');
  await page.getByRole('button', {name: 'Hapus bukti.png'}).click();
  await page.getByRole('button', {name: 'Simpan perubahan', exact: true}).click();
  await expect(page).toHaveURL(detail);
  await expect(page.getByText('CV Pengirim Contoh')).toBeVisible();
  await expect(page.getByText('bukti.png')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('other accounts see no link and get refused', async ({page}) => {
  for (const id of ['adh.demo', 'cashier.demo']) {
    await page.context().clearCookies();
    await login(page, id);
    await expect(page.locator('a[href^="/bukti-transfer"]')).toHaveCount(0);
    for (const path of ['/bukti-transfer', '/bukti-transfer/baru']) expect((await page.request.get(path)).status(), id + path).toBe(403);
  }
});

test('zero serious axe findings and no sideways scroll on every screen', async ({page}) => {
  test.setTimeout(300000);
  fs.mkdirSync(evidence, {recursive: true});
  await login(page, 'ar_officer.demo');
  await page.goto('/bukti-transfer/baru');
  await fill(page, 'PT Nama Customer Contoh yang Sangat Panjang Sekali ' + stamp);
  await page.getByLabel('Tambah bukti transfer').setInputFiles([{name: 'bukti-transfer-dengan-nama-berkas-yang-panjang-sekali-' + stamp + '.pdf', mimeType: 'application/pdf', buffer: pdf('b')}, {name: 'foto.png', mimeType: 'image/png', buffer: png}]);
  await page.getByRole('button', {name: 'Simpan bukti transfer', exact: true}).click();
  await expect(page).toHaveURL(/\/bukti-transfer\/\d+$/);
  const detail = new URL(page.url()).pathname;
  for (const [name, path] of [['daftar', '/bukti-transfer'], ['formulir', '/bukti-transfer/baru'], ['rincian', detail], ['ubah', detail + '/ubah']]) {
    for (const theme of ['light', 'dark']) {
      for (const font_size of ['small', 'medium', 'large']) {
        await prefs(page, {theme, font_size});
        for (const width of [320, 390, 760, 1024, 1440]) {
          await page.setViewportSize({width, height: 900});
          await page.goto(path);
          await expect(page.locator('main h1')).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${name} ${theme} ${font_size} ${width}`).toBe(true);
          if (width === 390 || width === 1440) expect(await seriousFindings(page), `${name} ${theme} ${font_size} ${width}`).toEqual([]);
          if (font_size === 'medium' && (width === 390 || width === 1440)) await page.screenshot({path: `${evidence}/${name}-${theme}-${width}.png`, fullPage: true});
        }
      }
    }
  }
  await prefs(page, {});
});
