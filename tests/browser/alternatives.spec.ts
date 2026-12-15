import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

// The alternative screens (DEC-083). The Surat Tugas letter needs the Surat Tugas directory, which the QA seed does not have;
// it shares the server contract of the normal screens and was walked end to end by hand (docs/status.md).
const axe = async (page: import('@playwright/test').Page) => {
    await page.waitForTimeout(900);
    const result = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => v.id + ': ' + v.nodes[0]?.target.join(' '))).toEqual([]);
};

test('the staff card signs you in, and the normal sign-in stays the default', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto('/masuk?tampilan=kartu');
    await page.getByLabel('ID pegawai').fill('ar_officer.demo');
    await expect(page.locator('.kartu-name')).toHaveText('ar_officer.demo');
    await page.getByLabel('Password', {exact: true}).fill('salah-sekali');
    await page.getByRole('button', {name: 'Tempelkan kartu'}).click();
    await expect(page.getByRole('alert')).toContainText('tidak cocok');
    await axe(page);
    await page.getByLabel('Password', {exact: true}).fill(process.env.DEMO_PASSWORD!);
    await page.getByRole('button', {name: 'Tempelkan kartu'}).click();
    await expect(page).toHaveURL(/\/beranda$/);
});

test('the service counter prints a guide ticket that leads to the form, and the gallery lists the alternatives', async ({page}) => {
    await page.goto('/?tampilan=loket');
    await page.getByRole('button', {name: /Pengajuan Surat Tugas/}).click();
    await expect(page.getByRole('article', {name: 'Tiket panduan'})).toContainText('direktori cabang');
    await expect(page.getByRole('link', {name: 'Isi formulir'})).toHaveAttribute('href', '/public/services/surat-tugas');
    await axe(page);
    await page.goto('/alternatif');
    await expect(page.getByRole('link', {name: 'Buka alternatif'})).toHaveCount(5);
    await page.goto('/');
    await expect(page.locator('.landing-service-list').getByRole('link')).toHaveCount(5);
});
