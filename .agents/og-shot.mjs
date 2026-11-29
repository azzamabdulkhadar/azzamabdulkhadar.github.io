// Renders the hero at 1200x630 (dark) and saves it as public/og-image.png,
// the social preview image index.html already points to.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium' });
const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { localStorage.setItem('portfolio-theme', 'dark'); localStorage.setItem('language', 'en'); });
const p = await ctx.newPage();
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '.chat-launcher, .scroll-progress, .grain { display: none !important; }' });
await p.waitForTimeout(4500);
await p.screenshot({ path: new URL('../public/og-image.png', import.meta.url).pathname.slice(1), type: 'png' });
await b.close();
console.log('saved public/og-image.png');
