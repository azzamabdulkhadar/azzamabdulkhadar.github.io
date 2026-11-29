import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GitHubIcon } from './icons/BrandIcons';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import RollText from './fx/RollText';
import Magnetic from './fx/Magnetic';
import ProjectDetail from './ProjectDetail';
import { projects } from '../data/projects';
import { EASE_OUT, accentLast, isFinePointer } from '../lib/motion';

const TYPE_LABEL = { mobile: 'Flutter · Mobile', web: 'MERN · Web' };

/* Floating window that follows the cursor over the project list and slides
   between project screenshots (desktop / fine pointers only). */
function HoverPreview({ index, x, y }) {
  return (
    <motion.div
      className="proj-preview"
      style={{ x, y }}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: index === null ? 0.6 : 1, opacity: index === null ? 0 : 1 }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      aria-hidden="true"
    >
      <motion.div
        className="proj-preview-track"
        animate={{ y: `${-(index ?? 0) * 100}%` }}
        transition={{ duration: 0.7, ease: EASE_OUT }}
      >
        {projects.map(p => (
          <div key={p.id} className="proj-preview-slide" style={{ '--tint': p.color }}>
            <img src={p.images[0]} alt="" loading="lazy" />
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}

export default function Projects() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(null);
  const [hover, setHover] = useState(null);
  const [fine] = useState(isFinePointer);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 160, damping: 22, mass: 0.6 });
  const y = useSpring(my, { stiffness: 160, damping: 22, mass: 0.6 });
  const onMove = (e) => { mx.set(e.clientX); my.set(e.clientY); };

  return (
    <section id="projects" className="proj">
      <div className="proj-inner">
        <header className="proj-head">
          <div>
            <SectionLabel index={3}>{t('projects.label')}</SectionLabel>
            <SplitText as="h2" className="proj-title" text={accentLast(t('projects.heading'))} by="chars" />
          </div>
          <span className="proj-count t-mono">({String(projects.length).padStart(2, '0')})</span>
        </header>

        <ol className="proj-list" onPointerMove={fine ? onMove : undefined} onPointerLeave={() => setHover(null)}>
          {projects.map((p, i) => {
            const title = t(`${p.i18nKey}.title`);
            const highlights = t(`${p.i18nKey}.highlights`, { returnObjects: true });
            const lead = Array.isArray(highlights) ? highlights[0] : '';
            return (
              <motion.li
                key={p.id}
                className={`proj-row${hover !== null && hover !== i ? ' is-dim' : ''}`}
                initial={reduce ? false : { opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.9, ease: EASE_OUT, delay: i * 0.08 }}
                onPointerEnter={() => fine && setHover(i)}
              >
                <button
                  className="proj-row-btn"
                  onClick={() => setSelected(p)}
                  data-cursor={fine ? 'Open' : undefined}
                  aria-label={`${title}, ${t('projects.viewMore').replace(/[→›»]/g, '').trim()}`}
                >
                  <span className="proj-row-meta t-mono">
                    <span className="proj-row-i">{String(i + 1).padStart(2, '0')}</span>
                    <span>{TYPE_LABEL[p.type] ?? p.type}</span>
                    <span className="proj-row-date">{t(`${p.i18nKey}.date`)}</span>
                  </span>

                  {/* Project names stay in English in every language */}
                  <span className="proj-row-title" dir="ltr">{title}</span>

                  <span className="proj-row-body">
                    <span className="proj-row-desc">{t(`${p.i18nKey}.shortDescription`)}</span>
                    {lead && <span className="proj-row-lead t-mono"><i style={{ background: p.color }} />{lead}</span>}
                    <span className="proj-row-stack t-mono">{p.stack.join(' / ')}</span>
                  </span>

                  <span className="proj-row-arrow" aria-hidden="true"><ArrowUpRight size={28} /></span>

                  {/* Touch screens get the screenshot inline instead of the hover window */}
                  {!fine && (
                    <span className="proj-row-shot" style={{ '--tint': p.color }}>
                      <img src={p.images[0]} alt="" loading="lazy" />
                    </span>
                  )}
                </button>
              </motion.li>
            );
          })}
        </ol>

        <div className="proj-foot">
          <Magnetic strength={0.25}>
            <a className="proj-gh roll-host" href="https://github.com/azzamabdulkhadar" target="_blank" rel="noreferrer">
              <GitHubIcon size={22} />
              <RollText>{t('projects.viewAllGithub')}</RollText>
              <ArrowUpRight size={20} />
            </a>
          </Magnetic>
        </div>
      </div>

      {fine && !reduce && <HoverPreview index={hover} x={x} y={y} />}

      <AnimatePresence>
        {selected && <ProjectDetail project={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>

      <style>{projStyles}</style>
    </section>
  );
}

const projStyles = `
  .proj {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .proj-inner { max-width: var(--container); margin: 0 auto; }
  .proj-head {
    display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem;
    margin-bottom: clamp(2rem, 5vw, 4rem);
  }
  .proj-title { display: block; font-size: var(--fs-display); font-variation-settings: 'wdth' 85; }
  .proj-title .t-serif { color: var(--accent); }
  .proj-count { color: var(--text-dim); font-size: var(--text-sm); padding-bottom: 0.6em; }

  .proj-list { list-style: none; border-top: 1px solid var(--border-strong); }
  .proj-row { border-bottom: 1px solid var(--border-strong); transition: opacity 0.4s var(--ease-out); }
  .proj-row.is-dim { opacity: 0.35; }

  .proj-row-btn {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr) 3rem;
    grid-template-areas:
      "meta meta meta"
      "title body arrow";
    align-items: start;
    gap: 1rem clamp(1.5rem, 4vw, 4rem);
    padding: clamp(1.5rem, 3.5vw, 2.75rem) 0;
    background: none; border: 0; color: inherit; font: inherit; text-align: start;
    cursor: pointer;
  }
  .proj-row-meta { grid-area: meta; display: flex; gap: 1.5rem; color: var(--text-dim); }
  .proj-row-i { color: var(--accent); }
  .proj-row-date { margin-inline-start: auto; }

  .proj-row-title {
    grid-area: title;
    font-family: var(--display);
    font-size: clamp(2.1rem, 5.6vw, 5.4rem);
    font-weight: 600;
    line-height: 0.95;
    letter-spacing: -0.03em;
    color: var(--text-h);
    font-variation-settings: 'wdth' 88;
    transition: font-variation-settings 0.7s var(--ease-out), color 0.4s, transform 0.7s var(--ease-out);
  }
  .proj-row-body { grid-area: body; display: flex; flex-direction: column; gap: 0.75rem; }
  .proj-row-desc { color: var(--text); font-size: var(--text-base); line-height: 1.6; }
  .proj-row-lead { display: flex; gap: 0.6rem; align-items: baseline; color: var(--text-h); text-transform: none; letter-spacing: 0; font-size: var(--text-xs); line-height: 1.5; }
  .proj-row-lead i { flex: none; width: 6px; height: 6px; border-radius: 50%; transform: translateY(-1px); }
  .proj-row-stack { color: var(--text-dim); text-transform: none; letter-spacing: 0.02em; line-height: 1.6; }

  .proj-row-arrow {
    grid-area: arrow; justify-self: end;
    width: 3rem; height: 3rem; border-radius: 50%;
    display: grid; place-items: center;
    border: 1px solid var(--border-strong); color: var(--text-h);
    transition: background 0.4s, color 0.4s, transform 0.6s var(--ease-out), border-color 0.4s;
  }
  [dir="rtl"] .proj-row-arrow svg { transform: scaleX(-1); }

  @media (hover: hover) {
    .proj-row-btn:hover .proj-row-title { font-variation-settings: 'wdth' 100; color: var(--accent); }
    .proj-row-btn:hover .proj-row-arrow { background: var(--accent); border-color: var(--accent); color: var(--on-accent); transform: rotate(45deg); }
  }
  .proj-row-btn:focus-visible .proj-row-title { color: var(--accent); }

  .proj-row-shot {
    grid-column: 1 / -1;
    display: block;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    border-radius: var(--radius-md);
    background: color-mix(in srgb, var(--tint) 20%, var(--bg-secondary));
  }
  .proj-row-shot img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }

  /* Hover window */
  .proj-preview {
    position: fixed; left: 0; top: 0;
    width: clamp(260px, 24vw, 400px);
    aspect-ratio: 4 / 3;
    margin: calc(clamp(260px, 24vw, 400px) * -0.375) 0 0 calc(clamp(260px, 24vw, 400px) * -0.5);
    border-radius: var(--radius-md);
    overflow: hidden;
    pointer-events: none;
    z-index: 50;
    box-shadow: 0 30px 80px -20px rgba(0, 0, 0, 0.5);
  }
  .proj-preview-track { height: 100%; }
  .proj-preview-slide {
    height: 100%;
    background: color-mix(in srgb, var(--tint) 35%, var(--bg-secondary));
    padding: 8%;
    display: grid; place-items: center;
  }
  .proj-preview-slide img {
    width: 100%; height: 100%; object-fit: contain;
    border-radius: 6px;
    filter: drop-shadow(0 12px 24px rgba(0,0,0,0.35));
  }

  .proj-foot { display: flex; justify-content: center; margin-top: clamp(2.5rem, 6vw, 4.5rem); }
  .proj-gh {
    display: inline-flex; align-items: center; gap: 0.75rem;
    font-family: var(--display); font-size: clamp(1.2rem, 2.2vw, 1.75rem); font-weight: 500;
    color: var(--text-h);
    padding: 1rem 1.75rem;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-pill);
    transition: border-color 0.3s;
  }
  .proj-gh:hover { border-color: var(--accent); }

  :lang(ur) .proj-title { line-height: 1.5; }
  /* English names on an RTL page: LTR word order, aligned to the RTL start edge */
  [dir="rtl"] .proj-row-title { text-align: right; }

  @media (max-width: 900px) {
    .proj-row-btn {
      grid-template-columns: 1fr auto;
      grid-template-areas: "meta meta" "title arrow" "body body";
      align-items: center;
    }
    .proj-row-arrow { width: 2.5rem; height: 2.5rem; }
  }
  @media (max-width: 480px) {
    .proj-row-meta { gap: 0.9rem; flex-wrap: wrap; }
  }
`;
