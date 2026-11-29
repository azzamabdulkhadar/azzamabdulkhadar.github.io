import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { useTheme } from '../../ThemeContext';
import { GameHeader, HowTo, Countdown, ReplayButton, MilestoneToast, Tiers, Hint, ArcadeStyles } from './ArcadeChrome';
import { readCanvasTheme, drawCanvasCard } from './arcadeCanvas';

const W = 1200, H = 400;
const GROUND = 340;
const DINO_X = 100;
const GRAVITY = 0.7;
const JUMP_V = -15;

const MILESTONES = [
  { score: 300,  emoji: '⚡', label: 'Speed Demon!',    sub: 'You hit 300 — birds incoming!',        color: '#38bdf8' },
  { score: 600,  emoji: '🐦', label: 'Bird Dodger!',    sub: 'Reached 600 — things get HARD!',       color: '#f59e0b' },
  { score: 800,  emoji: '🔥', label: 'On Fire!',        sub: '800 points — INSANE mode unlocked!',   color: '#ef4444' },
  { score: 1000, emoji: '😱', label: 'Nightmare!',      sub: '1000 pts — you\'re a legend!',         color: '#c026d3' },
  { score: 1200, emoji: '💀', label: 'Welcome to Hell!', sub: '1200 pts — pure chaos ahead!',        color: '#ff0000' },
];

// ── Characters ──────────────────────────────────────────────────────────────
const CHARACTERS = [
  {
    id: 'dino', label: 'Dino', emoji: '🦕',
    color: null, w: 44, h: 52, // null = the theme accent (lime / indigo)
    draw(ctx, x, y, dead, legFrame, color, eyeLight) {
      ctx.fillStyle = color;
      ctx.fillRect(x + 4, y, 36, 38);          // body
      ctx.fillRect(x + 14, y - 18, 26, 20);    // head
      ctx.fillRect(x, y + 10, 10, 8);           // tail
      // legs
      const l1 = legFrame < 10 ? 0 : 8, l2 = legFrame < 10 ? 8 : 0;
      ctx.fillRect(x + 10, y + 38, 10, 14 + l1);
      ctx.fillRect(x + 24, y + 38, 10, 14 + l2);
      // eye
      ctx.fillStyle = eyeLight ? '#333' : '#fff';
      ctx.fillRect(x + 30, y - 14, 6, 6);
      ctx.fillStyle = eyeLight ? '#fff' : '#000';
      ctx.fillRect(x + 32, y - 13, 3, 3);
      if (dead) { ctx.fillStyle = '#ef4444'; ctx.fillRect(x + 24, y - 6, 10, 3); }
    },
  },
  {
    id: 'dragon', label: 'Dragon', emoji: '🐉',
    color: '#ef4444', w: 50, h: 50,
    draw(ctx, x, y, dead, legFrame, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x + 6, y + 4, 38, 34);      // body
      ctx.fillRect(x + 20, y - 16, 24, 22);    // head
      // spikes on back
      ctx.fillStyle = '#fbbf24';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 8 + i * 9, y, 5, 8 - i);
      ctx.fillStyle = color;
      // wings
      ctx.fillRect(x - 4, y + 6, 12, 18);
      ctx.fillRect(x + 42, y + 6, 10, 14);
      // tail
      ctx.fillRect(x, y + 24, 8, 8);
      ctx.fillRect(x - 6, y + 30, 8, 6);
      // legs
      const l1 = legFrame < 10 ? 0 : 6, l2 = legFrame < 10 ? 6 : 0;
      ctx.fillRect(x + 12, y + 38, 10, 12 + l1);
      ctx.fillRect(x + 28, y + 38, 10, 12 + l2);
      // eye
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 34, y - 12, 6, 6);
      ctx.fillStyle = '#000';
      ctx.fillRect(x + 36, y - 11, 3, 3);
      if (dead) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 28, y - 4, 10, 3); }
    },
  },
  {
    id: 'bunny', label: 'Bunny', emoji: '🐰',
    color: '#ec4899', w: 40, h: 54,
    draw(ctx, x, y, dead, legFrame, color, eyeLight) {
      ctx.fillStyle = color;
      // ears
      ctx.fillRect(x + 8, y - 22, 8, 22);
      ctx.fillRect(x + 22, y - 22, 8, 22);
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(x + 10, y - 20, 4, 16);
      ctx.fillRect(x + 24, y - 20, 4, 16);
      // body
      ctx.fillStyle = color;
      ctx.fillRect(x + 2, y, 36, 36);
      // head
      ctx.fillRect(x + 4, y - 4, 32, 20);
      // tail
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 32, y + 20, 10, 10);
      // legs
      ctx.fillStyle = color;
      const l1 = legFrame < 10 ? 0 : 8, l2 = legFrame < 10 ? 8 : 0;
      ctx.fillRect(x + 6, y + 36, 12, 14 + l1);
      ctx.fillRect(x + 22, y + 36, 12, 14 + l2);
      // eye
      ctx.fillStyle = eyeLight ? '#333' : '#fff';
      ctx.fillRect(x + 10, y - 2, 5, 5);
      ctx.fillRect(x + 24, y - 2, 5, 5);
      ctx.fillStyle = '#000';
      ctx.fillRect(x + 11, y - 1, 3, 3);
      ctx.fillRect(x + 25, y - 1, 3, 3);
      // nose
      ctx.fillStyle = '#fda4af';
      ctx.fillRect(x + 17, y + 6, 6, 4);
      if (dead) { ctx.fillStyle = '#ef4444'; ctx.fillRect(x + 12, y + 12, 16, 3); }
    },
  },
];

// ── Obstacles ────────────────────────────────────────────────────────────────
function randomCactus(x, score) {
  const types = [{ w: 20, h: 40 }, { w: 30, h: 55 }, { w: 50, h: 40 }];
  // double cactus after score 1000
  if (score >= 1000 && Math.random() < 0.35) {
    const t = types[Math.floor(Math.random() * types.length)];
    const t2 = types[Math.floor(Math.random() * types.length)];
    return [
      { x, y: GROUND - t.h, w: t.w, h: t.h, type: 'cactus' },
      { x: x + t.w + 18, y: GROUND - t2.h, w: t2.w, h: t2.h, type: 'cactus' },
    ];
  }
  const t = types[Math.floor(Math.random() * types.length)];
  return [{ x, y: GROUND - t.h, w: t.w, h: t.h, type: 'cactus' }];
}

function randomBird(x) {
  const yOpts = [GROUND - 100, GROUND - 130, GROUND - 80];
  const y = yOpts[Math.floor(Math.random() * yOpts.length)];
  return { x, y, w: 46, h: 22, type: 'bird', wingUp: true, wingTimer: 0 };
}

// ── Difficulty tiers ─────────────────────────────────────────────────────────
// Highest threshold first. (800 used to be checked before 1000, so Insane
// was unreachable and Nightmare started at 800.)
const TIERS = [
  { at: 1200, label: 'Hell',      color: '#ff2d2d', baseSpeed: 16, minGap: 28, maxGap: 38, birds: true,  birdChance: 0.55, doubleBird: true  },
  { at: 1000, label: 'Nightmare', color: '#c026d3', baseSpeed: 13, minGap: 33, maxGap: 45, birds: true,  birdChance: 0.45, doubleBird: false },
  { at: 800,  label: 'Insane',    color: '#ef4444', baseSpeed: 11, minGap: 38, maxGap: 52, birds: true,  birdChance: 0.38, doubleBird: false },
  { at: 600,  label: 'Hard',      color: '#f59e0b', baseSpeed: 8,  minGap: 50, maxGap: 65, birds: true,  birdChance: 0.28, doubleBird: false },
  { at: 300,  label: 'Fast',      color: '#38bdf8', baseSpeed: 7,  minGap: 55, maxGap: 75, birds: false, birdChance: 0,    doubleBird: false },
  { at: 0,    label: 'Normal',    color: '#22c55e', baseSpeed: 5,  minGap: 60, maxGap: 90, birds: false, birdChance: 0,    doubleBird: false },
];
function getDifficulty(score) {
  return TIERS.find(t => score >= t.at) ?? TIERS[TIERS.length - 1];
}

export default forwardRef(function DinoGame({ onRunningChange }, ref) {
  const { theme } = useTheme();
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [charIdx, setCharIdx] = useState(0);
  const charIdxRef = useRef(0);
  const pausedRef = useRef(false);
  const startingRef = useRef(false); // true while a start/resume countdown is running
  const [countdown, setCountdown] = useState(null);
  const [countdownMode, setCountdownMode] = useState('start'); // 'start' | 'resume'
  const [toast, setToast] = useState(null);       // current milestone toast
  const [showInfo, setShowInfo] = useState(false); // rules panel
  const showInfoRef = useRef(false);               // ref mirror for game loop
  const reachedRef = useRef(new Set());            // milestones already shown
  const toastTimerRef = useRef(null);

  const charH = CHARACTERS[charIdx].h;
  const state = useRef({
    running: false, over: false, started: false,
    dinoY: GROUND - charH, dinoVY: 0, onGround: true,
    obstacles: [], score: 0, speed: 5, frame: 0,
    nextObstacle: 90, legFrame: 0,
  });
  const [display, setDisplay] = useState({ score: 0, over: false, started: false, diff: 'NORMAL' });
  const rafRef = useRef(null);
  const countdownRef = useRef(null);

  // expose pause/resume to parent via ref
  useImperativeHandle(ref, () => ({
    pause() {
      pausedRef.current = true;
    },
    resume() {
      // 3-second countdown then unpause
      setCountdownMode('resume');
      startingRef.current = true;
      let count = 3;
      setCountdown(count);
      countdownRef.current = setInterval(() => {
        count--;
        if (count <= 0) {
          clearInterval(countdownRef.current);
          setCountdown(null);
          startingRef.current = false;
          pausedRef.current = false;
        } else {
          setCountdown(count);
        }
      }, 1000);
    },
    isRunning() {
      return state.current.running;
    },
    forceStop() {
      clearInterval(countdownRef.current);
      setCountdown(null);
      startingRef.current = false;
      pausedRef.current = false;
      state.current.running = false;
      onRunningChange?.(false);
    },
  }));

  const jump = () => {
    const s = state.current;
    if (s.onGround && s.running) { s.dinoVY = JUMP_V; s.onGround = false; }
  };

  const start = () => {
    if (startingRef.current) return; // ignore taps/keys while a countdown is running
    clearInterval(countdownRef.current);
    clearTimeout(toastTimerRef.current);
    setToast(null);
    pausedRef.current = false;
    reachedRef.current = new Set();
    const ch = CHARACTERS[charIdxRef.current];
    // reset state but keep running: false until countdown finishes
    Object.assign(state.current, {
      running: false, over: false, started: true,
      dinoY: GROUND - ch.h, dinoVY: 0, onGround: true,
      obstacles: [], score: 0, speed: 5, frame: 0, nextObstacle: 90, legFrame: 0,
    });
    setDisplay({ score: 0, over: false, started: true, diff: 'NORMAL' });
    onRunningChange?.(false);

    setCountdownMode('start');
    startingRef.current = true;
    let count = 3;
    setCountdown(count);
    countdownRef.current = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(countdownRef.current);
        setCountdown(null);
        startingRef.current = false;
        state.current.running = true;
        onRunningChange?.(true);
      } else {
        setCountdown(count);
      }
    }, 1000);
  };

  const selectChar = (i) => {
    if (state.current.running) return;
    charIdxRef.current = i;
    setCharIdx(i);
    state.current.dinoY = GROUND - CHARACTERS[i].h;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas.getContext('2d');

    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        const s = state.current;
        if (!s.running && !s.over) start();
        else if (s.over) return; // button only
        else jump();
      }
    };
    window.addEventListener('keydown', onKey);

    // Theme tokens are read once per effect run (the effect re-runs on theme change)
    const colors = readCanvasTheme(wrap);

    const drawBird = (b, colors) => {
      // Birds use the theme's second accent (violet in dark, orange in light)
      ctx.fillStyle = colors.accent2;
      // body
      ctx.fillRect(b.x + 8, b.y + 6, 30, 12);
      // beak
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(b.x + 38, b.y + 10, 8, 5);
      // eye
      ctx.fillStyle = '#fff';
      ctx.fillRect(b.x + 32, b.y + 7, 5, 5);
      ctx.fillStyle = '#000';
      ctx.fillRect(b.x + 33, b.y + 8, 3, 3);
      // wings
      ctx.fillStyle = colors.textH;
      if (b.wingUp) {
        ctx.fillRect(b.x + 10, b.y - 8, 20, 10);
        ctx.fillRect(b.x + 20, b.y + 16, 16, 8);
      } else {
        ctx.fillRect(b.x + 10, b.y + 16, 20, 10);
        ctx.fillRect(b.x + 20, b.y - 4, 16, 8);
      }
    };

    // Cacti are drawn in the headline colour so the accent stays on the player
    const drawCactus = (c) => {
      ctx.fillStyle = colors.textH;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillRect(c.x - 8, c.y + 10, 8, c.h * 0.4);
      ctx.fillRect(c.x + c.w, c.y + 15, 8, c.h * 0.35);
    };

    const loop = () => {
      const s = state.current;
      const ch = CHARACTERS[charIdxRef.current];
      const chColor = ch.color ?? colors.accent;
      const eyeLight = theme === 'light';
      ctx.clearRect(0, 0, W, H);

      // background
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, W, H);

      // ground: solid line plus dashes that scroll with the run
      ctx.fillStyle = colors.border;
      ctx.fillRect(0, GROUND, W, 2);
      ctx.fillStyle = colors.borderSoft;
      const off = (s.frame * s.speed) % 48;
      for (let gx = -off; gx < W; gx += 48) ctx.fillRect(gx, GROUND + 14, 18, 2);

      if (!s.running && !s.over && !s.started) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Dino runner', title: 'Press space to start', sub: 'or tap the screen' });
        ch.draw(ctx, DINO_X, GROUND - ch.h, false, 0, chColor, eyeLight);
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      if (s.running && !pausedRef.current && !showInfoRef.current) {
        s.frame++;
        s.legFrame = (s.legFrame + 1) % 20;
        s.score += 0.1;

        const diff = getDifficulty(Math.floor(s.score));
        s.speed = diff.baseSpeed + Math.floor(s.score / 100) * 0.3;

        // milestone check
        const sc = Math.floor(s.score);
        for (const m of MILESTONES) {
          if (sc >= m.score && !reachedRef.current.has(m.score)) {
            reachedRef.current.add(m.score);
            clearTimeout(toastTimerRef.current);
            setToast(m);
            toastTimerRef.current = setTimeout(() => setToast(null), 3500);
          }
        }

        // physics
        s.dinoVY += GRAVITY;
        s.dinoY += s.dinoVY;
        if (s.dinoY >= GROUND - ch.h) { s.dinoY = GROUND - ch.h; s.dinoVY = 0; s.onGround = true; }

        // spawn obstacles
        s.nextObstacle--;
        if (s.nextObstacle <= 0) {
          const score = Math.floor(s.score);
          const d = getDifficulty(score);
          if (d.birds && Math.random() < d.birdChance) {
            s.obstacles.push(randomBird(W + 20));
            // HELL: sometimes spawn two birds at different heights
            if (d.doubleBird && Math.random() < 0.4) {
              s.obstacles.push(randomBird(W + 80));
            }
          } else {
            randomCactus(W + 20, score).forEach(c => s.obstacles.push(c));
          }
          s.nextObstacle = d.minGap + Math.floor(Math.random() * (d.maxGap - d.minGap));
        }

        // move & animate birds
        for (const ob of s.obstacles) {
          ob.x -= s.speed;
          if (ob.type === 'bird') {
            ob.wingTimer++;
            if (ob.wingTimer % 14 === 0) ob.wingUp = !ob.wingUp;
          }
        }

        // collision
        const db = { x: DINO_X + 8, y: s.dinoY + 4, w: ch.w - 14, h: ch.h - 8 };
        for (const ob of s.obstacles) {
          const hit = db.x < ob.x + ob.w && db.x + db.w > ob.x &&
                      db.y < ob.y + ob.h && db.y + db.h > ob.y;
          if (hit) {
            s.running = false; s.over = true;
            onRunningChange?.(false);
            setDisplay({ score: Math.floor(s.score), over: true, started: true, diff: getDifficulty(Math.floor(s.score)).label });
          }
        }
        s.obstacles = s.obstacles.filter(o => o.x + o.w > 0);

        const diff2 = getDifficulty(Math.floor(s.score));
        setDisplay(d => ({ ...d, score: Math.floor(s.score), diff: diff2.label }));
      }

      // draw obstacles
      for (const ob of s.obstacles) {
        if (ob.type === 'bird') drawBird(ob, colors);
        else drawCactus(ob);
      }

      // draw character
      ch.draw(ctx, DINO_X, s.dinoY, s.over, s.legFrame, chColor, eyeLight);

      if (s.over) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Game over', title: `${Math.floor(s.score)} points`, dim: true });
      }

      // paused overlay
      if (pausedRef.current && s.running) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Paused', title: 'Take a breath', sub: 'Close the dialog to resume', dim: true });
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(rafRef.current); clearInterval(countdownRef.current); clearTimeout(toastTimerRef.current); window.removeEventListener('keydown', onKey); };
  }, [theme]);

  const diff = getDifficulty(display.score);
  const toggleInfo = (next) => { showInfoRef.current = next; setShowInfo(next); };

  return (
    <div ref={wrapRef} className="game-root">
      <GameHeader
        index={2}
        title="Dino"
        accent="runner"
        pickerLabel="Character"
        items={CHARACTERS}
        active={charIdx}
        onPick={selectChar}
        locked={display.started && !display.over}
        score={display.score}
        badge={display.started ? { label: diff.label, color: diff.color } : null}
        onInfo={() => toggleInfo(!showInfo)}
      />

      <div className="arc-stage">
        <canvas
          className="game-canvas"
          ref={canvasRef}
          width={W} height={H}
          aria-label="Dino runner game. Press space or tap to jump."
          onClick={() => {
            const s = state.current;
            if (!s.running && !s.over) start();
            else if (s.over) return; // button only
            else jump();
          }}
          style={{ aspectRatio: `${W} / ${H}` }}
        />
        <MilestoneToast toast={toast} sub={toast?.sub} />
        <Countdown value={countdown} mode={countdownMode} />
        <ReplayButton show={display.over && !showInfo} onClick={start} />
        <HowTo
          open={showInfo}
          onClose={() => toggleInfo(false)}
          rules={[
            ['Controls', 'Press Space or ↑ to jump. On a phone, tap the game.'],
            ['Obstacles', 'Jump the cacti. From 600 points birds fly in at different heights.'],
            ['Speed', 'The run gets faster every 100 points.'],
            ['Characters', 'Pick Dino, Dragon or Bunny before you start.'],
            ['Pause', 'Switching tabs or closing asks first and pauses the run.'],
          ]}
          tiersLabel="Speed tiers"
          tiers={[...TIERS].reverse().map(t => ({ label: t.label, color: t.color, at: `${t.at}+` }))}
        />
      </div>

      <Tiers items={[...TIERS].reverse().map(t => ({ label: t.label, color: t.color, at: `${t.at}+` }))} current={display.started ? diff.label : null} />
      <Hint verb="jump" lockNote="character locks while running" />
      <ArcadeStyles />
    </div>
  );
}
)
