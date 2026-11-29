// Makes small copies of public/azzamIcon.png (384 KB) for the navbar logo
// and favicon, using the browser's canvas so no extra npm package is needed.
import fs from 'node:fs';
import { chromium } from 'playwright';
const src = fs.readFileSync(new URL('../public/azzamIcon.png', import.meta.url)).toString('base64');
const b = await chromium.launch({ channel: 'chromium' });
const p = await b.newPage();
for (const size of [96, 48]) {
  const data = await p.evaluate(async ([s, size]) => {
    const img = new Image();
    img.src = `data:image/png;base64,${s}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, size, size);
    return c.toDataURL('image/png').split(',')[1];
  }, [src, size]);
  const out = new URL(`../public/azzamIcon-${size}.png`, import.meta.url);
  fs.writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`azzamIcon-${size}.png`, Math.round(fs.statSync(out).size / 1024), 'KB');
}
await b.close();
