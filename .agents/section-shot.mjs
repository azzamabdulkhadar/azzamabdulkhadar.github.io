// Steps through one section a viewport at a time and saves screenshots.
// Usage: node .agents/section-shot.mjs <sectionId> [theme] [width] [height] [lang]
import { chromium } from 'playwright';

const [id = 'about', theme = 'dark', w = '1440', h = '900', lang = 'en'] = process.argv.slice(2);
const width = Number(w), height = Number(h);
const out = new URL('./shots/', import.meta.url);
const browser = await chromium.launch({ headless: true, channel: 'chromium' });
const ctx = await browser.newContext({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768 });
await ctx.addInitScript(([t, l]) => { localStorage.setItem('portfolio-theme', t); localStorage.setItem('language', l); }, [theme, lang]);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

const box = await page.evaluate((sid) => {
  const el = document.getElementById(sid) ?? document.querySelector(sid);
  const r = el.getBoundingClientRect();
  return { top: r.top + window.scrollY, height: r.height };
}, id);

const scrollTo = (y) => page.evaluate((yy) => {
  if (window.__lenis) window.__lenis.scrollTo(yy, { immediate: true, force: true });
  else window.scrollTo(0, yy);
}, y);

const step = Math.round(height * 0.85);
let n = 0;
for (let y = box.top - 72; y < box.top + box.height - height * 0.3 && n < 8; y += step, n++) {
  await scrollTo(y);
  await page.waitForTimeout(1600);
  const name = `${id}-${theme}-${width}-${lang}-${n}.png`;
  await page.screenshot({ path: new URL(name, out).pathname.slice(1) });
  console.log(name);
}
await browser.close();
console.log('section height', Math.round(box.height), errors.length ? errors.join('\n') : 'no page errors');
