// Captures the hero after each morph has settled to verify the shapes read clearly.
// Usage: node .agents/shapes-shot.mjs <dark|light> [width] [height]
import { chromium } from 'playwright';

const theme = process.argv[2] ?? 'dark';
const width = Number(process.argv[3] ?? 1440);
const height = Number(process.argv[4] ?? 900);
const out = new URL('./shots/', import.meta.url);
const browser = await chromium.launch({ headless: true, channel: 'chromium' });
const ctx = await browser.newContext({ viewport: { width, height } });
await ctx.addInitScript((t) => localStorage.setItem('portfolio-theme', t), theme);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await page.waitForSelector('canvas', { timeout: 15000 }).catch(() => console.log('no canvas'));

// The rotating word sits under the "I design & build" label; wait for it to change,
// then give the morph (1.5s) time to settle before capturing.
const word = () => page.evaluate(() => document.querySelector('[data-rotating-word]')?.getAttribute('data-rotating-word') ?? '');
let last = await word();
await page.waitForTimeout(2200);
for (let i = 0; i < 5; i++) {
  const name = `shape-${theme}-${width}-${i}.png`;
  await page.screenshot({ path: new URL(name, out).pathname.slice(1) });
  console.log(name, '=>', last);
  const start = Date.now();
  while ((await word()) === last && Date.now() - start < 6000) await page.waitForTimeout(100);
  last = await word();
  await page.waitForTimeout(2200);
}
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no page errors');
