import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

test('the interactive front page picks a service for you, stays reachable and calm', async ({page}) => {
    await page.goto('/');
    await page.getByRole('link', {name: 'Coba tampilan interaktif'}).click();
    await expect(page).toHaveURL(/\/\?tampilan=main$/);
    await expect(page.getByRole('heading', {level: 1, name: 'Layanan UT Palembang'})).toBeVisible();
    const tiles = page.locator('.play-tiles a');
    await expect(tiles).toHaveCount(5);
    expect(await tiles.evaluateAll(links => links.map(link => link.getAttribute('href')))).toEqual(expect.arrayContaining(['/public/services/it', '/public/services/vehicle', '/public/services/surat-tugas']));
    await expect(page.getByRole('link', {name: /^Buka /})).toHaveCount(0);

    await page.getByRole('button', {name: 'Mau pinjam kendaraan'}).click();
    await expect(page.getByRole('status').filter({hasText: 'Cocok untuk kamu'})).toContainText('Pinjam Kendaraan');
    await expect(page.locator('.play-tile[data-hot="true"]')).toHaveAttribute('href', '/public/services/vehicle');
    await expect(page.getByRole('link', {name: 'Buka Pinjam Kendaraan'})).toHaveAttribute('href', '/public/services/vehicle');
    await page.getByRole('button', {name: 'Mau pinjam kendaraan'}).click();
    await expect(page.locator('.play-tile[data-hot="true"]')).toHaveCount(0);

    for (const width of [320, 390, 1440]) {
        await page.setViewportSize({width, height: 900});
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `no sideways scroll at ${width}`).toBeLessThanOrEqual(0);
    }
    for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({colorScheme: scheme});
        await page.waitForTimeout(900); // let the tile hop and the truck settle so axe reads final colors
        const result = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(result.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => v.id + ': ' + v.nodes[0]?.target.join(' ')), `axe in ${scheme}`).toEqual([]);
    }

    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.getByRole('button', {name: 'Dinas ke luar kota'}).click();
    expect(await page.locator('.play-truck-body').evaluate(node => getComputedStyle(node).animationName)).toBe('none');
    expect(await page.locator('.play-truck').evaluate(node => getComputedStyle(node).transitionDuration)).toBe('0s');

    await page.getByRole('link', {name: 'Kembali ke tampilan biasa'}).click();
    await expect(page).toHaveURL(/127\.0\.0\.1:8090\/$/);
    await expect(page.locator('.landing-service-list').getByRole('link')).toHaveCount(5);
});
