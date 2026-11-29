// Lists infinite animations still running and whether WebGL mounted, with
// reduced motion on. Usage: node .agents/motion-probe.mjs [width]
import { chromium } from 'playwright';
const W = +(process.argv[2] ?? 1440);
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({ viewport: { width: W, height: 900 }, reducedMotion: 'reduce' });
const p = await ctx.newPage();
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
await p.click('.chat-launcher');
await p.waitForTimeout(800);
const r = await p.evaluate(() => {
  const running = document.getAnimations()
    .filter(a => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)
    .map(a => `${a.animationName ?? a.constructor.name} on ${a.effect.target?.className?.baseVal ?? a.effect.target?.className}`);
  return {
    canvas: !!document.querySelector('canvas'),
    lenis: !!window.__lenis,
    customCursor: document.documentElement.classList.contains('has-custom-cursor'),
    running: [...new Set(running)],
  };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
