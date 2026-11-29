// Reproduces headlines staying hidden after a language switch.
// Reports the vertical offset of headline letters/words in About (0 = shown).
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 800 } })).newPage();
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
const scrollTo = (sel) => p.evaluate((s) => { const el = document.querySelector(s); const y = el.getBoundingClientRect().top + scrollY - 150; window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); }, sel);
const state = () => p.evaluate(() => [...document.querySelectorAll('h2')].slice(0, 6).map(h => {
  const u = h.querySelector('.split-unit');
  return `${(h.getAttribute('aria-label') || '').slice(0, 18)} y=${u ? Math.round(new DOMMatrix(getComputedStyle(u).transform).m42) : '-'}`;
}));
await scrollTo('#about'); await p.waitForTimeout(1500);
const before = await state();
for (const code of ['hi', 'kn']) {
  await p.evaluate(() => document.querySelector('button[aria-label="Switch language"]').click());
  await p.waitForTimeout(300);
  await p.evaluate((i) => document.querySelectorAll('.nav-lang-item')[i].click(), ['en', 'hi', 'kn', 'ur'].indexOf(code));
  await p.waitForTimeout(1500);
}
const afterSwitch = await state();
await scrollTo('#skills'); await p.waitForTimeout(1500);
await scrollTo('#projects'); await p.waitForTimeout(1500);
const afterScroll = await state();
await p.screenshot({ path: new URL('./shots/headline-probe.png', import.meta.url).pathname.slice(1) });
console.log(JSON.stringify({ before, afterSwitch, afterScroll }, null, 1));
await b.close();


