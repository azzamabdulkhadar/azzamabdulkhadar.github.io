import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { questions, POINTS, getLevel, LEVELS } from './quizData';
import { generateQuizQuestions } from '../../services/quizGenerator';
import { Check, X, RotateCcw, Info, ArrowRight, Sparkles } from 'lucide-react';

const TOTAL_Q = 10;
const EASE = [0.16, 1, 0.3, 1];
const TOPICS = ['All', 'MERN', 'Android'];
const pad = (n) => String(n).padStart(2, '0');

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

export default function QuizGame({ onPlayingChange }) {
  const [topic, setTopic] = useState('All');
  const [phase, setPhase] = useState('intro');
  const [pool, setPool] = useState([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [points, setPoints] = useState(() => Number(localStorage.getItem('quizPoints') || 0));
  const [sessionPoints, setSessionPoints] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [showInfo, setShowInfo] = useState(false);
  const [useAI, setUseAI] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [levelUp, setLevelUp] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false);

  const level = getLevel(points);
  const nextLevel = LEVELS.find(l => l.min > points);

  // Tell the modal when a quiz is in progress (it asks before quitting)
  useEffect(() => {
    onPlayingChange?.(phase === 'quiz');
  }, [phase, onPlayingChange]);

  const startQuiz = async () => {
    setLoading(true);
    setError(null);
    try {
      let quizPool;
      if (useAI) {
        const topicsForAPI = topic === 'All' ? ['MERN', 'Android'] : [topic];
        let all = [];
        for (const tp of topicsForAPI) {
          const generated = await generateQuizQuestions(tp, 'mixed', Math.ceil(TOTAL_Q / topicsForAPI.length));
          all = [...all, ...generated];
        }
        quizPool = shuffle(all).slice(0, TOTAL_Q);
      } else {
        const filtered = topic === 'All' ? questions : questions.filter(q => q.topic === topic);
        const easy = shuffle(filtered.filter(q => q.level === 'Easy')).slice(0, 3);
        const medium = shuffle(filtered.filter(q => q.level === 'Medium')).slice(0, 4);
        const hard = shuffle(filtered.filter(q => q.level === 'Hard')).slice(0, 3);
        quizPool = shuffle([...easy, ...medium, ...hard]);
      }
      setPool(quizPool);
      setIdx(0);
      setSelected(null);
      setSessionPoints(0);
      setAnswers([]);
      setPhase('quiz');
    } catch (err) {
      setError(err.message || 'Failed to generate questions');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (i) => {
    if (selected !== null) return;
    setSelected(i);
    const q = pool[idx];
    const correct = i === q.ans;
    const earned = correct ? POINTS[q.level] : 0;
    const newPoints = points + earned;
    const oldLevel = getLevel(points);
    const newLevel = getLevel(newPoints);

    setPoints(newPoints);
    setSessionPoints(sp => sp + earned);
    setAnswers(a => [...a, { correct, earned, level: q.level }]);
    localStorage.setItem('quizPoints', newPoints);

    if (newLevel.name !== oldLevel.name) {
      setLevelUp(newLevel);
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 3500);
    }
  };

  const next = () => {
    if (idx + 1 >= pool.length) setPhase('result');
    else { setIdx(i => i + 1); setSelected(null); }
  };

  const reset = () => { setPhase('intro'); setSelected(null); };
  const resetAll = () => {
    setPoints(0);
    localStorage.setItem('quizPoints', 0);
    setPhase('intro');
  };

  let body;
  if (phase === 'intro') {
    body = (
      <Intro
        topic={topic} setTopic={setTopic} onStart={startQuiz} points={points} level={level}
        nextLevel={nextLevel} onReset={resetAll} onInfo={() => setShowInfo(true)}
        useAI={useAI} setUseAI={setUseAI} loading={loading} error={error}
      />
    );
  } else if (phase === 'result') {
    body = <Result answers={answers} sessionPoints={sessionPoints} points={points} level={level} nextLevel={nextLevel} onRetry={reset} />;
  } else {
    body = (
      <Question
        q={pool[idx]} idx={idx} total={pool.length} selected={selected}
        points={points} level={level} onAnswer={handleAnswer} onNext={next}
        onInfo={() => setShowInfo(true)}
      />
    );
  }

  return (
    <div className="qz">
      {body}

      <AnimatePresence>
        {showInfo && <Rules onClose={() => setShowInfo(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {showCelebration && levelUp && (
          <motion.div
            className="qz-levelup"
            role="status"
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="qz-k">Level up</span>
            <strong>{levelUp.name}</strong>
            <span className="qz-levelup-pts">{points} pts total</span>
          </motion.div>
        )}
      </AnimatePresence>
      {showCelebration && <Confetti />}

      <style>{qzStyles}</style>
    </div>
  );
}

/* ── Intro ─────────────────────────────────────────────────────────── */
function Intro({ topic, setTopic, onStart, points, level, nextLevel, onReset, onInfo, useAI, setUseAI, loading, error }) {
  const progress = nextLevel ? Math.min(100, ((points - level.min) / (nextLevel.min - level.min)) * 100) : 100;
  return (
    <motion.div className="qz-screen" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
      <header className="qz-head">
        <div>
          <span className="qz-k">01 — Skill quiz</span>
          <h3 className="qz-title">Test your <em>skills</em></h3>
          <p className="qz-sub">{TOTAL_Q} questions on MERN and Android. Points carry over between sessions.</p>
        </div>
        <button type="button" className="qz-icon" onClick={onInfo} aria-label="Quiz rules" title="Quiz rules">
          <Info size={16} />
        </button>
      </header>

      <section className="qz-level">
        <div className="qz-level-main">
          <span className="qz-k">Your level</span>
          <span className="qz-level-name"><i style={{ background: level.color }} />{level.name}</span>
        </div>
        <div className="qz-level-pts">
          <strong>{points}</strong>
          <span className="qz-k">{nextLevel ? `${nextLevel.min - points} pts to ${nextLevel.name}` : 'Max level'}</span>
        </div>
        <div className="qz-bar" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
      </section>

      <div className="qz-rows">
        <div className="qz-row">
          <span className="qz-k">Topic</span>
          <div className="qz-seg" role="radiogroup" aria-label="Topic">
            {TOPICS.map(tp => (
              <button key={tp} type="button" role="radio" aria-checked={topic === tp} className={topic === tp ? 'is-on' : ''} onClick={() => setTopic(tp)}>
                {topic === tp && <motion.span layoutId="qz-seg-topic" className="qz-seg-bg" transition={{ duration: 0.4, ease: EASE }} />}
                {tp}
              </button>
            ))}
          </div>
        </div>
        <div className="qz-row">
          <span className="qz-k">Questions</span>
          <div className="qz-seg" role="radiogroup" aria-label="Question source">
            {[[false, 'Question bank'], [true, 'AI generated']].map(([v, label]) => (
              <button key={label} type="button" role="radio" aria-checked={useAI === v} className={useAI === v ? 'is-on' : ''} onClick={() => setUseAI(v)}>
                {useAI === v && <motion.span layoutId="qz-seg-src" className="qz-seg-bg" transition={{ duration: 0.4, ease: EASE }} />}
                {v && <Sparkles size={13} />}{label}
              </button>
            ))}
          </div>
        </div>
        <div className="qz-row qz-scoring">
          <span className="qz-k">Scoring</span>
          <dl>
            {Object.entries(POINTS).map(([d, p]) => (
              <div key={d} className={`qz-diff is-${d.toLowerCase()}`}>
                <dt>{d}</dt>
                <dd>{p}<small>pts</small></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {error && <p className="qz-error" role="alert">{error}</p>}

      <div className="qz-actions">
        <button type="button" className="qz-icon" onClick={onReset} aria-label="Reset all points" title="Reset all points">
          <RotateCcw size={16} />
        </button>
        <button type="button" className="qz-primary" onClick={onStart} disabled={loading}>
          <span>{loading ? 'Generating questions…' : 'Start quiz'}</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </motion.div>
  );
}

/* ── Question ──────────────────────────────────────────────────────── */
function Question({ q, idx, total, selected, points, level, onAnswer, onNext, onInfo }) {
  const answered = selected !== null;
  const right = answered && selected === q.ans;
  return (
    <div className="qz-screen">
      <header className="qz-qhead">
        <span className="qz-count"><strong>{pad(idx + 1)}</strong>/{pad(total)}</span>
        <div className="qz-qmeta">
          <span className="qz-tag">{q.topic}</span>
          <span className={`qz-tag is-${q.level.toLowerCase()}`}>{q.level} · {POINTS[q.level]} pts</span>
          <span className="qz-k qz-score"><i style={{ background: level.color }} />{level.name} · {points} pts</span>
          <button type="button" className="qz-icon" onClick={onInfo} aria-label="Quiz rules" title="Quiz rules">
            <Info size={16} />
          </button>
        </div>
      </header>
      <div className="qz-bar" aria-hidden="true"><span style={{ width: `${((idx + 1) / total) * 100}%` }} /></div>

      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          <p className="qz-q">{q.q}</p>
          <ol className="qz-opts">
            {q.options.map((opt, i) => {
              const state = !answered ? '' : i === q.ans ? 'is-right' : i === selected ? 'is-wrong' : 'is-dim';
              return (
                <li key={i}>
                  <button type="button" className={`qz-opt ${state}`} onClick={() => onAnswer(i)} disabled={answered} aria-pressed={selected === i}>
                    <span className="qz-opt-l">{String.fromCharCode(65 + i)}</span>
                    <span className="qz-opt-t">{opt}</span>
                    {state === 'is-right' && <Check size={18} className="qz-opt-i" />}
                    {state === 'is-wrong' && <X size={18} className="qz-opt-i" />}
                  </button>
                </li>
              );
            })}
          </ol>
        </motion.div>
      </AnimatePresence>

      <div className="qz-foot">
        <AnimatePresence>
          {answered && (
            <motion.span
              key="fb"
              className={`qz-earned ${right ? 'is-right' : 'is-wrong'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {right ? `Correct · +${POINTS[q.level]} pts` : 'Not quite · 0 pts'}
            </motion.span>
          )}
        </AnimatePresence>
        <button type="button" className="qz-primary" onClick={onNext} disabled={!answered}>
          <span>{idx + 1 >= total ? 'See results' : 'Next question'}</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

/* ── Result ────────────────────────────────────────────────────────── */
function Result({ answers, sessionPoints, points, level, nextLevel, onRetry }) {
  const correct = answers.filter(a => a.correct).length;
  const pct = answers.length ? Math.round((correct / answers.length) * 100) : 0;
  const msg = pct === 100 ? ['Perfect', 'score'] : pct >= 80 ? ['Great', 'work'] : pct >= 50 ? ['Good', 'effort'] : ['Keep', 'practising'];
  const progress = nextLevel ? Math.min(100, ((points - level.min) / (nextLevel.min - level.min)) * 100) : 100;
  const badges = [
    pct === 100 && 'Perfect score',
    correct >= 8 && 'On fire',
    sessionPoints >= 60 && 'High earner',
  ].filter(Boolean);

  return (
    <motion.div className="qz-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {pct >= 80 && <Confetti />}
      <span className="qz-k">Results</span>
      <div className="qz-result">
        <motion.span
          className="qz-pct"
          initial={{ y: '40%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          {pct}<small>%</small>
        </motion.span>
        <h3 className="qz-title">{msg[0]} <em>{msg[1]}</em></h3>
      </div>

      <dl className="qz-stats">
        <div><dt className="qz-k">Correct</dt><dd>{correct}/{answers.length}</dd></div>
        <div><dt className="qz-k">This session</dt><dd>+{sessionPoints}</dd></div>
        <div><dt className="qz-k">Total points</dt><dd>{points}</dd></div>
        <div><dt className="qz-k">Level</dt><dd className="qz-stats-level"><i style={{ background: level.color }} />{level.name}</dd></div>
      </dl>

      {badges.length > 0 && (
        <ul className="qz-badges">
          {badges.map(b => <li key={b} className="qz-tag is-accent">{b}</li>)}
        </ul>
      )}

      <div className="qz-next">
        <span className="qz-k">{nextLevel ? `${nextLevel.min - points} pts to ${nextLevel.name}` : 'Max level reached'}</span>
        <div className="qz-bar" aria-hidden="true">
          <motion.span initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ delay: 0.3, duration: 1, ease: EASE }} />
        </div>
      </div>

      <div className="qz-actions">
        <button type="button" className="qz-primary" onClick={onRetry}>
          <span>Play again</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </motion.div>
  );
}

/* ── Rules panel ───────────────────────────────────────────────────── */
const RULES = [
  ['Format', `${TOTAL_Q} random questions per session from MERN, Android or both.`],
  ['Answering', 'Pick one option. You can’t change it once selected.'],
  ['Feedback', 'The right answer turns green; a wrong pick turns red.'],
  ['Points', 'Easy 10 · Medium 20 · Hard 30. Wrong answers earn 0.'],
  ['Levels', 'Points are saved on this device and add up across sessions.'],
  ['Reset', 'The ↺ button on the start screen clears your points.'],
];

function Rules({ onClose }) {
  return (
    <motion.div className="qz-rules" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="qz-rules-panel"
        role="dialog"
        aria-label="Quiz rules"
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        onClick={e => e.stopPropagation()}
      >
        <header>
          <h4 className="qz-title qz-title-sm">How it <em>works</em></h4>
          <button type="button" className="qz-icon" onClick={onClose} aria-label="Close rules"><X size={16} /></button>
        </header>
        <ol className="qz-rule-list">
          {RULES.map(([k, v], i) => (
            <li key={k}><span className="qz-k">{pad(i + 1)}</span><strong>{k}</strong><span>{v}</span></li>
          ))}
        </ol>
        <span className="qz-k">Levels</span>
        <ul className="qz-level-list">
          {LEVELS.map(l => (
            <li key={l.name}><i style={{ background: l.color }} /><span>{l.name}</span><span className="qz-k">{l.min}+ pts</span></li>
          ))}
        </ul>
      </motion.div>
    </motion.div>
  );
}

function Confetti() {
  const reduce = useReducedMotion();
  // Random layout is created once (lazy state) so re-renders don't reshuffle it
  const [pieces] = useState(() => Array.from({ length: 40 }).map((_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.3,
    duration: 2 + Math.random(),
    color: ['var(--accent)', 'var(--accent-2)', 'var(--accent-3)', 'var(--text-h)'][Math.floor(Math.random() * 4)],
    square: Math.random() > 0.5,
  })));
  const [fall] = useState(() => window.innerHeight + 20);
  if (reduce) return null;
  return (
    <div className="qz-confetti" aria-hidden="true">
      {pieces.map(c => (
        <motion.span
          key={c.id}
          initial={{ y: -20, opacity: 1, rotate: 0 }}
          animate={{ y: fall, opacity: 0, rotate: 360 }}
          transition={{ duration: c.duration, delay: c.delay, ease: 'easeIn' }}
          style={{ left: `${c.left}%`, background: c.color, borderRadius: c.square ? 2 : '50%' }}
        />
      ))}
    </div>
  );
}

const qzStyles = `
  .qz { position: relative; width: 100%; max-width: 900px; margin: 0 auto; padding: clamp(0.5rem, 2vw, 1.5rem) 0 2rem; }
  .qz-screen { display: flex; flex-direction: column; gap: clamp(1.25rem, 3vw, 2rem); }
  .qz-k { font-family: var(--mono); font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-dim); }
  .qz-title {
    font-family: var(--display); font-weight: 600; color: var(--text-h);
    font-size: clamp(2.2rem, 6vw, 4.2rem); line-height: 0.95; letter-spacing: -0.045em;
    font-variation-settings: 'wdth' 85; margin-top: 0.6rem;
  }
  .qz-title em { font-family: var(--serif); font-style: italic; font-weight: 400; color: var(--accent); letter-spacing: -0.02em; }
  .qz-title-sm { font-size: clamp(1.6rem, 4vw, 2.4rem); margin: 0; }
  .qz-sub { color: var(--text); margin-top: 0.9rem; max-width: 46ch; line-height: 1.6; }

  .qz-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
  .qz-icon {
    flex: none; width: 42px; height: 42px; border-radius: 50%;
    display: grid; place-items: center; cursor: pointer;
    background: transparent; color: var(--text-h); border: 1px solid var(--border-strong);
    transition: background 0.25s, color 0.25s, border-color 0.25s;
  }
  .qz-icon:hover { background: var(--text-h); color: var(--bg); border-color: transparent; }

  .qz-bar { height: 2px; background: var(--border-strong); position: relative; overflow: hidden; }
  .qz-bar span { position: absolute; inset: 0 auto 0 0; background: var(--accent); transition: width 0.6s cubic-bezier(0.16,1,0.3,1); }

  /* Level */
  .qz-level {
    display: grid; grid-template-columns: 1fr auto; gap: 0.75rem 1.5rem; align-items: end;
    padding: 1.25rem 0 0; border-top: 1px solid var(--border-strong);
  }
  .qz-level-main { display: flex; flex-direction: column; gap: 0.4rem; }
  .qz-level-name, .qz-stats-level {
    display: inline-flex; align-items: center; gap: 0.6rem;
    font-family: var(--display); font-weight: 600; font-size: clamp(1.6rem, 3.5vw, 2.4rem);
    letter-spacing: -0.035em; color: var(--text-h); line-height: 1;
  }
  .qz-level-name i, .qz-stats-level i, .qz-score i, .qz-level-list i { width: 10px; height: 10px; border-radius: 50%; flex: none; }
  .qz-level-pts { display: flex; flex-direction: column; align-items: flex-end; gap: 0.3rem; }
  .qz-level-pts strong { font-family: var(--display); font-size: clamp(1.6rem, 3.5vw, 2.4rem); font-weight: 600; color: var(--text-h); letter-spacing: -0.04em; line-height: 1; font-variant-numeric: tabular-nums; }
  .qz-level .qz-bar { grid-column: 1 / -1; }

  /* Settings rows */
  .qz-rows { border-top: 1px solid var(--border-strong); }
  .qz-row {
    display: grid; grid-template-columns: 9rem 1fr; gap: 1rem; align-items: center;
    padding: 1rem 0; border-bottom: 1px solid var(--border);
  }
  .qz-seg {
    justify-self: start; display: inline-flex; gap: 0.2rem; padding: 0.25rem;
    border: 1px solid var(--border-strong); border-radius: 999px; flex-wrap: wrap;
  }
  .qz-seg button {
    position: relative; isolation: isolate;
    display: inline-flex; align-items: center; gap: 0.35rem;
    padding: 0.5rem 1rem; border-radius: 999px; border: 0; background: none; cursor: pointer;
    font-family: var(--display); font-size: 0.95rem; font-weight: 500; color: var(--text);
    transition: color 0.3s;
  }
  .qz-seg button:hover { color: var(--text-h); }
  .qz-seg button.is-on { color: var(--on-accent); }
  .qz-seg-bg { position: absolute; inset: 0; border-radius: inherit; background: var(--accent); z-index: -1; }
  .qz-scoring dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .qz-diff { padding-inline-start: 1rem; border-inline-start: 1px solid var(--border); }
  .qz-diff:first-child { padding-inline-start: 0; border-inline-start: 0; }
  .qz-diff dt { font-family: var(--mono); font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.1em; }
  .qz-diff dd { font-family: var(--display); font-size: clamp(1.6rem, 3.5vw, 2.2rem); font-weight: 600; color: var(--text-h); letter-spacing: -0.04em; line-height: 1.1; }
  .qz-diff dd small { font-family: var(--mono); font-size: 0.7rem; color: var(--text-dim); margin-inline-start: 0.3rem; letter-spacing: 0.06em; font-weight: 400; }
  .is-easy dt, .qz-tag.is-easy { color: #22c55e; }
  .is-medium dt, .qz-tag.is-medium { color: #f59e0b; }
  .is-hard dt, .qz-tag.is-hard { color: #ef4444; }

  .qz-error { color: #ef4444; font-size: 0.9rem; }
  .qz-actions { display: flex; justify-content: flex-end; align-items: center; gap: 0.75rem; }
  .qz-primary {
    display: inline-flex; align-items: center; gap: 0.85rem;
    padding: 1rem 1.6rem 1rem 1.9rem; border-radius: 999px; border: 0; cursor: pointer;
    background: var(--accent); color: var(--on-accent);
    font-family: var(--display); font-weight: 600; font-size: 1.05rem;
    transition: opacity 0.25s;
  }
  .qz-primary svg { transition: transform 0.5s cubic-bezier(0.16,1,0.3,1); }
  .qz-primary:not(:disabled):hover svg { transform: translateX(4px); }
  .qz-primary:disabled { opacity: 0.35; cursor: not-allowed; }

  /* Question screen */
  .qz-qhead { display: flex; justify-content: space-between; align-items: flex-end; gap: 1rem; flex-wrap: wrap; }
  .qz-count { font-family: var(--display); font-size: 1.1rem; color: var(--text-dim); font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
  .qz-count strong { font-size: clamp(2.6rem, 6vw, 4rem); font-weight: 600; color: var(--text-h); letter-spacing: -0.05em; line-height: 0.9; margin-inline-end: 0.15rem; }
  .qz-qmeta { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
  .qz-tag {
    font-family: var(--mono); font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase;
    padding: 0.35rem 0.7rem; border-radius: 999px; border: 1px solid var(--border-strong); color: var(--text-h);
  }
  .qz-tag.is-accent { border-color: var(--accent); color: var(--accent); }
  .qz-score { display: inline-flex; align-items: center; gap: 0.4rem; margin-inline: 0.5rem; }
  .qz-q {
    font-family: var(--display); font-weight: 500; color: var(--text-h);
    font-size: clamp(1.4rem, 3.2vw, 2.2rem); line-height: 1.2; letter-spacing: -0.025em;
    margin: 0.5rem 0 1.5rem; max-width: 30ch;
  }
  .qz-opts { list-style: none; border-top: 1px solid var(--border-strong); }
  .qz-opt {
    position: relative; isolation: isolate; overflow: hidden;
    width: 100%; display: grid; grid-template-columns: 2.5rem 1fr auto; align-items: center; gap: 0.75rem;
    padding: 1.05rem 0.75rem; text-align: start; cursor: pointer;
    background: none; border: 0; border-bottom: 1px solid var(--border-strong);
    color: var(--text-h); font: inherit; font-size: 1.02rem; line-height: 1.45;
    transition: color 0.3s, padding 0.45s cubic-bezier(0.16,1,0.3,1);
  }
  .qz-opt::before {
    content: ''; position: absolute; inset: 0; z-index: -1;
    background: var(--accent); transform: scaleY(0); transform-origin: bottom;
    transition: transform 0.45s cubic-bezier(0.16,1,0.3,1);
  }
  .qz-opt:not(:disabled):hover { color: var(--on-accent); padding-inline-start: 1.25rem; }
  .qz-opt:not(:disabled):hover::before { transform: scaleY(1); }
  .qz-opt:not(:disabled):hover .qz-opt-l { color: var(--on-accent); border-color: var(--on-accent); }
  .qz-opt:disabled { cursor: default; }
  .qz-opt-l {
    width: 2rem; height: 2rem; border-radius: 50%; display: grid; place-items: center;
    font-family: var(--mono); font-size: 0.75rem; color: var(--text-dim);
    border: 1px solid var(--border-strong); transition: color 0.3s, border-color 0.3s, background 0.3s;
  }
  .qz-opt.is-right { color: #16a34a; }
  .qz-opt.is-right::before { background: rgba(34,197,94,0.12); transform: scaleY(1); }
  .qz-opt.is-right .qz-opt-l { background: #22c55e; border-color: #22c55e; color: #fff; }
  .qz-opt.is-wrong { color: #ef4444; }
  .qz-opt.is-wrong::before { background: rgba(239,68,68,0.1); transform: scaleY(1); }
  .qz-opt.is-wrong .qz-opt-l { background: #ef4444; border-color: #ef4444; color: #fff; }
  .qz-opt.is-dim { color: var(--text-dim); }
  [data-theme="dark"] .qz-opt.is-right { color: #4ade80; }
  .qz-foot { display: flex; justify-content: flex-end; align-items: center; gap: 1rem; flex-wrap: wrap; min-height: 3.5rem; }
  .qz-earned { margin-inline-end: auto; font-family: var(--mono); font-size: 0.85rem; letter-spacing: 0.04em; }
  .qz-earned.is-right { color: #22c55e; }
  .qz-earned.is-wrong { color: #ef4444; }

  /* Result */
  .qz-result { display: flex; align-items: flex-end; gap: clamp(1rem, 4vw, 2.5rem); flex-wrap: wrap; overflow: hidden; }
  .qz-pct {
    font-family: var(--display); font-weight: 700; color: var(--text-h);
    font-size: clamp(6rem, 20vw, 12rem); line-height: 0.8; letter-spacing: -0.07em;
    font-variant-numeric: tabular-nums; display: inline-block;
  }
  .qz-pct small { font-family: var(--serif); font-style: italic; font-weight: 400; color: var(--accent); font-size: 0.45em; letter-spacing: 0; margin-inline-start: 0.05em; }
  .qz-result .qz-title { padding-bottom: 0.4rem; }
  .qz-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--border-strong); border-bottom: 1px solid var(--border-strong); }
  .qz-stats > div { padding: 1rem 0 1rem 1rem; border-inline-start: 1px solid var(--border); display: flex; flex-direction: column; gap: 0.5rem; }
  .qz-stats > div:first-child { padding-inline-start: 0; border-inline-start: 0; }
  .qz-stats dd { font-family: var(--display); font-size: clamp(1.4rem, 3vw, 2rem); font-weight: 600; color: var(--text-h); letter-spacing: -0.035em; line-height: 1; font-variant-numeric: tabular-nums; }
  .qz-stats .qz-stats-level { font-size: clamp(1.1rem, 2.4vw, 1.5rem); }
  .qz-badges { list-style: none; display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .qz-next { display: flex; flex-direction: column; gap: 0.6rem; }

  /* Rules */
  .qz-rules {
    position: fixed; inset: 0; z-index: 30;
    background: color-mix(in srgb, var(--bg) 70%, transparent);
    backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    display: grid; place-items: center; padding: 1rem;
  }
  .qz-rules-panel {
    width: min(560px, 100%); max-height: calc(100dvh - 2rem); overflow-y: auto;
    background: var(--bg-secondary); border: 1px solid var(--border-strong); border-radius: 24px;
    padding: clamp(1.25rem, 3vw, 2rem); display: flex; flex-direction: column; gap: 1rem;
  }
  .qz-rules-panel header { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  .qz-rule-list, .qz-level-list { list-style: none; border-top: 1px solid var(--border-strong); }
  .qz-rule-list li { display: grid; grid-template-columns: 2rem 6.5rem 1fr; gap: 0.5rem; padding: 0.7rem 0; border-bottom: 1px solid var(--border); font-size: 0.9rem; line-height: 1.5; color: var(--text); }
  .qz-rule-list strong { color: var(--text-h); font-weight: 600; }
  .qz-rule-list .qz-k { color: var(--accent); padding-top: 0.15rem; }
  .qz-level-list li { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem 0; border-bottom: 1px solid var(--border); color: var(--text-h); }
  .qz-level-list li .qz-k { margin-inline-start: auto; }

  /* Level-up toast */
  .qz-levelup {
    position: fixed; left: 50%; top: 18%; translate: -50% 0; z-index: 40;
    display: flex; flex-direction: column; align-items: center; gap: 0.3rem;
    padding: 1.4rem 2.2rem; border-radius: 24px;
    background: var(--accent); color: var(--on-accent); text-align: center;
    box-shadow: 0 30px 80px -20px var(--accent-glow);
  }
  .qz-levelup .qz-k { color: inherit; opacity: 0.75; }
  .qz-levelup strong { font-family: var(--display); font-size: clamp(2rem, 5vw, 3rem); letter-spacing: -0.04em; line-height: 1; }
  .qz-levelup-pts { font-family: var(--mono); font-size: 0.8rem; }
  .qz-confetti { position: fixed; inset: 0; pointer-events: none; z-index: 39; overflow: hidden; }
  .qz-confetti span { position: absolute; top: 0; width: 9px; height: 9px; }

  @media (max-width: 640px) {
    .qz-row { grid-template-columns: 1fr; gap: 0.6rem; }
    .qz-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .qz-stats > div:nth-child(3) { padding-inline-start: 0; border-inline-start: 0; border-top: 1px solid var(--border); }
    .qz-stats > div:nth-child(4) { border-top: 1px solid var(--border); }
    .qz-score { display: none; }
    .qz-rule-list li { grid-template-columns: 2rem 1fr; }
    .qz-rule-list li > span:last-child { grid-column: 2; }
    .qz-actions .qz-primary, .qz-foot .qz-primary { flex: 1; justify-content: space-between; }
  }
`;
