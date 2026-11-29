import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import { EASE_OUT, accentLast } from '../lib/motion';

/* Pulls the year(s) out of a period like "06/2025" or "07/2019 – 07/2021"
   so they can be set large; the full period stays in the small meta line. */
function years(period = '') {
  const ys = period.match(/\d{4}/g) ?? [];
  if (!ys.length) return period;
  return ys.length > 1 ? `${ys[0]}–${ys.at(-1).slice(2)}` : ys[0];
}

export default function Education() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const rows = ['degree1', 'degree2'].map(k => ({
    key: k,
    title: t(`education.${k}.title`),
    institution: t(`education.${k}.institution`),
    location: t(`education.${k}.location`),
    period: t(`education.${k}.period`),
  }));

  return (
    <section id="education" className="edu">
      <div className="edu-inner">
        <header className="edu-head">
          <SectionLabel index={5}>{t('education.label')}</SectionLabel>
          <SplitText as="h2" className="edu-title" text={accentLast(t('education.heading'))} by="chars" />
        </header>

        <ol className="edu-list">
          {rows.map((r, i) => (
            <motion.li
              key={r.key}
              className="edu-row"
              initial={reduce ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.9, ease: EASE_OUT, delay: i * 0.1 }}
            >
              <span className="edu-year" data-text={years(r.period)} aria-hidden="true">{years(r.period)}</span>
              <div className="edu-body">
                <span className="edu-meta t-mono">
                  <span className="edu-i">{String(i + 1).padStart(2, '0')}</span>
                  <span>{r.period}</span>
                </span>
                <h3 className="edu-degree">{r.title}</h3>
                <span className="edu-inst t-serif">{r.institution}</span>
                <span className="edu-loc t-mono">{r.location}</span>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
      <style>{eduStyles}</style>
    </section>
  );
}

const eduStyles = `
  .edu {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .edu-inner { max-width: var(--container); margin: 0 auto; }
  .edu-head { margin-bottom: clamp(2rem, 5vw, 4rem); }
  .edu-title { display: block; font-size: var(--fs-display); font-variation-settings: 'wdth' 85; }
  .edu-title .t-serif { color: var(--accent); }

  .edu-list { list-style: none; border-top: 1px solid var(--border-strong); }
  .edu-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: clamp(1.5rem, 5vw, 5rem);
    align-items: center;
    padding: clamp(1.75rem, 4vw, 3.25rem) 0;
    border-bottom: 1px solid var(--border-strong);
  }

  /* Outlined year; a solid copy wipes across it on hover */
  .edu-year {
    position: relative;
    display: inline-block;
    width: fit-content;
    /* Instrument Serif is a static font without overlapping contours, so
       the stroke stays clean (the variable display face shows seams). */
    font-family: var(--serif);
    font-size: clamp(4rem, 10.5vw, 10rem);
    font-weight: 400;
    line-height: 0.9;
    letter-spacing: -0.02em;
    white-space: nowrap;
    color: transparent;
    -webkit-text-stroke: 1.2px var(--text-h);
    font-variant-numeric: tabular-nums;
    direction: ltr;
  }
  .edu-year::after {
    content: attr(data-text);
    position: absolute; inset: 0;
    color: var(--accent);
    -webkit-text-stroke: 0;
    clip-path: inset(0 100% 0 0);
    transition: clip-path 0.9s var(--ease-out);
  }
  .edu-row:hover .edu-year::after { clip-path: inset(0 0 0 0); }

  .edu-body { display: flex; flex-direction: column; gap: 0.6rem; min-width: 0; }
  .edu-meta { display: flex; gap: 1.25rem; color: var(--text-dim); }
  .edu-i { color: var(--accent); }
  .edu-degree {
    font-size: clamp(1.6rem, 3.2vw, 2.8rem);
    letter-spacing: -0.035em;
    line-height: 1.02;
  }
  .edu-inst { font-size: clamp(1.15rem, 1.8vw, 1.5rem); color: var(--text-h); line-height: 1.25; }
  .edu-loc { color: var(--text-dim); text-transform: none; letter-spacing: 0.02em; }

  :lang(ur) .edu-title, :lang(ur) .edu-degree { line-height: 1.6; }

  @media (max-width: 900px) {
    .edu-row { grid-template-columns: 1fr; gap: 1rem; }
    .edu-year { font-size: clamp(3.6rem, 20vw, 6rem); }
  }
`;
