import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { useTheme } from '../../ThemeContext';
import { GameHeader, HowTo, Countdown, ReplayButton, MilestoneToast, Tiers, Hint, ArcadeStyles } from './ArcadeChrome';
import { readCanvasTheme, drawCanvasCard } from './arcadeCanvas';

const W = 1100, H = 500;
const GRAVITY = 0.28;
const JUMP_V = -7.5;
const PIPE_W = 68;
const BIRD_R = 20;
const GROUND_H = 60;

const LEVELS = [
  { name: 'Simple',   minScore: 0,  pipeSpeed: 3.2, pipeGap: 220, spawnRate: 110, color: '#22c55e' },
  { name: 'Medium',   minScore: 8,  pipeSpeed: 4.2, pipeGap: 195, spawnRate: 100, color: '#f59e0b' },
  { name: 'Advanced', minScore: 18, pipeSpeed: 5.2, pipeGap: 170, spawnRate: 90,  color: '#ef4444' },
  { name: 'Insane',   minScore: 30, pipeSpeed: 6.5, pipeGap: 150, spawnRate: 80,  color: '#c026d3' },
  { name: 'Hell',     minScore: 45, pipeSpeed: 8.0, pipeGap: 130, spawnRate: 70,  color: '#ff0000' },
];

function getLevel(score) {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (score >= LEVELS[i].minScore) return LEVELS[i];
  }
  return LEVELS[0];
}

const BIRDS = [
  { id: 'classic', emoji: '🐦', label: 'Classic', color: '#fbbf24', wing: '#f59e0b' },
  { id: 'purple',  emoji: '🦜', label: 'Parrot',  color: '#a78bfa', wing: '#7c3aed' },
  { id: 'fire',    emoji: '🔥', label: 'Phoenix', color: '#ef4444', wing: '#f97316' },
];

const MILESTONES = [
  { score: 8,  emoji: '⚡', label: 'Speeding Up!',   color: '#f59e0b' },
  { score: 18, emoji: '🔥', label: 'Advanced Mode!', color: '#ef4444' },
  { score: 30, emoji: '😱', label: 'Insane Mode!',   color: '#c026d3' },
  { score: 45, emoji: '💀', label: 'HELL MODE!',     color: '#ff0000' },
];

function drawBird(ctx, x, y, angle, wingUp, birdIdx, dead) {
  const b = BIRDS[birdIdx];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // body
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, BIRD_R, BIRD_R - 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // wing
  ctx.fillStyle = b.wing;
  ctx.beginPath();
  if (wingUp) {
    ctx.ellipse(-2, -8, 10, 5, -0.4, 0, Math.PI * 2);
  } else {
    ctx.ellipse(-2, 6, 10, 5, 0.4, 0, Math.PI * 2);
  }
  ctx.fill();
  // beak
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(BIRD_R - 2, -3);
  ctx.lineTo(BIRD_R + 8, 0);
  ctx.lineTo(BIRD_R - 2, 3);
  ctx.closePath();
  ctx.fill();
  // eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(6, -5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dead ? '#ef4444' : '#1e1b4b';
  ctx.beginPath();
  ctx.arc(7, -5, 3, 0, Math.PI * 2);
  ctx.fill();
  if (dead) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(3, -9); ctx.lineTo(9, -3);
    ctx.moveTo(9, -9); ctx.lineTo(3, -3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPipe(ctx, x, topH, gap, pipeColor, capColor) {
  const r = 6;
  // top pipe
  ctx.fillStyle = pipeColor;
  ctx.fillRect(x + 4, 0, PIPE_W - 8, topH - 12);
  // top cap
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.roundRect(x, topH - 14, PIPE_W, 14, [0, 0, r, r]);
  ctx.fill();
  // bottom pipe
  const botY = topH + gap;
  ctx.fillStyle = pipeColor;
  ctx.fillRect(x + 4, botY + 12, PIPE_W - 8, H - GROUND_H - botY - 12);
  // bottom cap
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.roundRect(x, botY, PIPE_W, 14, [r, r, 0, 0]);
  ctx.fill();
}

// Flat theme background with a scrolling dot grid and a ruled ground band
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
export default forwardRef(function FlappyBird({ onRunningChange }, ref) {
  const { theme } = useTheme();
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const [birdIdx, setBirdIdx] = useState(0);
  const birdIdxRef = useRef(0);
  const pausedRef = useRef(false);
  const [countdown, setCountdown] = useState(null);
  const [countdownMode, setCountdownMode] = useState('start'); // 'start' | 'resume'
  const [toast, setToast] = useState(null);
  const [showInfo, setShowInfo] = useState(false);
  const showInfoRef = useRef(false);
  const reachedRef = useRef(new Set());
  const toastTimerRef = useRef(null);
  const countdownRef = useRef(null);
  const rafRef = useRef(null);

  const state = useRef({
    running: false, over: false, started: false,
    birdY: 0, birdVY: 0, birdAngle: 0, wingUp: true, wingTimer: 0,
    pipes: [], score: 0, frame: 0, nextPipe: 80, scrollX: 0,
  });

  const [display, setDisplay] = useState({ score: 0, over: false, started: false });

  const initState = () => ({
    running: false, over: false, started: false,
    birdY: H / 2 - 20, birdVY: 0, birdAngle: 0, wingUp: true, wingTimer: 0,
    pipes: [], score: 0, frame: 0, nextPipe: 80, scrollX: 0,
  });

  useImperativeHandle(ref, () => ({
    pause() { pausedRef.current = true; },
    resume() {
      setCountdownMode('resume');
      let count = 3;
      setCountdown(count);
      countdownRef.current = setInterval(() => {
        count--;
        if (count <= 0) {
          clearInterval(countdownRef.current);
          setCountdown(null);
          pausedRef.current = false;
        } else setCountdown(count);
      }, 1000);
    },
    isRunning() { return state.current.running; },
    forceStop() {
      clearInterval(countdownRef.current);
      setCountdown(null);
      pausedRef.current = false;
      state.current.running = false;
      onRunningChange?.(false);
    },
  }));

  const flap = () => {
    const s = state.current;
    if (s.running && !s.over) {
      s.birdVY = JUMP_V;
    }
  };

  const start = () => {
    clearInterval(countdownRef.current);
    clearTimeout(toastTimerRef.current);
    setToast(null);
    pausedRef.current = false;
    reachedRef.current = new Set();
    // reset state but keep running: false until countdown finishes
    Object.assign(state.current, initState(), { started: true, birdY: H / 2 - 20 });
    setDisplay({ score: 0, over: false, started: true });
    onRunningChange?.(false);

    setCountdownMode('start');
    let count = 3;
    setCountdown(count);
    countdownRef.current = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(countdownRef.current);
        setCountdown(null);
        state.current.running = true;
        onRunningChange?.(true);
      } else {
        setCountdown(count);
      }
    }, 1000);
  };

  const selectBird = (i) => {
    if (state.current.running) return;
    birdIdxRef.current = i;
    setBirdIdx(i);
  };
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas.getContext('2d');
    Object.assign(state.current, initState(), { birdY: H / 2 - 20 });

    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        const s = state.current;
        if (!s.started) { start(); return; }
        if (s.over) return; // button only
        flap();
      }
    };
    window.addEventListener('keydown', onKey);

    // Theme tokens; the effect re-runs when the theme changes
    const colors = readCanvasTheme(wrap);

    const loop = () => {
      const s = state.current;
      ctx.clearRect(0, 0, W, H);

      drawBackground(ctx, colors, s.scrollX);

      if (!s.started) {
        // idle bird bob
        const bobY = H / 2 - 20 + Math.sin(Date.now() / 400) * 8;
        drawBird(ctx, 100, bobY, 0, Math.sin(Date.now() / 200) > 0, birdIdxRef.current, false);
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Flappy bird', title: 'Tap to fly', sub: 'or press space' });
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      if (s.running && !pausedRef.current && !showInfoRef.current) {
        s.frame++;
        s.scrollX += getLevel(s.score).pipeSpeed;
        s.wingTimer++;
        if (s.wingTimer % 8 === 0) s.wingUp = !s.wingUp;

        // physics
        s.birdVY += GRAVITY;
        if (s.birdVY > 5) s.birdVY = 5; // terminal velocity cap
        s.birdY += s.birdVY;
        s.birdAngle = Math.min(Math.PI / 3, Math.max(-Math.PI / 4, s.birdVY * 0.06));

        // milestone check
        for (const m of MILESTONES) {
          if (s.score >= m.score && !reachedRef.current.has(m.score)) {
            reachedRef.current.add(m.score);
            clearTimeout(toastTimerRef.current);
            setToast(m);
            toastTimerRef.current = setTimeout(() => setToast(null), 3000);
          }
        }

        // spawn pipes
        s.nextPipe--;
        if (s.nextPipe <= 0) {
          const lv = getLevel(s.score);
          const minTop = 40;
          const maxTop = H - GROUND_H - lv.pipeGap - 40;
          const topH = minTop + Math.random() * (maxTop - minTop);
          s.pipes.push({ x: W + 10, topH, gap: lv.pipeGap, passed: false });
          s.nextPipe = lv.spawnRate;
        }

        // move pipes
        const spd = getLevel(s.score).pipeSpeed;
        for (const p of s.pipes) {
          p.x -= spd;
          if (!p.passed && p.x + PIPE_W < 100 - BIRD_R) {
            p.passed = true;
            s.score++;
            setDisplay(d => ({ ...d, score: s.score }));
          }
        }
        s.pipes = s.pipes.filter(p => p.x + PIPE_W > 0);

        // collision - ground/ceiling
        if (s.birdY + BIRD_R >= H - GROUND_H || s.birdY - BIRD_R <= 0) {
          s.running = false; s.over = true;
          onRunningChange?.(false);
          setDisplay(d => ({ ...d, over: true }));
        }

        // collision - pipes
        for (const p of s.pipes) {
          const bx = 100, by = s.birdY;
          const inX = bx + BIRD_R - 4 > p.x && bx - BIRD_R + 4 < p.x + PIPE_W;
          const inTopPipe = by - BIRD_R + 4 < p.topH;
          const inBotPipe = by + BIRD_R - 4 > p.topH + p.gap;
          if (inX && (inTopPipe || inBotPipe)) {
            s.running = false; s.over = true;
            onRunningChange?.(false);
            setDisplay(d => ({ ...d, over: true }));
          }
        }
      }
      // draw pipes
      for (const p of s.pipes) {
        drawPipe(ctx, p.x, p.topH, p.gap, colors.textH, colors.accent);
      }

      // draw bird
      drawBird(ctx, 100, s.birdY, s.birdAngle, s.wingUp, birdIdxRef.current, s.over);

      if (s.over) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Game over', title: `${s.score} ${s.score === 1 ? 'pipe' : 'pipes'}`, dim: true });
      }
      if (pausedRef.current && s.running) {
        drawCanvasCard(ctx, colors, W, H, { kicker: 'Paused', title: 'Take a breath', sub: 'Close the dialog to resume', dim: true });
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      clearInterval(countdownRef.current);
      clearTimeout(toastTimerRef.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [theme]);
  const lv = getLevel(display.score);
  const toggleInfo = (next) => { showInfoRef.current = next; setShowInfo(next); };
  const tiers = LEVELS.map(l => ({ label: l.name, color: l.color, at: `${l.minScore}+` }));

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
          style={{ aspectRatio: `${W} / ${H}` }}
        />
        <MilestoneToast toast={toast} sub={toast ? `Score ${toast.score}+` : ''} />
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
