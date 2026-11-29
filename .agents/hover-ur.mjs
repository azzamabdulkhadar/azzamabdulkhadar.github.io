// Hovers each project row to check the floating preview, then opens one project.
import { chromium } from 'playwright';

const theme = process.argv[2] ?? 'dark';
const out = new URL('./shots/', import.meta.url);
const browser = await chromium.launch({ headless: true, channel: 'chromium' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((t) => { localStorage.setItem('portfolio-theme', t); localStorage.setItem('language', 'ur'); }, theme);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await page.evaluate(() => {
  const el = document.querySelector('.proj-list');
  const y = el.getBoundingClientRect().top + window.scrollY - 120;
  if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
});
await page.waitForTimeout(1500);
const rows = await page.$$('.proj-row-btn');
for (let i = 0; i < rows.length; i++) {
  const b = await rows[i].boundingBox();
  if (!b || b.y + 40 > 900) continue;
  await page.mouse.move(b.x + b.width * 0.55, b.y + 40, { steps: 8 });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: new URL(`hv3-ur-${theme}-${i}.png`, out).pathname.slice(1) });
}
await rows[0].click();
await page.waitForTimeout(1200);
await page.screenshot({ path: new URL(`pd3-ur-${theme}.png`, out).pathname.slice(1) });
await page.keyboard.press('Escape');
await page.waitForTimeout(800);
await page.$$eval('.proj-row-btn', els => els[1].click());
await page.waitForTimeout(1200);
await page.screenshot({ path: new URL(`pd3-ur-web-${theme}.png`, out).pathname.slice(1) });
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no page errors');

