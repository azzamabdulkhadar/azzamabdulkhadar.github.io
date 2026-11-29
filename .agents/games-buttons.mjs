// Swaps the old gradient+white buttons in the games for accent / on-accent,
// so labels stay readable on the lime (dark) and indigo (light) accents.
import fs from 'node:fs';
for (const f of ['DinoGame', 'FlappyBird', 'QuizGame', 'ErrorBoundary']) {
  const p = new URL(`../src/components/games/${f}.jsx`, import.meta.url);
  let s = fs.readFileSync(p, 'utf8');
  let n = 0;
  s = s.replace(/background: 'var\(--gradient\)'([^}]{0,120}?)color: '#fff'/g, (m, mid) => {
    n++;
    return `background: 'var(--accent)'${mid}color: 'var(--on-accent)'`;
  });
  fs.writeFileSync(p, s);
  console.log(f, n);
}
