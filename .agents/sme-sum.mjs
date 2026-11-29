// Summarises source-map-explorer JSON by package / top-level src folder.
import fs from 'node:fs';
const raw = fs.readFileSync(new URL('./sme.json', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const data = JSON.parse(raw);
const files = data.results[0].files;
const groups = {};
for (const [path, { size }] of Object.entries(files)) {
  const m = path.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
  const key = m ? m[1] : path.replace(/^.*?src\//, 'src/').split('/').slice(0, 3).join('/');
  groups[key] = (groups[key] ?? 0) + size;
}
Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 25)
  .forEach(([k, v]) => console.log(String((v / 1024).toFixed(1)).padStart(8), 'kB', k));
console.log('total', (data.results[0].totalBytes / 1024).toFixed(1), 'kB');
