import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {check, ratio, loadColors} from '../../design/tokens/contrast.mjs';
import {lint, lintSource} from '../../design/tokens/lint.mjs';
import {wibDate, wibTime, wibDateTime, rupiah} from '../../resources/js/lib/format.ts';
import {setLocale} from '../../resources/js/lib/i18n.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

test('generated token files match tokens.json (nobody edits them by hand)', () => {
  execFileSync(process.execPath, ['design/tokens/build.mjs', '--check'], {cwd: root, stdio: 'pipe'});
});

test('every foreground and ground pair of the design system passes WCAG 2.2 AA in both themes', () => {
  const results = check();
  assert.ok(results.length >= 60, 'the pair list must not shrink silently');
  const failures = results.filter((result) => !result.pass).map((r) => `${r.theme} ${r.foreground} on ${r.ground} ${r.measured.toFixed(2)}`);
  assert.deepEqual(failures, []);
});

test('the contrast math reproduces the ratios the design system publishes', () => {
  const colors = loadColors();
  const light = (name) => (typeof colors[name] === 'string' ? colors[name] : colors[name].light);
  const dark = (name) => colors[name].dark;
  assert.ok(Math.abs(ratio(light('teks'), light('kanvas')) - 15.82) < 0.1);
  assert.ok(Math.abs(ratio(light('teks-redup'), light('panel')) - 6.9) < 0.1);
  assert.ok(Math.abs(ratio(dark('teks'), dark('kanvas')) - 16.31) < 0.1);
  assert.ok(Math.abs(ratio(light('kuning'), light('kanvas')) - 1.29) < 0.05, 'kuning is never text on a light ground');
});

test('the redesigned files use tokens only: no raw color, no px font size, no stray !important', () => {
  assert.deepEqual(lint(), []);
  assert.equal(lintSource('x.tsx', '<p style={{color:"#fff"}}/>').length, 1);
  assert.equal(lintSource('x.css', 'a{color:rgb(0 0 0)}').length, 1);
  assert.equal(lintSource('x.css', 'a{font-size:14px}').length, 1);
  assert.equal(lintSource('x.tsx', '<a href="#main">x</a>').length, 0, 'an anchor is not a color');
  assert.equal(lintSource('x.css', 'a{width:1px !important}').length, 1);
  assert.equal(lintSource('x.css', '@media (prefers-reduced-motion: reduce){a{animation:none !important}}').length, 0);
});

test('every var(--token) in portal.css is defined by the generated tokens or the text size mechanism', () => {
  const tokens = fs.readFileSync(path.join(root, 'resources/css/tokens.css'), 'utf8');
  const defined = new Set([...tokens.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((match) => match[1]));
  defined.add('--font-scale'); // set by data-font-size in legacy-tokens.css until the last legacy page moves
  // Concentric corners (DEC-075): the parent sets the three --konsentris-* values and a child may set --radius-sendiri; the rest are computed inside the helper.
  for (const name of ['--konsentris-luar', '--konsentris-garis', '--konsentris-isi', '--radius-sendiri', '--jarak', '--lantai', '--lerp']) defined.add(name);
  const used = [...fs.readFileSync(path.join(root, 'resources/css/portal.css'), 'utf8').matchAll(/var\((--[a-z0-9-]+)/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(used)].filter((name) => !defined.has(name)), []);
});

test('WIB dates, times and rupiah follow the content rules', () => {
  setLocale('id');
  assert.equal(wibDate('2026-12-10T07:05:00Z'), '10 Des 2026');
  assert.equal(wibDate('2026-12-10T07:05:00Z', 'long'), '10 Desember 2026');
  assert.equal(wibDate('2026-12-12', 'weekday'), 'Sabtu, 12 Desember 2026');
  assert.equal(wibTime('2026-12-10T07:05:00Z'), '14.05 WIB');
  assert.equal(wibDateTime('2026-12-10T07:05:00Z'), '10 Des 2026, 14.05 WIB');
  assert.equal(wibTime('2026-12-10T17:30:00Z'), '00.30 WIB', 'WIB crosses midnight before UTC does');
  assert.equal(rupiah(1250000), 'Rp1.250.000');
  assert.equal(rupiah(null), '', 'an empty estimate stays empty, never Rp0');
  assert.equal(rupiah(0), 'Rp0', 'a real zero is still shown');
});
