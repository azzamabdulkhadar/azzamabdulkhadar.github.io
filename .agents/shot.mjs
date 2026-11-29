// Local visual check: screenshots of the preview build in both themes.
import { chromium } from 'playwright';

const url = process.argv[2] ?? 'http://localhost:4173/';
const out = new URL('./shots/', import.meta.url);
const browser = await chromium.launch({ headless: true, channel: 'chromium' });
const errors = [];

async function run(name, { width, height, theme, scrollTo, mobile }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: !!mobile, hasTouch: !!mobile });
  await ctx.addInitScript((t) => localStorage.setItem('portfolio-theme', t), theme);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.mouse.move(width * 0.3, height * 0.55);
  await page.waitForTimeout(3200);
  if (scrollTo) {
    await page.evaluate((y) => window.scrollTo(0, y), scrollTo);
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ timeout: 90000, path: new URL(`${name}.png`, out).pathname.slice(1) });
  await ctx.close();
}

await run('desktop-dark', { width: 1440, height: 900, theme: 'dark' });
await run('desktop-light', { width: 1440, height: 900, theme: 'light' });
await run('mobile-dark', { width: 390, height: 844, theme: 'dark', mobile: true });
await run('desktop-dark-about', { width: 1440, height: 900, theme: 'dark', scrollTo: 1000 });
await browser.close();
console.log(errors.length ? errors.join('\n') : 'no page errors');
