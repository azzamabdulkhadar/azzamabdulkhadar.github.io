// Opens the games modal and screenshots each tab. Usage: node .agents/games-shot.mjs <theme> [w] [h]
import { chromium } from 'playwright';
const [theme = 'dark', w = '1440', h = '900'] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
await ctx.addInitScript((t) => localStorage.setItem('portfolio-theme', t), theme);
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', e => errors.push(e.message));
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.click('button[aria-label="Games"]');
await p.waitForTimeout(1200);
const tabs = await p.$$('.games-tab'); console.log('tabs', tabs.length, await p.evaluate(() => document.querySelector('.games-fullscreen')?.innerText.slice(0, 200)));
for (let i = 0; i < tabs.length; i++) {
  await tabs[i].click();
  await p.waitForTimeout(1200);
  await p.screenshot({ path: new URL(`./shots/arc2-${theme}-${w}-${i}.png`, import.meta.url).pathname.slice(1) });
}
console.log(errors.length ? errors : 'no page errors');
await b.close();


