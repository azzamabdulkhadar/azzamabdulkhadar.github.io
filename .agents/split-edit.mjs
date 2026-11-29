// Wires SplitText's "done" state: the last unit's completion opens the masks.
import fs from 'node:fs';
const f = new URL('../src/components/fx/SplitText.jsx', import.meta.url);
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) { console.error('missing:', a.slice(0, 60)); process.exit(1); } s = s.replace(a, b); };

rep(`  const playProps = trigger === 'mount'`,
`  // The last animated unit tells us the whole reveal has finished
  let lastWord = -1;
  words.forEach((t, i) => { if (!t.space) lastWord = i; });
  const finish = (def) => { if (def === 'show') setDone({ text }); };

  const playProps = trigger === 'mount'`);

rep(`      className={className}
      style={style}
      aria-label={plain}
      variants=`,
`      className={[className, isDone ? 'split-done' : ''].filter(Boolean).join(' ') || undefined}
      style={style}
      aria-label={plain}
      variants=`);

rep(`<motion.span className={\`split-unit \${cls ?? ''}\`} variants={unit}>{t.w}</motion.span>`,
`<motion.span className={\`split-unit \${cls ?? ''}\`} variants={unit} onAnimationComplete={i === lastWord ? finish : undefined}>{t.w}</motion.span>`);

rep(`            {Array.from(t.w).map((c, j) => (
              <span key={j} className="split-mask">
                <motion.span className="split-unit" variants={unit}>{c}</motion.span>`,
`            {Array.from(t.w).map((c, j, arr) => (
              <span key={j} className="split-mask">
                <motion.span className="split-unit" variants={unit} onAnimationComplete={i === lastWord && j === arr.length - 1 ? finish : undefined}>{c}</motion.span>`);

fs.writeFileSync(f, s);
console.log('ok');
