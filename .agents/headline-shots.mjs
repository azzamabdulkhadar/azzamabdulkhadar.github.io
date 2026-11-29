// Screenshots each section headline after its reveal, per language, plus the
// hovered navbar "Let's talk" button. Usage: node .agents/headline-shots.mjs <lang> [w]
import { chromium } from 'playwright';
const [lang = 'ur', w = '1440'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({ viewport: { width: +w, height: 900 } });
await ctx.addInitScript((l) => { localStorage.setItem('language', l); localStorage.setItem('portfolio-theme', 'light'); }, lang);
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', e => errors.push(e.message));
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
const out = (n) => new URL(`./shots/hl2-${lang}-${w}-${n}.png`, import.meta.url).pathname.slice(1);

// nav button hover (top of page)
const cta = await p.$('.nav-cta');
if (cta && await cta.isVisible()) {
  await cta.hover();
  await p.waitForTimeout(700);
  const bb = await cta.boundingBox();
  await p.screenshot({ path: out('nav'), clip: { x: bb.x - 20, y: bb.y - 10, width: bb.width + 40, height: bb.height + 20 } });
}

const ids = ['about', 'skills', 'projects', 'experience', 'education', 'certificates', 'contact', 'feedback'];
const report = [];
for (const id of ids) {
  await p.evaluate((sid) => {
    const h = document.querySelector(`#${sid} h2`);
    const y = h.getBoundingClientRect().top + scrollY - 200;
    window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
  }, id);
  await p.waitForTimeout(2600);
  const info = await p.evaluate((sid) => {
    const h = document.querySelector(`#${sid} h2`);
    return { done: h.classList.contains('split-done'), r: h.getBoundingClientRect().toJSON() };
  }, id);
  report.push(`${id}:${info.done ? 'done' : 'NOT DONE'}`);
  const r = info.r;
  await p.screenshot({ path: out(id), clip: { x: Math.max(0, r.x - 30), y: Math.max(0, r.y - 50), width: Math.min(+w - Math.max(0, r.x - 30), r.width + 60), height: r.height + 100 } });
}
console.log(report.join(' '), errors.length ? errors : 'no page errors');
await b.close();

