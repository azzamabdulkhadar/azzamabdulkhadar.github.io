// Finds text whose line box is cut by an overflow-clipping ancestor or by the viewport edge.
// Usage: node .agents/clip-probe.mjs [width] [height] [lang] [theme]
import { chromium } from 'playwright';
const [w = '1024', h = '768', lang = 'ur', theme = 'light'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, isMobile: +w < 768, hasTouch: +w < 768 });
await ctx.addInitScript(([t, l]) => { localStorage.setItem('portfolio-theme', t); localStorage.setItem('language', l); }, [theme, lang]);
const p = await ctx.newPage();
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const total = await p.evaluate(() => document.documentElement.scrollHeight);
const found = new Map();
for (let y = 0; y < total; y += Math.round(+h * 0.7)) {
  await p.evaluate((yy) => window.__lenis ? window.__lenis.scrollTo(yy, { immediate: true, force: true }) : scrollTo(0, yy), y);
  await p.waitForTimeout(1700);
  const res = await p.evaluate(() => {
    const out = [];
    const vw = document.documentElement.clientWidth;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const txt = n.textContent.trim();
      if (!txt) continue;
      const el = n.parentElement;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const rects = [...r.getClientRects()].filter(x => x.width > 0);
      if (!rects.length) continue;
      const top = Math.min(...rects.map(x => x.top)), bot = Math.max(...rects.map(x => x.bottom));
      const left = Math.min(...rects.map(x => x.left)), right = Math.max(...rects.map(x => x.right));
      if (bot < 0 || top > innerHeight) continue;
      const path = (e) => { const c = e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''; return e.tagName.toLowerCase() + c; };
      if (right > vw + 2 || left < -2) out.push({ kind: 'viewport', txt: txt.slice(0, 30), el: path(el), left: Math.round(left), right: Math.round(right), vw });
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        const clipY = s.overflowY !== 'visible' || s.overflow.includes('hidden') || s.overflow.includes('clip');
        const clipX = s.overflowX !== 'visible';
        if (!clipX && !clipY) continue;
        if (a.scrollHeight > a.clientHeight + 4 && s.overflowY === 'auto') continue; // scrollers
        const ar = a.getBoundingClientRect();
        const cutT = ar.top - top, cutB = bot - ar.bottom, cutL = ar.left - left, cutR = right - ar.right;
        if ((clipY && (cutT > 1 || cutB > 1)) || (clipX && (cutL > 1 || cutR > 1))) {
          out.push({ kind: 'clip', txt: txt.slice(0, 30), el: path(el), by: path(a), cutT: Math.round(cutT), cutB: Math.round(cutB), cutL: Math.round(cutL), cutR: Math.round(cutR) });
        }
        break;
      }
    }
    return out;
  });
  for (const r of res) found.set(r.el + '|' + r.txt + '|' + r.kind, r);
}
console.log(JSON.stringify([...found.values()], null, 1));
await b.close();
