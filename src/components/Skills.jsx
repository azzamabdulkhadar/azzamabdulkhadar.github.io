import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import { EASE_OUT, accentLast } from '../lib/motion';

const GROUPS = [
  { key: 'programmingLanguages', skills: ['JavaScript', 'TypeScript', 'Dart', 'Java', 'Python'] },
  { key: 'frontend', skills: ['React.js', 'Next.js', 'Vite', 'HTML', 'CSS', 'Tailwind CSS', 'Bootstrap', 'React Bootstrap', 'Ant Design'] },
  { key: 'backendDatabase', skills: ['Node.js', 'Express.js', 'Flask', 'RESTful APIs', 'Redis', 'MongoDB', 'PostgreSQL', 'SQL'] },
  { key: 'mobileDevelopment', skills: ['Flutter', 'Android (Material UI)'] },
  { key: 'versionControl', skills: ['Git', 'GitHub', 'GitLab', 'Bitbucket'] },
  { key: 'developmentTools', skills: ['VS Code', 'Android Studio', 'Postman'] },
  { key: 'deployment', skills: ['Vercel', 'Render', 'Coolify', 'Google Play Console', 'App Store Connect'] },
  { key: 'architecture', skills: ['System Design', 'Scalable Architecture', 'Agile / Scrum'] },
];

const ROW_A = ['React.js', 'Flutter', 'Node.js', 'MongoDB', 'Next.js', 'TypeScript', 'Express.js', 'Dart'];
const ROW_B = ['PostgreSQL', 'Redis', 'Tailwind CSS', 'Flask', 'Git', 'REST APIs', 'Vite', 'Python'];

/* Two giant rows of tech names that slide in opposite directions with scroll */
function ScrollRows({ target }) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset: ['start end', 'end start'] });
  const xA = useTransform(scrollYProgress, [0, 1], ['2%', '-38%']);
  const xB = useTransform(scrollYProgress, [0, 1], ['-38%', '2%']);
  const row = (items, x, flip) => (
    <motion.div className="skills-row" style={reduce ? undefined : { x }} aria-hidden="true">
      {[...items, ...items].map((s, i) => (
        <span key={i} className={(i + (flip ? 1 : 0)) % 2 ? 'skills-row-w t-outline' : 'skills-row-w'}>
          {s}<i className="skills-row-dot" />
        </span>
      ))}
    </motion.div>
  );
  return (
    <div className="skills-rows">
      {row(ROW_A, xA, false)}
      {row(ROW_B, xB, true)}
    </div>
  );
}

export default function Skills() {
  const { t } = useTranslation();
  const sectionRef = useRef(null);
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const group = GROUPS[active];

  const onKey = (e) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    const next = (active + dir + GROUPS.length) % GROUPS.length;
    setActive(next);
    document.getElementById(`skills-tab-${next}`)?.focus();
  };

  return (
    <section id="skills" ref={sectionRef} className="skills">
      <div className="skills-inner">
        <header className="skills-head">
          <SectionLabel index={2}>{t('skills.label')}</SectionLabel>
          <SplitText as="h2" className="skills-title" text={accentLast(t('skills.heading'))} by="chars" />
        </header>
      </div>

      <ScrollRows target={sectionRef} />

      <div className="skills-inner">
        <p className="skills-hint t-mono">{t('skills.hint')}</p>
        <div className="skills-explorer">
          <div className="skills-tabs" role="tablist" aria-orientation="vertical" onKeyDown={onKey}>
            {GROUPS.map((g, i) => (
              <button
                key={g.key}
                id={`skills-tab-${i}`}
                role="tab"
                aria-selected={i === active}
                aria-controls="skills-panel"
                tabIndex={i === active ? 0 : -1}
                className={`skills-tab${i === active ? ' is-active' : ''}`}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
              >
                {i === active && <motion.span layoutId="skills-tab-bg" className="skills-tab-bg" transition={{ duration: 0.5, ease: EASE_OUT }} />}
                <span className="skills-tab-i t-mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="skills-tab-t">{t(`skills.categories.${g.key}`)}</span>
                <span className="skills-tab-n t-mono">{g.skills.length}</span>
              </button>
            ))}
          </div>

          <div className="skills-panel" id="skills-panel" role="tabpanel" aria-labelledby={`skills-tab-${active}`}>
            <div className="skills-panel-top t-mono">
              <span>{t(`skills.categories.${group.key}`)}</span>
              <span>{String(group.skills.length).padStart(2, '0')} {t('skills.tools')}</span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.ul key={group.key} className="skills-words" initial="hidden" animate="show" exit="exit"
                variants={{ show: { transition: { staggerChildren: 0.045 } }, exit: { transition: { staggerChildren: 0.02 } } }}>
                {group.skills.map((s, i) => (
                  <li key={s} className="split-mask skills-word-mask">
                    <motion.span
                      className={`skills-word${i % 3 === 1 ? ' t-serif' : ''}`}
                      variants={reduce ? {} : {
                        hidden: { y: '110%', rotate: 4 },
                        show: { y: '0%', rotate: 0, transition: { duration: 0.7, ease: EASE_OUT } },
                        exit: { y: '-110%', transition: { duration: 0.3, ease: [0.7, 0, 0.84, 0] } },
                      }}
                    >
                      {s}
                    </motion.span>
                  </li>
                ))}
              </motion.ul>
            </AnimatePresence>
          </div>
        </div>
      </div>
      <style>{skillsStyles}</style>
    </section>
  );
}

const skillsStyles = `
  .skills {
    position: relative;
    padding: var(--space-2xl) 0;
    background: var(--bg);
    border-top: 1px solid var(--border);
    overflow: hidden;
  }
  .skills-inner { max-width: calc(var(--container) + 2 * var(--gutter)); margin: 0 auto; padding: 0 var(--gutter); }
  .skills-head { display: flex; flex-direction: column; margin-bottom: clamp(2rem, 5vw, 4rem); }
  .skills-title { display: block; font-size: var(--fs-display); font-variation-settings: 'wdth' 85; }
  .skills-title .t-serif { color: var(--accent); }

  /* Giant scroll rows */
  .skills-rows {
    display: flex; flex-direction: column; gap: 0.2em;
    font-family: var(--display);
    font-size: clamp(2.6rem, 8vw, 7.5rem);
    font-weight: 600;
    letter-spacing: -0.045em;
    line-height: 1;
    color: var(--text-h);
    margin-bottom: clamp(3rem, 7vw, 6rem);
    user-select: none;
  }
  .skills-row { display: flex; white-space: nowrap; will-change: transform; }
  .skills-row-w { display: inline-flex; align-items: center; padding-inline-end: 0.35em; }
  .skills-row-w.t-outline { -webkit-text-stroke-width: 1.5px; }
  .skills-row-dot {
    display: inline-block; width: 0.16em; height: 0.16em; border-radius: 50%;
    background: var(--accent); margin-inline-start: 0.35em;
  }

  .skills-hint { color: var(--text-dim); padding-bottom: 1rem; border-bottom: 1px solid var(--border-strong); }

  /* Explorer */
  .skills-explorer {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.3fr);
    gap: clamp(1.5rem, 5vw, 5rem);
    align-items: start;
  }
  .skills-tabs { display: flex; flex-direction: column; }
  .skills-tab {
    position: relative;
    display: grid;
    grid-template-columns: 2.75rem 1fr auto;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem 0.75rem;
    border: 0;
    border-bottom: 1px solid var(--border);
    background: none;
    color: var(--text);
    text-align: start;
    font: inherit;
    cursor: pointer;
    isolation: isolate;
  }
  .skills-tab-bg { position: absolute; inset: 0; background: var(--accent); z-index: -1; }
  .skills-tab-i { color: var(--text-dim); }
  .skills-tab-t {
    font-family: var(--display);
    font-size: clamp(1.05rem, 1.7vw, 1.4rem);
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--text-h);
    transition: transform 0.45s var(--ease-out);
  }
  .skills-tab-n { color: var(--text-dim); }
  .skills-tab.is-active .skills-tab-t { transform: translateX(0.4rem); }
  [dir="rtl"] .skills-tab.is-active .skills-tab-t { transform: translateX(-0.4rem); }
  .skills-tab.is-active .skills-tab-t,
  .skills-tab.is-active .skills-tab-i,
  .skills-tab.is-active .skills-tab-n { color: var(--on-accent); }

  .skills-panel { position: sticky; top: 6rem; padding-top: 1rem; min-height: 22rem; }
  .skills-panel-top { display: flex; justify-content: space-between; color: var(--text-dim); margin-bottom: 1.5rem; }
  .skills-words {
    list-style: none;
    display: flex; flex-wrap: wrap;
    gap: 0.15em 0.55em;
    font-family: var(--display);
    font-size: clamp(2rem, 4.6vw, 4.2rem);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1.05;
    color: var(--text-h);
  }
  .skills-word { display: inline-block; }
  .skills-word.t-serif { color: var(--accent); font-weight: 400; letter-spacing: -0.01em; }

  :lang(ur) .skills-title { line-height: 1.5; }
  :lang(ur) .skills-tab-t { line-height: 1.8; }

  @media (max-width: 900px) {
    .skills-explorer { grid-template-columns: 1fr; }
    .skills-panel { position: static; min-height: 0; order: -1; padding: 1.5rem 0 2rem; }
    .skills-tabs { display: grid; grid-template-columns: 1fr 1fr; }
    .skills-tab { padding: 0.85rem 0.5rem; grid-template-columns: 2rem 1fr auto; }
  }
  @media (max-width: 480px) {
    .skills-tabs { grid-template-columns: 1fr; }
  }
`;
