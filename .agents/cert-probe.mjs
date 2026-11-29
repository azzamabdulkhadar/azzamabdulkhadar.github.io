// Clicks a filter and expands a row in Certificates, reports what is visible.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
p.on('pageerror', e => errors.push(e.message));
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.evaluate(() => document.getElementById('certificates').scrollIntoView());
await p.waitForTimeout(800);
await p.getByRole('tab', { name: /Courses/ }).click();
await p.waitForTimeout(900);
const rows = await p.$$eval('.cert-row .cert-name', els => els.map(e => e.textContent));
await p.click('.cert-row:nth-child(2) .cert-trigger');
await p.waitForTimeout(900);
const open = await p.$$eval('.cert-row.is-open .cert-name', els => els.map(e => e.textContent));
const h = await p.$eval('.cert-row.is-open .cert-panel-clip', e => e.getBoundingClientRect().height);
console.log(JSON.stringify({ rows, open, panelHeight: h, errors }));
await b.close();
