// Checks every foreground and ground pair the design system names (README "Contrast" table and the usage notes
// of tokens.json) against WCAG 2.2 AA, in both themes. Fails (exit 1) on a miss, so a token edit cannot ship
// an unreadable pair. Text needs 4.5:1; control edges, focus rings and chart marks need 3:1.
//
//   node design/tokens/contrast.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// OKLCH -> linear sRGB (Ottosson), then WCAG relative luminance. Out-of-gamut channels are clipped.
export function luminance(value) {
  const match = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(value.trim());
  if (!match) throw new Error(`Unsupported color value: ${value}`);
  const [L, C, h] = [Number(match[1]), Number(match[2]), (Number(match[3]) * Math.PI) / 180];
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (x) => Math.min(1, Math.max(0, x));
  const r = clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
}

export function ratio(foreground, ground) {
  const [x, y] = [luminance(foreground), luminance(ground)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// [foreground, ground, minimum ratio]
export const pairs = [
  ['teks', 'kanvas', 4.5], ['teks', 'panel', 4.5], ['teks', 'cekung', 4.5],
  ['teks-redup', 'kanvas', 4.5], ['teks-redup', 'panel', 4.5], ['teks-redup', 'cekung', 4.5],
  ['teks-di-kuning', 'kuning', 4.5], ['teks-di-kuning', 'kuning-tekan', 4.5],
  ['bahaya', 'panel', 4.5], ['bahaya', 'kanvas', 4.5],
  ['teks-di-bahaya', 'bahaya', 4.5], ['teks-di-bahaya', 'bahaya-tekan', 4.5],
  ['bingkai-teks', 'bingkai', 4.5], ['bingkai-teks-redup', 'bingkai', 4.5],
  ['status-netral-teks', 'status-netral-bg', 4.5], ['status-netral-teks', 'panel', 4.5],
  ['status-diproses-teks', 'status-diproses-bg', 4.5], ['status-selesai-teks', 'status-selesai-bg', 4.5],
  ['status-ditolak-teks', 'status-ditolak-bg', 4.5], ['status-ditahan-teks', 'status-ditahan-bg', 4.5],
  ['teks-di-verdik', 'verdik-sah', 4.5], ['teks-di-verdik', 'verdik-tidak-sah', 4.5], ['teks-di-verdik', 'verdik-netral', 4.5],
  ['garis-kontrol', 'panel', 3], ['garis-kontrol', 'kanvas', 3],
  ['status-menunggu-garis', 'panel', 3],
  ['fokus', 'panel', 3], ['fokus', 'kanvas', 3], ['kuning', 'bingkai', 3],
  ['grafik-seri', 'panel', 3], ['grafik-sorot', 'panel', 3],
];

export function loadColors() {
  const tokens = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens/tokens.json'), 'utf8'));
  return Object.fromEntries(tokens.color.tokens.map((token) => [token.name, token.value]));
}

export function check() {
  const colors = loadColors();
  const results = [];
  for (const theme of ['light', 'dark']) {
    const value = (name) => {
      const entry = colors[name];
      if (!entry) throw new Error(`Unknown token in the contrast list: ${name}`);
      return typeof entry === 'string' ? entry : entry[theme] ?? entry.light;
    };
    for (const [foreground, ground, minimum] of pairs) {
      const measured = ratio(value(foreground), value(ground));
      results.push({theme, foreground, ground, minimum, measured, pass: measured >= minimum});
    }
  }
  return results;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const results = check();
  const failures = results.filter((result) => !result.pass);
  for (const result of failures) {
    console.error(`FAIL ${result.theme}: ${result.foreground} on ${result.ground} is ${result.measured.toFixed(2)}:1, needs ${result.minimum}:1`);
  }
  if (failures.length) process.exit(1);
  console.log(`${results.length} contrast pairs pass in light and dark.`);
}
