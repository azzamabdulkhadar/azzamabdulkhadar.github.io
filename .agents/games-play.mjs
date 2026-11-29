// Plays each game briefly: full quiz round, Dino run, Flappy flight. Reports errors.
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chromium' });
const p = await (await b.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
const errors = [];
p.on('pageerror', e => errors.push(e.message));
const shot = (n) => p.screenshot({ path: new URL(`./shots/play-${n}.png`, import.meta.url).pathname.slice(1) });
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
await p.click('button[aria-label="Games"]');
await p.waitForTimeout(1000);

// Quiz: answer all 10 questions
await p.click('.qz-primary');
await p.waitForTimeout(800);
for (let i = 0; i < 10; i++) {
  await p.click('.qz-opt >> nth=0');
  await p.waitForTimeout(300);
  if (i === 0) await shot('quiz-answered');
  await p.click('.qz-foot .qz-primary');
  await p.waitForTimeout(600);
}
await p.waitForTimeout(1500);
await shot('quiz-result');
const resultText = await p.$eval('.qz-result', e => e.innerText.replace(/\s+/g, ' '));

// Dino: start, jump a few times, wait to crash
await p.click('.games-tab >> nth=1');
await p.waitForTimeout(800);
await p.keyboard.press('Space');
await p.waitForTimeout(3600); // countdown
await shot('dino-running');
await p.waitForTimeout(6000);
await shot('dino-later');
const dinoScore = await p.$eval('.arc-score strong', e => e.textContent);

// Flappy: start, flap
await p.click('.games-tab >> nth=2');
await p.waitForTimeout(800);
// leaving a running Dino game asks for confirmation
if (await p.$('.games-confirm-exit')) { await p.click('.games-confirm-exit'); await p.waitForTimeout(600); await p.click('.games-tab >> nth=2'); await p.waitForTimeout(800); }
await p.keyboard.press('Space');
await p.waitForTimeout(3500);
for (let i = 0; i < 6; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(350); }
await shot('flappy-running');
await p.waitForTimeout(4000);
await shot('flappy-later');
console.log(JSON.stringify({ resultText, dinoScore, errors }));
await b.close();
