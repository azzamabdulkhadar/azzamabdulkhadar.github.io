// Whole-page audit. Usage: node .agents/audit.mjs <width> <height> [reduce|no] [lang] [theme]
// Reports horizontal overflow, content left invisible after scrolling, small
// tap targets (touch widths) and page errors. Saves a full-page screenshot.
import { chromium } from 'playwright';
const [w = '390', h = '844', motion = 'no', lang = 'en', theme = 'dark'] = process.argv.slice(2);
const W = +w, H = +h, touch = W < 768;
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({
  viewport: { width: W, height: H }, isMobile: touch, hasTouch: touch,
  reducedMotion: motion === 'reduce' ? 'reduce' : 'no-preference',
});
await ctx.addInitScript(([l, t]) => { localStorage.setItem('language', l); localStorage.setItem('portfolio-theme', t); }, [lang, theme]);
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', e => errors.push(e.message));
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const t0 = Date.now();
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
const loadMs = Date.now() - t0;

// Walk the page so every whileInView animation fires
const total = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < total; y += Math.round(H * 0.6)) {
  await p.evaluate((yy) => { if (window.__lenis) window.__lenis.scrollTo(yy, { immediate: true, force: true }); else window.scrollTo(0, yy); }, y);
  await p.waitForTimeout(350);
}
await p.waitForTimeout(1500);

const report = await p.evaluate(({ W, touch }) => {
  const vw = document.documentElement.clientWidth;
  const out = { scrollWidth: document.documentElement.scrollWidth, vw, overflow: [], invisible: [], smallTargets: [] };
  const clipped = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (/(hidden|clip)/.test(s.overflowX) || /(hidden|clip)/.test(s.overflow)) return true;
    }
    return false;
  };
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${String(el.className?.baseVal ?? el.className).trim().split(/\s+/).slice(0, 2).join('.')}`;
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if ((r.right > vw + 1 || r.left < -1) && !clipped(el) && getComputedStyle(el).position !== 'fixed') out.overflow.push(`${name(el)} [${Math.round(r.left)}..${Math.round(r.right)}]`);
  }
  // Text-bearing elements in main that ended up transparent
  for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a, main button, footer p, footer a')) {
    if (el.closest('[aria-hidden="true"], [inert]')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !el.textContent.trim()) continue;
    let o = 1;
    for (let a = el; a && a !== document.body; a = a.parentElement) o *= parseFloat(getComputedStyle(a).opacity);
    if (o < 0.2) out.invisible.push(`${name(el)} "${el.textContent.trim().slice(0, 30)}" op=${o.toFixed(2)}`);
  }
  if (touch) {
    for (const el of document.querySelectorAll('a, button, [role="tab"], input, textarea')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (el.closest('[aria-hidden="true"]') || el.closest('nav ul') && false) continue;
      if (r.height < 32 && r.width < 32 * 6) out.smallTargets.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)}"`);
    }
  }
  return out;
}, { W, touch });

await p.screenshot({ path: new URL(`./shots/audit-${W}-${motion}-${lang}-${theme}.png`, import.meta.url).pathname.slice(1), fullPage: true });
const uniq = (a) => [...new Set(a)];
console.log(JSON.stringify({
  loadMs, scrollWidth: report.scrollWidth, vw: report.vw,
  overflow: uniq(report.overflow).slice(0, 15),
  invisible: uniq(report.invisible).slice(0, 15),
  smallTargets: uniq(report.smallTargets).slice(0, 25),
  errors,
}, null, 1));
await b.close();
