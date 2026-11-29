import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { useRef, useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import useMediaQuery from '../hooks/useMediaQuery';
import { EASE_OUT, accentLast } from '../lib/motion';

const JOBS = [
  {
    id: 'atmez',
    i18nKey: 'experience.job1',
    url: 'https://atmez.ai/',
    current: true,
    techs: ['Flutter', 'Dart', 'REST APIs', 'Dio', 'MySQL', 'Provider', 'Agile'],
  },
  {
    id: 'zenexis',
    i18nKey: 'experience.job2',
    url: 'https://zenexistech.com/',
    techs: ['React.js', 'Vite', 'Node.js', 'Express.js', 'MongoDB', 'Bootstrap', 'Ant Design', 'Agile'],
  },
  {
    id: 'perfai',
    i18nKey: 'experience.job3',
    url: 'https://perfai.ai/',
    techs: ['AI/ML', 'Performance Testing', 'API Testing', 'Automation', 'Quality Assurance'],
  },
];

const PREVIEW = 3; // responsibilities shown before "show more" on small screens

function Role({ job, index, total, compact }) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const { i18nKey, url, techs, current } = job;
  const raw = t(`${i18nKey}.responsibilities`, { returnObjects: true });
  const list = Array.isArray(raw) ? raw : [];
  const shown = compact && !open ? list.slice(0, PREVIEW) : list;
  const hidden = list.length - PREVIEW;

  const item = (delay) => reduce ? {} : {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.4 },
    transition: { duration: 0.8, ease: EASE_OUT, delay },
  };

  return (
    <article className="exp-role">
      <div className="exp-role-side">
        <div className="exp-role-side-inner">
          <span className="exp-role-i t-mono">
            {String(index + 1).padStart(2, '0')} <span>/ {String(total).padStart(2, '0')}</span>
          </span>
          <span className="exp-role-period">
            {current && <i className="exp-live" aria-hidden="true" />}
            {t(`${i18nKey}.period`)}
          </span>
          <a className="exp-role-company t-serif" href={url} target="_blank" rel="noreferrer">
            {t(`${i18nKey}.company`)}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <span className="exp-role-loc t-mono">{t(`${i18nKey}.location`)}</span>
        </div>
      </div>

      <div className="exp-role-main">
        <SplitText as="h3" className="exp-role-title" text={t(`${i18nKey}.position`)} by="words" />

        <ol className="exp-role-list">
          <AnimatePresence initial={false}>
            {shown.map((r, i) => (
              <motion.li
                key={i}
                {...(!compact || i < PREVIEW ? item(i * 0.06) : {
                  initial: { opacity: 0, height: 0 },
                  animate: { opacity: 1, height: 'auto' },
                  exit: { opacity: 0, height: 0 },
                  transition: { duration: 0.45, ease: EASE_OUT },
                })}
              >
                <span className="exp-role-n t-mono">{String(i + 1).padStart(2, '0')}</span>
                <span>{r}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>

        {compact && hidden > 0 && (
          <button className="exp-more t-mono" onClick={() => setOpen(o => !o)} aria-expanded={open}>
            <Plus size={14} style={{ transform: open ? 'rotate(45deg)' : 'none', transition: 'transform 0.3s' }} />
            {open ? t('experience.showLess') : t('experience.showMore', { n: hidden })}
          </button>
        )}

        <div className="exp-role-tech">
          <span className="t-mono exp-role-tech-k">{t('experience.techLabel')}</span>
          <span className="exp-role-tech-v">
            {techs.map((s, i) => (
              <span key={s}>{s}{i < techs.length - 1 && <i aria-hidden="true"> / </i>}</span>
            ))}
          </span>
        </div>
      </div>
    </article>
  );
}

export default function Experience() {
  const { t } = useTranslation();
  const compact = useMediaQuery('(max-width: 900px)');
  const listRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 0.75', 'end 0.6'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section id="experience" className="exp">
      <div className="exp-inner">
        <header className="exp-head">
          <SectionLabel index={4}>{t('experience.label')}</SectionLabel>
          <SplitText as="h2" className="exp-title" text={accentLast(t('experience.heading'))} by="chars" />
        </header>

        <div className="exp-list" ref={listRef}>
          <span className="exp-track" aria-hidden="true">
            <motion.span className="exp-track-fill" style={{ scaleY: progress }} />
          </span>
          {JOBS.map((job, i) => (
            <Role key={job.id} job={job} index={i} total={JOBS.length} compact={compact} />
          ))}
        </div>
      </div>
      <style>{expStyles}</style>
    </section>
  );
}

const expStyles = `
  .exp {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .exp-inner { max-width: var(--container); margin: 0 auto; }
  .exp-head { margin-bottom: clamp(2rem, 5vw, 4.5rem); }
  .exp-title { display: block; font-size: var(--fs-display); font-variation-settings: 'wdth' 85; }
  .exp-title .t-serif { color: var(--accent); }

  .exp-list { position: relative; }
  .exp-track {
    position: absolute; top: 0; bottom: 0;
    inset-inline-start: calc(38% - 1px);
    width: 1px; background: var(--border);
  }
  .exp-track-fill {
    position: absolute; inset: 0;
    background: var(--accent);
    transform-origin: top;
  }

  .exp-role {
    display: grid;
    grid-template-columns: 38% 1fr;
    border-top: 1px solid var(--border-strong);
  }
  .exp-role:last-child { border-bottom: 1px solid var(--border-strong); }
  .exp-role-side { padding: clamp(1.5rem, 3vw, 2.5rem) clamp(1rem, 3vw, 3rem) clamp(1.5rem, 3vw, 2.5rem) 0; }
  [dir="rtl"] .exp-role-side { padding: clamp(1.5rem, 3vw, 2.5rem) 0 clamp(1.5rem, 3vw, 2.5rem) clamp(1rem, 3vw, 3rem); }
  .exp-role-side-inner { position: sticky; top: 6.5rem; display: flex; flex-direction: column; gap: 0.85rem; }
  /* "02 / 03" must read left to right even in Urdu */
  .exp-role-i { color: var(--accent); direction: ltr; unicode-bidi: isolate; width: fit-content; }
  .exp-role-i span { color: var(--text-dim); }
  .exp-role-period {
    display: inline-flex; align-items: center; gap: 0.6rem;
    font-family: var(--display);
    font-size: clamp(1.4rem, 2.6vw, 2.2rem);
    font-weight: 500;
    letter-spacing: -0.03em;
    color: var(--text-h);
    font-variant-numeric: tabular-nums;
  }
  .exp-live {
    flex: none; width: 9px; height: 9px; border-radius: 50%;
    background: #22c55e; animation: exp-pulse 2s infinite;
  }
  @keyframes exp-pulse {
    0% { box-shadow: 0 0 0 0 rgba(34,197,94,0.55); }
    70%, 100% { box-shadow: 0 0 0 10px rgba(34,197,94,0); }
  }
  .exp-role-company {
    display: inline-flex; align-items: baseline; gap: 0.35rem;
    font-size: clamp(1.5rem, 2.8vw, 2.4rem);
    line-height: 1.1;
    color: var(--accent);
    width: fit-content;
  }
  .exp-role-company svg { transition: transform 0.4s var(--ease-out); }
  .exp-role-company:hover svg { transform: translate(3px, -3px); }
  .exp-role-loc { color: var(--text-dim); text-transform: none; letter-spacing: 0.02em; }

  .exp-role-main { padding: clamp(1.5rem, 3vw, 2.5rem) 0 clamp(1.75rem, 3.5vw, 3rem) clamp(1.5rem, 4vw, 4rem); min-width: 0; }
  [dir="rtl"] .exp-role-main { padding: clamp(1.5rem, 3vw, 2.5rem) clamp(1.5rem, 4vw, 4rem) clamp(1.75rem, 3.5vw, 3rem) 0; }
  .exp-role-title {
    display: block;
    font-size: clamp(1.8rem, 3.8vw, 3.4rem);
    letter-spacing: -0.04em;
    line-height: 1;
    margin-bottom: clamp(1.25rem, 3vw, 2rem);
  }
  .exp-role-list { list-style: none; }
  .exp-role-list li {
    display: grid; grid-template-columns: 2.25rem 1fr; gap: 0.5rem;
    padding: 0.9rem 0;
    border-top: 1px solid var(--border);
    color: var(--text);
    font-size: var(--text-base);
    line-height: 1.65;
    overflow: hidden;
  }
  .exp-role-n { color: var(--text-dim); padding-top: 0.2em; }
  .exp-more {
    display: inline-flex; align-items: center; gap: 0.5rem;
    margin-top: 0.5rem; padding: 0.6rem 0;
    background: none; border: 0; color: var(--accent); cursor: pointer;
  }
  .exp-role-tech {
    display: flex; flex-direction: column; gap: 0.5rem;
    margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--border);
  }
  .exp-role-tech-k { color: var(--text-dim); }
  .exp-role-tech-v { font-family: var(--mono); font-size: var(--text-sm); color: var(--text-h); line-height: 1.7; }
  .exp-role-tech-v i { color: var(--accent); font-style: normal; }

  :lang(ur) .exp-title, :lang(ur) .exp-role-title { line-height: 1.6; }
  :lang(ur) .exp-role-list li { line-height: 2.1; }

  @media (max-width: 900px) {
    .exp-track { inset-inline-start: 0; }
    .exp-role { grid-template-columns: 1fr; }
    .exp-role-side, [dir="rtl"] .exp-role-side { padding: 1.5rem 0 0 1.25rem; }
    [dir="rtl"] .exp-role-side { padding: 1.5rem 1.25rem 0 0; }
    .exp-role-side-inner { position: static; gap: 0.5rem; }
    .exp-role-main, [dir="rtl"] .exp-role-main { padding: 1.25rem 0 1.75rem 1.25rem; }
    [dir="rtl"] .exp-role-main { padding: 1.25rem 1.25rem 1.75rem 0; }
  }
`;
