// Rewrites FlappyBird.jsx's background, canvas text and markup to the arcade style.
import fs from 'node:fs';
const f = new URL('../src/components/games/FlappyBird.jsx', import.meta.url);
let s = fs.readFileSync(f, 'utf8');
const must = (cond, what) => { if (!cond) { console.error('not found:', what); process.exit(1); } };

// imports
s = s.replace(
  "import { motion, AnimatePresence } from 'framer-motion';\nimport { Info, X } from 'lucide-react';\nimport { useTheme } from '../../ThemeContext';",
  "import { useTheme } from '../../ThemeContext';\nimport { GameHeader, HowTo, Countdown, ReplayButton, MilestoneToast, Tiers, Hint, ArcadeStyles } from './ArcadeChrome';\nimport { readCanvasTheme, drawCanvasCard } from './arcadeCanvas';",
);
must(s.includes("from './arcadeCanvas'"), 'imports');

// drop cssVar helper
s = s.replace(/function cssVar\(el, name\) \{\n  return getComputedStyle\(el\)\.getPropertyValue\(name\)\.trim\(\);\n\}\n/, '');

// background
const bgStart = s.indexOf('function drawBackground(ctx, theme, scrollX) {');
const bgEnd = s.indexOf('export default forwardRef');
must(bgStart > 0 && bgEnd > bgStart, 'drawBackground');
s = s.slice(0, bgStart) + `// Flat theme background with a scrolling dot grid and a ruled ground band
function drawBackground(ctx, c, scrollX) {
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c.borderSoft;
  const step = 44;
  const ox = -((scrollX * 0.25) % step);
  for (let x = ox; x < W; x += step) {
    for (let y = 22; y < H - GROUND_H; y += step) ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = c.bg2;
  ctx.fillRect(0, H - GROUND_H, W, GROUND_H);
  ctx.fillStyle = c.border;
  ctx.fillRect(0, H - GROUND_H, W, 2);
  ctx.fillStyle = c.borderSoft;
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 48 - scrollX) % (W + 48) + W + 48) % (W + 48) - 24;
    ctx.fillRect(gx, H - GROUND_H + 22, 20, 2);
  }
}
` + s.slice(bgEnd);

// colors
s = s.replace(/    const getColors = \(\) => \(\{[\s\S]*?\n    \}\);\n/, "    // Theme tokens; the effect re-runs when the theme changes\n    const colors = readCanvasTheme(wrap);\n");
s = s.replace('      const colors = getColors();\n', '');
s = s.replace('drawBackground(ctx, theme, s.scrollX);', 'drawBackground(ctx, colors, s.scrollX);');
must(!s.includes('getColors'), 'getColors');

// start screen text
s = s.replace(/        \/\/ title\n        ctx\.fillStyle = theme[\s\S]*?ctx\.fillText\('Tap or press SPACE to begin', W \/ 2, H \/ 2 \+ 10\);\n/,
  "        drawCanvasCard(ctx, colors, W, H, { kicker: 'Flappy bird', title: 'Tap to fly', sub: 'or press space' });\n");
must(!s.includes('Tap or press SPACE to begin'), 'start text');

// pipes: headline colour body, accent cap
s = s.replace('drawPipe(ctx, p.x, p.topH, p.gap, colors.pipe, colors.pipeCap);', 'drawPipe(ctx, p.x, p.topH, p.gap, colors.textH, colors.accent);');

// remove canvas level badge + overlays, replace with cards
s = s.replace(/      \/\/ level badge only[\s\S]*?      \/\/ paused overlay\n      if \(pausedRef\.current && s\.running\) \{[\s\S]*?\n      \}\n/,
  `      if (s.over) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Game over', title: \`\${s.score} \${s.score === 1 ? 'pipe' : 'pipes'}\`, dim: true });
      }
      if (pausedRef.current && s.running) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Paused', title: 'Take a breath', sub: 'Close the dialog to resume', dim: true });
      }
`);
must(!s.includes("'⏸ PAUSED'"), 'overlays');

// markup
const tail = s.indexOf('  const lv = getLevel(display.score);');
must(tail > 0, 'tail');
s = s.slice(0, tail) + `  const lv = getLevel(display.score);
  const toggleInfo = (next) => { showInfoRef.current = next; setShowInfo(next); };
  const tiers = LEVELS.map(l => ({ label: l.name, color: l.color, at: \`\${l.minScore}+\` }));

  return (
    <div ref={wrapRef} className="game-root">
      <GameHeader
        index={3}
        title="Flappy"
        accent="bird"
        pickerLabel="Bird"
        items={BIRDS}
        active={birdIdx}
        onPick={selectBird}
        locked={display.started && !display.over}
        score={display.score}
        badge={display.started ? { label: lv.name, color: lv.color } : null}
        onInfo={() => toggleInfo(!showInfo)}
      />

      <div className="arc-stage">
        <canvas
          ref={canvasRef}
          width={W} height={H}
          className="game-canvas"
          aria-label="Flappy bird game. Press space or tap to flap."
          onClick={() => {
            const s = state.current;
            if (!s.started) { start(); return; }
            if (s.over) return; // button only
            flap();
          }}
          style={{ aspectRatio: \`\${W} / \${H}\` }}
        />
        <MilestoneToast toast={toast} sub={toast ? \`Score \${toast.score}+\` : ''} />
        <Countdown value={countdown} mode={countdownMode} />
        <ReplayButton show={display.over && !showInfo} onClick={start} />
        <HowTo
          open={showInfo}
          onClose={() => toggleInfo(false)}
          rules={[
            ['Controls', 'Press Space or ↑ to flap. On a phone, tap the game.'],
            ['Pipes', 'Fly through the gaps. Touching a pipe, the ground or the top ends the run.'],
            ['Difficulty', 'Pipes speed up and the gaps narrow as your score rises.'],
            ['Birds', 'Pick Classic, Parrot or Phoenix before you start.'],
          ]}
          tiersLabel="Levels"
          tiers={tiers}
        />
      </div>

      <Tiers items={tiers} current={display.started ? lv.name : null} />
      <Hint verb="flap" lockNote="bird locks while flying" />
      <ArcadeStyles />
    </div>
  );
})
`;
fs.writeFileSync(f, s);
console.log('flappy updated');
