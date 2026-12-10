import fs from 'node:fs';
const manifest=JSON.parse(fs.readFileSync(process.argv[2]??new URL('../public/build/manifest.json',import.meta.url),'utf8'));
const bootstrap='resources/js/app.tsx';
if(!manifest[bootstrap])throw Error('Bootstrap entry is missing from the build.');
const invalid=Object.entries(manifest).filter(([key,entry])=>key!==bootstrap&&entry.imports?.includes(bootstrap));
if(invalid.length)throw Error('Chunks must not import and restart the bootstrap entry: '+invalid.map(([key])=>key).join(', '));
console.log('Build graph passed: shared modules do not import the bootstrap entry.');
