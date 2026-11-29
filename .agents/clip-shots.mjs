// Close-up shots of the hero rotator, navbar and feedback verdict per language.
// Usage: node .agents/clip-shots.mjs <tag> [width]
import { chromium } from 'playwright';
const [tag = 'x', w = '1024'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chromium' });
for (const lang of ['ur', 'hi', 'kn']) {
  const ctx = await b.newContext({ viewport: { width: +w, height: 768 } });
  await ctx.addInitScript((l) => { localStorage.setItem('portfolio-theme', 'light'); localStorage.setItem('language', l); }, lang);
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  const shot = async (sel, name, pad = 30) => {
    const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
    if (!r) return console.log('missing', sel);
    await p.screenshot({ path: new URL(`./shots/${tag}-${name}-${lang}.png`, import.meta.url).pathname.slice(1), clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: Math.min(+w, r.w + pad * 2), height: r.h + pad * 2 } });
  };
  await shot('.hero-role', 'rot');
  await shot('header', 'nav', 0);
  await p.evaluate(() => { const el = document.getElementById('feedback'); const y = el.getBoundingClientRect().top + scrollY; window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelectorAll('.fb-score')[2]?.click());
  await p.waitForTimeout(900);
  await shot('.fb-verdict', 'fb', 40);
  await ctx.close();
}
await b.close();
console.log('done');
