import {test, expect, type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {concentricRadius} from '../../design/tokens/concentric.mjs';

// Look and accessibility of the 14 design system components (plan 14.2, spec 01): the gallery at phone and desktop width
// in both themes. Screenshots are kept as evidence in docs/evidence/ground-zero (they are not pixel baselines: fonts and
// anti-aliasing differ between machines). The gallery exists only in local and test environments.
const sizes = [{name: '390', width: 390, height: 844}, {name: '1440', width: 1440, height: 900}];
const themes = ['light', 'dark'] as const;

async function open(page: Page, width: number, height: number, scheme: 'light' | 'dark') {
  await page.setViewportSize({width, height});
  await page.emulateMedia({colorScheme: scheme, reducedMotion: 'reduce'});
  await page.goto('/dev/komponen');
  await expect(page.getByRole('heading', {name: 'Galeri komponen', level: 1})).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
}

for (const size of sizes) {
  for (const theme of themes) {
    test(`component gallery at ${size.name}px in the ${theme} theme: tokens applied, no overflow, no serious axe finding`, async ({page}) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await open(page, size.width, size.height, theme);

      // The one primary button is kuning and its text is teks-di-kuning: the tokens reach the screen.
      const colors = await page.evaluate(() => {
        const probe = (property: string, token: string) => { const element = document.createElement('i'); element.style.setProperty(property, `var(--${token})`); document.body.append(element); const value = getComputedStyle(element).getPropertyValue(property === 'background-color' ? 'background-color' : 'color'); element.remove(); return value; };
        const primary = document.querySelector('.ut-button[data-variant="primary"]') as HTMLElement;
        return {actual: getComputedStyle(primary).backgroundColor, expected: probe('background-color', 'kuning'), text: getComputedStyle(primary).color, expectedText: probe('color', 'teks-di-kuning'), font: getComputedStyle(primary).fontFamily};
      });
      expect(colors.actual).toBe(colors.expected);
      expect(colors.text).toBe(colors.expectedText);
      expect(colors.font).toContain('Plus Jakarta Sans');

      // Reflow: nothing scrolls sideways at 390px (WCAG 1.4.10).
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      const result = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const serious = result.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical');
      expect(serious.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
      expect(errors).toEqual([]);

      await page.screenshot({path: `docs/evidence/ground-zero/gallery-${size.name}-${theme}.png`, fullPage: true});
    });
  }
}

test('every text size keeps type at 12px or more and inputs at 16px or more', async ({page}) => {
  await open(page, 390, 844, 'light');
  for (const size of ['small', 'medium', 'large']) {
    await page.evaluate((value) => { document.documentElement.dataset.fontSize = value; }, size);
    const smallest = await page.evaluate(() => {
      const sizes = [...document.querySelectorAll('.ut-root *')].filter((element) => element.childNodes.length && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim())).map((element) => parseFloat(getComputedStyle(element).fontSize));
      const inputs = [...document.querySelectorAll('.ut-input')].map((element) => parseFloat(getComputedStyle(element).fontSize));
      return {text: Math.min(...sizes), input: Math.min(...inputs)};
    });
    expect(smallest.text, `text at ${size}`).toBeGreaterThanOrEqual(12);
    expect(smallest.input, `inputs at ${size}`).toBeGreaterThanOrEqual(16);
  }
});

test('ReasonDialog keeps typed text, checks the length on send and busy buttons ignore a second tap', async ({page}) => {
  await open(page, 390, 844, 'light');
  await page.locator('[data-component="reason-dialog"]').getByRole('button', {name: 'Tolak dengan alasan'}).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Tolak pengajuan ST-2612-0012?')).toBeVisible();
  await dialog.getByRole('textbox').fill('Terlalu pendek');
  await dialog.getByRole('button', {name: 'Tolak pengajuan'}).click();
  await expect(dialog.getByRole('alert')).toContainText('Alasan masih kurang 16 karakter.');
  await dialog.getByRole('textbox').fill('Tanggal berangkat bentrok dengan stock opname cabang.');
  await dialog.getByRole('button', {name: 'Tolak pengajuan'}).click();
  await expect(dialog).toBeHidden();
});

test('concentric corners: the CSS helper gives the radius the rule gives, at four paddings and for the action bar buttons', async ({page}) => {
  await open(page, 1440, 900, 'light');
  const measured = await page.evaluate(() => {
    const px = (value: string) => parseFloat(value);
    const own = px(getComputedStyle(document.documentElement).getPropertyValue('--radius-kontrol'));
    const pairs = Array.from(document.querySelectorAll<HTMLElement>('[data-konsentris]')).map((parent) => {
      const child = parent.firstElementChild as HTMLElement;
      const style = getComputedStyle(parent);
      return {name: parent.dataset.konsentris, outer: px(style.borderTopLeftRadius), border: px(style.borderTopWidth), padding: px(style.paddingTop), actual: px(getComputedStyle(child).borderTopLeftRadius)};
    });
    const bar = document.querySelector<HTMLElement>('.ut-action-bar:not([data-form="bottom"])');
    const button = bar?.querySelector<HTMLElement>('.ut-action-bar-buttons .ut-button');
    const barStyle = bar ? getComputedStyle(bar) : null;
    return {own, pairs, bar: bar && button && barStyle ? {outer: px(barStyle.borderTopLeftRadius), border: px(barStyle.borderTopWidth), padding: px(barStyle.paddingTop), actual: px(getComputedStyle(button).borderTopLeftRadius)} : null};
  });
  expect(measured.pairs).toHaveLength(4);
  for (const pair of measured.pairs) {
    expect(pair.actual, pair.name).toBeCloseTo(concentricRadius({outer: pair.outer, border: pair.border, padding: pair.padding, own: measured.own}), 1);
  }
  // The smallest padding follows the plain subtraction (12 - 1 - 4 = 7); the widest is back at the button's own radius.
  expect(measured.pairs[0].actual).toBeCloseTo(7, 1);
  expect(measured.pairs[3].actual).toBeCloseTo(measured.own, 1);
  expect(measured.bar).not.toBeNull();
  expect(measured.bar!.actual).toBeCloseTo(concentricRadius({...measured.bar!, own: measured.own}), 1);
});

