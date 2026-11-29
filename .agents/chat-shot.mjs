// Chatbot checks: open, drag launcher to the left edge, reopen, reload keeps position.
// Usage: node .agents/chat-shot.mjs <theme> [w] [h] [lang]
import { chromium } from 'playwright';
const [theme = 'dark', w = '1440', h = '900', lang = 'en'] = process.argv.slice(2);
const W = +w, H = +h;
const out = (n) => new URL(`./shots/chat-${theme}-${W}-${lang}-${n}.png`, import.meta.url).pathname.slice(1);
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 700, isMobile: W < 700 });
await ctx.addInitScript(([t, l]) => {
  if (!sessionStorage.getItem('seeded')) {
    localStorage.clear();
    localStorage.setItem('portfolio-theme', t);
    localStorage.setItem('language', l);
    sessionStorage.setItem('seeded', '1');
  }
}, [theme, lang]);
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', e => errors.push(e.message));
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
const box = async () => p.$eval('.chat-launcher', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
const log = [];
let l = await box(); log.push(['start', l]);
await p.click('.chat-launcher');
await p.waitForTimeout(900);
await p.screenshot({ path: out(1) });
const panel = await p.$eval('.chat-panel', e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); });
log.push(['panel', panel]);
await p.click('.chat-head [aria-label]:last-child');
await p.waitForTimeout(600);
if (W >= 700) {
  // drag launcher to the left, upper-middle
  l = await box();
  await p.mouse.move(l.x + 30, l.y + 30);
  await p.mouse.down();
  await p.mouse.move(W * 0.3, H * 0.3, { steps: 15 });
  await p.mouse.up();
  await p.waitForTimeout(900);
  l = await box(); log.push(['afterDrag', l]);
  const stillClosed = !(await p.$('.chat-panel'));
  log.push(['dragDidNotOpen', stillClosed]);
  await p.click('.chat-launcher');
  await p.waitForTimeout(900);
  await p.screenshot({ path: out(2) });
  log.push(['panel2', await p.$eval('.chat-panel', e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })]);
  // drag the panel by its header
  const hd = await p.$eval('.chat-head', e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 10 }; });
  await p.mouse.move(hd.x, hd.y); await p.mouse.down();
  await p.mouse.move(hd.x + 300, hd.y + 40, { steps: 10 }); await p.mouse.up();
  await p.waitForTimeout(400);
  log.push(['panelDragged', await p.$eval('.chat-panel', e => { const r = e.getBoundingClientRect(); return [r.x, r.y].map(Math.round); })]);
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(1000);
  log.push(['afterReload', await box()]);
}
console.log(JSON.stringify(log), errors.length ? errors : 'no page errors');
await b.close();
