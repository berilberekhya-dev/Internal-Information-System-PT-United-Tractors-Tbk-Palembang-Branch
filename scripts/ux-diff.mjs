// Compare two screenshot folders from ux-screenshots.mjs: node scripts/ux-diff.mjs <before-label> <after-label>
// Prints changed-pixel share per image and writes red-marked diff PNGs into <after>/diff/.
import fs from 'node:fs';
import path from 'node:path';
import {PNG} from 'pngjs';

const dir = label => path.join('docs/evidence/ux-plan-2026-12', label);
const [a, b] = process.argv.slice(2).map(dir);
fs.mkdirSync(path.join(b, 'diff'), {recursive: true});
const rows = [];
for (const name of fs.readdirSync(a).filter(n => n.endsWith('.png'))) {
    if (!fs.existsSync(path.join(b, name))) { rows.push([name, 'missing']); continue; }
    const x = PNG.sync.read(fs.readFileSync(path.join(a, name)));
    const y = PNG.sync.read(fs.readFileSync(path.join(b, name)));
    if (x.width !== y.width || x.height !== y.height) { rows.push([name, `size ${x.width}x${x.height} -> ${y.width}x${y.height}`]); continue; }
    const out = new PNG({width: x.width, height: x.height});
    let changed = 0;
    for (let i = 0; i < x.data.length; i += 4) {
        const d = Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]);
        const hit = d > 24;
        if (hit) changed++;
        out.data[i] = hit ? 255 : y.data[i] * .3; out.data[i + 1] = hit ? 0 : y.data[i + 1] * .3; out.data[i + 2] = hit ? 0 : y.data[i + 2] * .3; out.data[i + 3] = 255;
    }
    const share = changed / (x.width * x.height);
    if (changed) fs.writeFileSync(path.join(b, 'diff', name), PNG.sync.write(out));
    rows.push([name, (share * 100).toFixed(3) + '%']);
}
for (const [n, v] of rows) console.log(v.padStart(12), n);
