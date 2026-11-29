import { motion, AnimatePresence } from 'framer-motion';
import { Info, X, RotateCcw } from 'lucide-react';

/* Shared UI around the canvas games (Dino, Flappy), styled like the rest of
   the portfolio: ruled rows, display type, mono labels, accent pills. */

const EASE = [0.16, 1, 0.3, 1];
const pad = (n) => String(n).padStart(2, '0');

export function GameHeader({ index, title, accent, pickerLabel, items, active, onPick, locked, score, badge, onInfo }) {
  return (
    <header className="arc-head">
      <div className="arc-title-row">
        <div>
          <span className="arc-k">{pad(index)} — Arcade</span>
          <h3 className="arc-title">{title} <em>{accent}</em></h3>
        </div>
        <div className="arc-score" aria-live="polite">
          <span className="arc-k">Score</span>
          <strong>{score}</strong>
        </div>
      </div>
      <div className="arc-bar-row">
        <div className="arc-pick" role="radiogroup" aria-label={pickerLabel}>
          <span className="arc-k">{pickerLabel}</span>
          {items.map((it, i) => (
            <button
              key={it.id}
              type="button"
              role="radio"
              aria-checked={active === i}
              disabled={locked && active !== i}
              className={active === i ? 'is-on' : ''}
              onClick={() => onPick(i)}
              title={locked ? 'Can’t switch while playing' : it.label}
            >
              {active === i && <motion.span layoutId={`arc-pick-${title}`} className="arc-pick-bg" transition={{ duration: 0.4, ease: EASE }} />}
              <span aria-hidden="true">{it.emoji}</span>{it.label}
            </button>
          ))}
        </div>
        <div className="arc-meta">
          {badge && <span className="arc-badge"><i style={{ background: badge.color }} />{badge.label}</span>}
          <button type="button" className="arc-icon" onClick={onInfo} aria-label="How to play" title="How to play">
            <Info size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function HowTo({ open, onClose, rules, tiersLabel, tiers }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="arc-howto"
          role="dialog"
          aria-label="How to play"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div initial={{ y: 16 }} animate={{ y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="arc-howto-inner">
            <header>
              <h4 className="arc-title arc-title-sm">How to <em>play</em></h4>
              <button type="button" className="arc-icon" onClick={onClose} aria-label="Close"><X size={16} /></button>
            </header>
            <ol className="arc-rules">
              {rules.map(([k, v], i) => (
                <li key={k}><span className="arc-k">{pad(i + 1)}</span><strong>{k}</strong><span>{v}</span></li>
              ))}
            </ol>
            <span className="arc-k">{tiersLabel}</span>
            <ul className="arc-tiers-list">
              {tiers.map(t => (
                <li key={t.label}><i style={{ background: t.color }} /><span>{t.label}</span><span className="arc-k">{t.at}</span></li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Countdown({ value, mode }) {
  if (value === null) return null;
  return (
    <div className="arc-countdown" aria-live="assertive">
      <AnimatePresence mode="popLayout">
        <motion.span
          key={value}
          className="arc-count-n"
          initial={{ y: '60%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-60%', opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
      <span className="arc-k">{mode === 'resume' ? 'Resuming' : 'Get ready'}</span>
    </div>
  );
}

export function ReplayButton({ show, onClick }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="arc-replay"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: EASE, delay: 0.15 }}
        >
          <button type="button" onClick={onClick}>
            <RotateCcw size={16} /> Play again
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function MilestoneToast({ toast, sub }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.score}
          className="arc-toast"
          role="status"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <i style={{ background: toast.color }} />
          <div>
            <strong>{toast.label}</strong>
            <span>{sub}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Tiers({ items, current }) {
  return (
    <ol className="arc-tiers">
      {items.map(t => (
        <li key={t.label} className={current === t.label ? 'is-on' : ''}>
          <i style={{ background: t.color }} />
          <span>{t.label}</span>
          <span className="arc-k">{t.at}</span>
        </li>
      ))}
    </ol>
  );
}

export function Hint({ verb, lockNote }) {
  return (
    <p className="arc-hint">
      <kbd>Space</kbd> / <kbd>↑</kbd> or tap to {verb}<span aria-hidden="true"> · </span>{lockNote}
    </p>
  );
}

const arcadeStyles = `
  .game-root { display: flex; flex-direction: column; gap: clamp(0.9rem, 2vw, 1.25rem); }
  .arc-k { font-family: var(--mono); font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-dim); }
  .arc-title {
    font-family: var(--display); font-weight: 600; color: var(--text-h);
    font-size: clamp(1.9rem, 4.5vw, 3.2rem); line-height: 0.95; letter-spacing: -0.045em;
    font-variation-settings: 'wdth' 85; margin-top: 0.4rem;
  }
  .arc-title em { font-family: var(--serif); font-style: italic; font-weight: 400; color: var(--accent); letter-spacing: -0.02em; }
  .arc-title-sm { font-size: clamp(1.5rem, 3.5vw, 2.2rem); margin: 0; }

  .arc-head { display: flex; flex-direction: column; gap: 1rem; }
  .arc-title-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; }
  .arc-score { display: flex; flex-direction: column; align-items: flex-end; gap: 0.2rem; }
  .arc-score strong {
    font-family: var(--display); font-weight: 700; color: var(--text-h);
    font-size: clamp(2.2rem, 5vw, 3.6rem); line-height: 0.9; letter-spacing: -0.05em;
    font-variant-numeric: tabular-nums;
  }
  .arc-bar-row {
    display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;
    padding: 0.75rem 0; border-top: 1px solid var(--border-strong); border-bottom: 1px solid var(--border);
  }
  .arc-pick { display: flex; align-items: center; gap: 0.25rem; flex-wrap: wrap; }
  .arc-pick > .arc-k { margin-inline-end: 0.6rem; }
  .arc-pick button {
    position: relative; isolation: isolate;
    display: inline-flex; align-items: center; gap: 0.4rem;
    padding: 0.45rem 0.9rem; border-radius: 999px; border: 0; background: none; cursor: pointer;
    font-family: var(--display); font-size: 0.92rem; font-weight: 500; color: var(--text);
    transition: color 0.3s, opacity 0.3s;
  }
  .arc-pick button:hover:not(:disabled) { color: var(--text-h); }
  .arc-pick button.is-on { color: var(--on-accent); }
  .arc-pick button:disabled { opacity: 0.35; cursor: not-allowed; }
  .arc-pick-bg { position: absolute; inset: 0; border-radius: inherit; background: var(--accent); z-index: -1; }
  .arc-meta { display: flex; align-items: center; gap: 0.6rem; }
  .arc-badge {
    display: inline-flex; align-items: center; gap: 0.45rem;
    font-family: var(--mono); font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-h);
    padding: 0.35rem 0.75rem; border-radius: 999px; border: 1px solid var(--border-strong);
  }
  .arc-badge i, .arc-tiers i, .arc-tiers-list i, .arc-toast i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
  .arc-icon {
    flex: none; width: 40px; height: 40px; border-radius: 50%;
    display: grid; place-items: center; cursor: pointer;
    background: transparent; color: var(--text-h); border: 1px solid var(--border-strong);
    transition: background 0.25s, color 0.25s, border-color 0.25s;
  }
  .arc-icon:hover { background: var(--text-h); color: var(--bg); border-color: transparent; }

  /* Stage around the canvas */
  .arc-stage { position: relative; width: 100%; container-type: inline-size; }
  .game-canvas {
    display: block; width: 100%; height: auto; cursor: pointer;
    border: 1px solid var(--border-strong); border-radius: 18px;
    background: var(--bg);
  }
  .arc-countdown {
    position: absolute; inset: 0; border-radius: 18px; pointer-events: none;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.25rem;
    background: color-mix(in srgb, var(--bg) 55%, transparent);
  }
  .arc-count-n {
    font-family: var(--serif); font-style: italic; color: var(--accent);
    font-size: clamp(4rem, 16cqw, 9rem); line-height: 1;
  }
  .arc-replay { position: absolute; left: 0; right: 0; top: 62%; display: flex; justify-content: center; pointer-events: none; }
  .arc-replay button {
    pointer-events: all;
    display: inline-flex; align-items: center; gap: 0.6rem;
    padding: clamp(0.5rem, 1.4cqw, 0.9rem) clamp(1rem, 3cqw, 1.6rem); border-radius: 999px; border: 0; cursor: pointer;
    background: var(--accent); color: var(--on-accent);
    font-family: var(--display); font-weight: 600; font-size: clamp(0.8rem, 1.8cqw, 1rem);
    transition: transform 0.4s cubic-bezier(0.16,1,0.3,1);
  }
  .arc-replay button:hover { transform: translateY(-2px); }
  .arc-toast {
    position: absolute; top: 14px; right: 14px; pointer-events: none;
    display: flex; align-items: center; gap: 0.7rem;
    padding: 0.7rem 1rem; border-radius: 14px;
    background: var(--text-h); color: var(--bg);
  }
  .arc-toast i { width: 10px; height: 10px; }
  .arc-toast strong { display: block; font-family: var(--display); font-size: 1rem; letter-spacing: -0.02em; }
  .arc-toast span { font-family: var(--mono); font-size: 0.7rem; opacity: 0.7; }

  .arc-howto {
    position: absolute; inset: 0; border-radius: 18px; overflow-y: auto; overscroll-behavior: contain;
    background: color-mix(in srgb, var(--bg-secondary) 96%, transparent);
    border: 1px solid var(--border-strong);
  }
  .arc-howto-inner { padding: clamp(1rem, 3cqw, 2rem); display: flex; flex-direction: column; gap: 0.9rem; }
  .arc-howto header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  .arc-rules, .arc-tiers-list { list-style: none; border-top: 1px solid var(--border-strong); }
  .arc-rules li { display: grid; grid-template-columns: 2rem 7rem 1fr; gap: 0.5rem; padding: 0.6rem 0; border-bottom: 1px solid var(--border); color: var(--text); font-size: 0.88rem; line-height: 1.5; }
  .arc-rules strong { color: var(--text-h); font-weight: 600; }
  .arc-rules .arc-k { color: var(--accent); padding-top: 0.15rem; }
  .arc-tiers-list li { display: flex; align-items: center; gap: 0.6rem; padding: 0.45rem 0; border-bottom: 1px solid var(--border); color: var(--text-h); font-size: 0.9rem; }
  .arc-tiers-list li .arc-k { margin-inline-start: auto; }

  /* Difficulty legend as one ruled strip */
  .arc-tiers { list-style: none; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); border-top: 1px solid var(--border); }
  .arc-tiers li {
    display: flex; flex-direction: column; gap: 0.25rem; padding: 0.7rem 0.75rem 0;
    border-inline-start: 1px solid var(--border); color: var(--text); font-size: 0.85rem;
    transition: color 0.3s;
  }
  .arc-tiers li:first-child { border-inline-start: 0; padding-inline-start: 0; }
  .arc-tiers li i { margin-bottom: 0.2rem; }
  .arc-tiers li.is-on { color: var(--text-h); font-weight: 600; }
  .arc-hint { color: var(--text-dim); font-size: 0.82rem; text-align: center; }
  .arc-hint kbd {
    font-family: var(--mono); font-size: 0.72rem; color: var(--text-h);
    padding: 0.1rem 0.45rem; border: 1px solid var(--border-strong); border-radius: 6px;
  }

  @media (max-width: 640px) {
    .arc-pick > .arc-k { display: none; }
    .arc-pick button { padding: 0.4rem 0.7rem; font-size: 0.85rem; }
    .arc-tiers { grid-auto-flow: row; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .arc-tiers li:nth-child(3n + 1) { border-inline-start: 0; padding-inline-start: 0; }
    .arc-rules li { grid-template-columns: 2rem 1fr; }
    .arc-rules li > span:last-child { grid-column: 2; }
    .arc-toast { top: 8px; right: 8px; padding: 0.5rem 0.75rem; }
  }
`;

/** Renders the shared arcade CSS once per game screen. */
export function ArcadeStyles() {
  return <style>{arcadeStyles}</style>;
}
