// Token lint for the redesigned parts of the portal (CLAUDE.md, "Design rules"):
//   - no raw color (hex, rgb(), hsl(), oklch()) outside resources/css/tokens.css
//   - no font size in px (the text size setting of DEC-055 scales rem through the tokens)
//   - no !important outside the reduced motion block (DEC-069)
// It only scans the files in the scope below. A legacy page joins the scope in the same commit that moves it,
// so the lint can never block pages that still use the old CSS (plan 12.6).
//
//   node design/tokens/lint.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const scope = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens/lint-scope.json'), 'utf8'));

const walk = (target) => {
  const full = path.join(root, target);
  if (!fs.existsSync(full)) return [];
  if (fs.statSync(full).isFile()) return [target];
  return fs.readdirSync(full, {withFileTypes: true}).flatMap((entry) => walk(path.posix.join(target, entry.name)));
};

export const files = () => [...new Set(scope.include.flatMap(walk))].filter((file) => /\.(tsx?|css)$/.test(file) && !scope.exclude.includes(file));

const rules = [
  {name: 'raw color', pattern: /(?<![\w&])#[0-9a-fA-F]{3,4}(?:[0-9a-fA-F]{2}){0,2}\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|color-mix)\(/g},
  {name: 'font size in px', pattern: /font-size\s*:\s*\d+(?:\.\d+)?px|fontSize\s*:\s*['"`]?\d+(?:\.\d+)?px|text-\[\d+(?:\.\d+)?px\]/g},
];

export function lintSource(file, source) {
  const problems = [];
  const lines = source.split('\n');
  let inReducedMotion = false;
  lines.forEach((line, index) => {
    if (/@media\s*\(prefers-reduced-motion/.test(line)) inReducedMotion = true;
    // An anchor such as href="#main" is not a color; a hex value there would also have to be 3 to 8 hex digits.
    const text = line.replace(/\b(?:href|id|aria-controls|htmlFor)=["'{][^"']*["'}]/g, '');
    for (const rule of rules) {
      for (const match of text.matchAll(rule.pattern)) problems.push({file, line: index + 1, rule: rule.name, text: match[0]});
    }
    if (/\.css$/.test(file) && /!important/.test(line) && !inReducedMotion) problems.push({file, line: index + 1, rule: '!important', text: '!important'});
  });
  return problems;
}

export function lint() {
  return files().flatMap((file) => lintSource(file, fs.readFileSync(path.join(root, file), 'utf8')));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = lint();
  for (const problem of problems) console.error(`${problem.file}:${problem.line} ${problem.rule}: ${problem.text}`);
  if (problems.length) process.exit(1);
  console.log(`Token lint passes on ${files().length} files.`);
}
