// Adds new translation keys to every locale file. Usage: node .agents/add-keys.mjs <keys.json>
// keys.json: { "en": { "about.now": "Now" }, "hi": { ... }, ... }
import fs from 'node:fs';

const keys = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const [lang, entries] of Object.entries(keys)) {
  const file = new URL(`../src/locales/${lang}.json`, import.meta.url);
  const raw = fs.readFileSync(file, 'utf8');
  const indent = raw.match(/^\{\r?\n(\s+)/)?.[1] ?? '  ';
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const json = JSON.parse(raw);
  for (const [path, value] of Object.entries(entries)) {
    const parts = path.split('.');
    let node = json;
    for (const p of parts.slice(0, -1)) node = node[p] ??= {};
    node[parts.at(-1)] = value;
  }
  fs.writeFileSync(file, JSON.stringify(json, null, indent).replace(/\n/g, eol) + (raw.endsWith('\n') ? eol : ''));
  console.log(lang, Object.keys(entries).length, 'keys');
}
