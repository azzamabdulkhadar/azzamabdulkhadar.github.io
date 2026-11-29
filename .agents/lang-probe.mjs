// Switches language through the navbar (lazy locale chunks) and checks text + dir update.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
const chunks = [];
p.on('pageerror', e => errors.push(e.message));
p.on('request', r => { const m = r.url().match(/assets\/(hi|kn|ur)-/); if (m) chunks.push(m[1]); });
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
const read = () => p.evaluate(() => ({
  lang: document.documentElement.lang, dir: document.documentElement.dir,
  h2: document.querySelector('#about h2')?.getAttribute('aria-label') ?? document.querySelector('#about h2')?.textContent,
}));
const out = [await read()];
for (const code of ['hi', 'ur', 'en']) {
  await p.click('.nav-actions button:has-text("EN"), .nav-actions button:has-text("HI"), .nav-actions button:has-text("UR")');
  await p.waitForTimeout(300);
  await p.click(`.nav-lang-item >> nth=${['en', 'hi', 'kn', 'ur'].indexOf(code)}`);
  await p.waitForTimeout(900);
  out.push(await read());
}
console.log(JSON.stringify({ out, chunksLoaded: chunks }, null, 1), errors.length ? errors : 'no page errors');
await b.close();
