import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useId, useMemo, useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import ScrambleText from './fx/ScrambleText';
import CountUp from './fx/CountUp';
import { EASE_OUT, accentLast } from '../lib/motion';

/* Details are taken from the certificate files in src/assets/certificates.
   Titles, issuers and IDs are proper nouns and stay as printed; the
   descriptions and durations are translated (certificates.items.*). */
const CERTS = [
  {
    id: 'oracle',
    title: 'OCI 2025 Certified AI Foundations Associate',
    issuer: 'Oracle',
    category: 'certification',
    issued: '2025-10-31',
    validUntil: '2027-10-31',
    link: 'https://catalog-education.oracle.com/pls/certview/sharebadge?id=297275E483F0709516F12E6FFA3EF5CF2068AD48096176EF613FAF2C7B4394E1',
    verifiable: true,
    skills: ['AI & ML fundamentals', 'Deep learning: CNN, RNN, LSTM', 'Generative AI & LLMs', 'OCI AI & ML services', 'Oracle 23ai Select AI'],
  },
  /* Order is hand-picked (not by date): MERN sits second overall and
     therefore first under the Courses filter. */
  {
    id: 'mern',
    title: 'MERN Stack Development',
    issuer: 'Zenexis Solutions Pvt. Ltd.',
    category: 'course',
    issued: '2025-06-16',
    credentialId: '507D-F8EE-370A-977C',
    link: 'https://zenexistech.com/',
    skills: ['MongoDB', 'Express.js', 'React', 'Node.js'],
  },
  {
    id: 'perfai',
    title: 'PerfAI Internship',
    issuer: 'PerfAI, Inc.',
    category: 'internship',
    issued: '2025-09-08',
    from: '2025-03-02',
    to: '2025-09-05',
    duration: true,
    link: 'https://perfai.ai/',
    skills: ['Performance testing', 'API testing', 'AI/ML tooling', 'Remote collaboration'],
  },
  {
    id: 'java',
    title: 'Java Web Development for Beginners',
    issuer: 'Mind Luster',
    category: 'course',
    issued: '2025-08-15',
    credentialId: 'd49cfc92',
    link: 'https://www.mindluster.com/',
    skills: ['Java', 'Web development'],
  },
  {
    id: 'genai',
    title: 'GenAI 101 with Pieces',
    issuer: 'LetsUpgrade',
    category: 'course',
    issued: '2024-11-20',
    duration: true,
    credentialId: 'LUEGENNOV12487',
    partners: 'NSDC, ITM Edutech, GDG MAD',
    link: 'https://letsupgrade.in/',
    skills: ['Generative AI', 'Pieces for Developers'],
  },
  {
    id: 'python',
    title: 'Python Bootcamp',
    issuer: 'LetsUpgrade',
    category: 'course',
    issued: '2024-11-16',
    from: '2024-11-14',
    to: '2024-11-16',
    duration: true,
    credentialId: 'LUEPYTNOV12482',
    partners: 'NSDC, ITM Edutech, GDG MAD',
    link: 'https://letsupgrade.in/',
    skills: ['Python'],
  },
];

const FILTERS = ['all', 'certification', 'course', 'internship'];

function useDateFormat(lang) {
  return useMemo(() => {
    let f;
    try { f = new Intl.DateTimeFormat(lang, { month: 'short', year: 'numeric', numberingSystem: 'latn' }); }
    catch { f = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }); }
    // Noon UTC so the date never slips a day in any time zone
    return (iso) => f.format(new Date(`${iso}T12:00:00Z`));
  }, [lang]);
}

export default function Certificates() {
  const { t, i18n } = useTranslation();
  const reduce = useReducedMotion();
  const fmt = useDateFormat(i18n.resolvedLanguage || 'en');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(CERTS[0].id);
  const uid = useId();

  const list = filter === 'all' ? CERTS : CERTS.filter(c => c.category === filter);
  const issuers = new Set(CERTS.map(c => c.issuer)).size;
  const count = (f) => (f === 'all' ? CERTS.length : CERTS.filter(c => c.category === f).length);

  const onFilterKey = (e) => {
    const i = FILTERS.indexOf(filter);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const dir = document.documentElement.dir === 'rtl' ? -step : step;
    const next = FILTERS[(i + dir + FILTERS.length) % FILTERS.length];
    setFilter(next);
    document.getElementById(`${uid}-tab-${next}`)?.focus();
  };

  return (
    <section id="certificates" className="cert">
      <div className="cert-inner">
        <header className="cert-head">
          <div className="cert-head-main">
            <SectionLabel index={6}>{t('certificates.label')}</SectionLabel>
            <SplitText as="h2" className="cert-title" text={accentLast(t('certificates.heading'))} by="chars" />
          </div>
          <div className="cert-aside">
            <p className="cert-sub">{t('certificates.subtitle')}</p>
            <dl className="cert-stats">
              <div>
                <dd><CountUp value={String(CERTS.length)} /></dd>
                <dt className="t-mono">{t('certificates.statTotal')}</dt>
              </div>
              <div>
                <dd><CountUp value={String(issuers)} /></dd>
                <dt className="t-mono">{t('certificates.statIssuers')}</dt>
              </div>
            </dl>
          </div>
        </header>

        <div className="cert-filters" role="tablist" aria-label={t('certificates.label')} onKeyDown={onFilterKey}>
          {FILTERS.map(f => (
            <button
              key={f}
              id={`${uid}-tab-${f}`}
              role="tab"
              aria-selected={filter === f}
              aria-controls={`${uid}-list`}
              tabIndex={filter === f ? 0 : -1}
              className={`cert-filter ${filter === f ? 'is-on' : ''}`}
              onClick={() => setFilter(f)}
            >
              {t(`certificates.filters.${f}`)}
              <sup className="t-mono">{String(count(f)).padStart(2, '0')}</sup>
              {filter === f && (
                <motion.span layoutId="cert-filter-line" className="cert-filter-line" transition={{ duration: 0.5, ease: EASE_OUT }} />
              )}
            </button>
          ))}
        </div>

        <motion.ol
          id={`${uid}-list`}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-${filter}`}
          className="cert-list"
          layout={!reduce}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {list.map((c, i) => {
              const isOpen = open === c.id;
              const panelId = `${uid}-panel-${c.id}`;
              const btnId = `${uid}-btn-${c.id}`;
              return (
                <motion.li
                  key={c.id}
                  layout={!reduce}
                  className={`cert-row ${isOpen ? 'is-open' : ''}`}
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.6, ease: EASE_OUT, delay: i * 0.04 }}
                >
                  <h3 className="cert-h">
                    <button
                      id={btnId}
                      className="cert-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : c.id)}
                    >
                      <span className="cert-date t-mono">{fmt(c.issued)}</span>
                      <span className="cert-name">{c.title}</span>
                      <span className="cert-issuer t-serif">{c.issuer}</span>
                      <span className="cert-toggle" aria-hidden="true"><Plus size={18} /></span>
                    </button>
                  </h3>

                  <div id={panelId} role="region" aria-labelledby={btnId} className="cert-panel" inert={!isOpen}>
                    <div className="cert-panel-clip">
                      <div className="cert-panel-body">
                        <div className="cert-detail">
                          <p className="cert-desc">{t(`certificates.items.${c.id}.desc`)}</p>
                          <p className="cert-skills t-mono">
                            <span className="cert-k">{t('certificates.fields.skills')}</span>
                            <span className="cert-skill-list">
                              {c.skills.map((s, j) => (
                                <span key={s}>{j > 0 && <i aria-hidden="true"> / </i>}{s}</span>
                              ))}
                            </span>
                          </p>
                        </div>

                        <div className="cert-meta">
                          <dl>
                            {c.from ? (
                              <div><dt>{t('certificates.fields.period')}</dt><dd>{fmt(c.from)} – {fmt(c.to)}</dd></div>
                            ) : (
                              <div><dt>{t('certificates.fields.issued')}</dt><dd>{fmt(c.issued)}</dd></div>
                            )}
                            {c.duration && (
                              <div><dt>{t('certificates.fields.duration')}</dt><dd>{t(`certificates.items.${c.id}.duration`)}</dd></div>
                            )}
                            {c.validUntil && (
                              <div><dt>{t('certificates.fields.validUntil')}</dt><dd>{fmt(c.validUntil)}</dd></div>
                            )}
                            {c.partners && (
                              <div><dt>{t('certificates.fields.with')}</dt><dd>{c.partners}</dd></div>
                            )}
                            {c.credentialId && (
                              <div>
                                <dt>{t('certificates.fields.credentialId')}</dt>
                                <dd className="cert-id">
                                  {isOpen ? <ScrambleText key={c.id} text={c.credentialId} duration={700} hover /> : c.credentialId}
                                </dd>
                              </div>
                            )}
                          </dl>
                          <a className="cert-link" href={c.link} target="_blank" rel="noopener noreferrer">
                            <span>{c.verifiable ? t('certificates.verify') : t('certificates.visit')}</span>
                            <ArrowUpRight size={16} />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ol>
      </div>
      <style>{certStyles}</style>
    </section>
  );
}

const certStyles = `
  .cert {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .cert-inner { max-width: var(--container); margin: 0 auto; }

  .cert-head {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: clamp(1.5rem, 5vw, 5rem);
    align-items: end;
    margin-bottom: clamp(2rem, 5vw, 3.5rem);
  }
  .cert-title { display: block; font-size: var(--fs-display); font-variation-settings: 'wdth' 85; line-height: 0.95; }
  .cert-title .t-serif { color: var(--accent); }
  .cert-aside { display: flex; flex-direction: column; gap: 1.5rem; padding-bottom: 0.5rem; }
  .cert-sub { color: var(--text); line-height: 1.7; max-width: 40ch; }
  .cert-stats { display: flex; gap: clamp(1.5rem, 4vw, 3rem); }
  .cert-stats > div { display: flex; flex-direction: column; gap: 0.25rem; }
  .cert-stats dd {
    font-family: var(--display); font-weight: 600;
    font-size: clamp(2.4rem, 4.5vw, 3.6rem); line-height: 1;
    color: var(--text-h); letter-spacing: -0.04em; direction: ltr; width: fit-content;
  }
  .cert-stats dt { color: var(--text-dim); }

  /* Filters: plain words with a sliding underline */
  .cert-filters {
    display: flex; flex-wrap: wrap; gap: 0.25rem clamp(1rem, 3vw, 2.25rem);
    padding-bottom: 1rem;
  }
  .cert-filter {
    position: relative;
    background: none; border: 0; padding: 0.4rem 0; cursor: pointer;
    font-family: var(--display); font-size: clamp(1.05rem, 1.6vw, 1.3rem); font-weight: 500;
    color: var(--text-dim); letter-spacing: -0.01em;
    transition: color 0.3s;
  }
  .cert-filter:hover, .cert-filter.is-on { color: var(--text-h); }
  .cert-filter sup { font-size: 0.62rem; margin-inline-start: 0.3rem; color: var(--accent); vertical-align: super; }
  .cert-filter-line { position: absolute; inset-inline: 0; bottom: -2px; height: 2px; background: var(--accent); }

  /* Ledger rows */
  .cert-list { list-style: none; border-top: 1px solid var(--border-strong); }
  .cert-row { border-bottom: 1px solid var(--border-strong); }
  .cert-h { margin: 0; font: inherit; }
  .cert-trigger {
    width: 100%;
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr) minmax(0, 15rem) 2.75rem;
    gap: clamp(0.75rem, 2.5vw, 2rem);
    align-items: center;
    padding: clamp(1.25rem, 2.6vw, 2rem) 0;
    background: none; border: 0; color: inherit; cursor: pointer;
    text-align: start;
  }
  .cert-date { color: var(--text-dim); transition: color 0.3s; }
  .cert-name {
    font-family: var(--display);
    font-size: clamp(1.45rem, 3.4vw, 2.9rem);
    font-weight: 600;
    line-height: 1.02;
    letter-spacing: -0.035em;
    color: var(--text-h);
    /* Condensed at rest, opens to full width on hover / when expanded */
    font-variation-settings: 'wdth' 75;
    transition: font-variation-settings 0.7s var(--ease-out), color 0.3s;
  }
  .cert-issuer { font-size: clamp(1.05rem, 1.6vw, 1.35rem); color: var(--text); line-height: 1.2; }
  .cert-toggle {
    width: 2.75rem; height: 2.75rem; border-radius: 50%;
    display: grid; place-items: center;
    border: 1px solid var(--border-strong); color: var(--text-h);
    transition: transform 0.5s var(--ease-out), background 0.3s, color 0.3s, border-color 0.3s;
  }
  .cert-trigger:hover .cert-name, .cert-row.is-open .cert-name { font-variation-settings: 'wdth' 100; }
  .cert-trigger:hover .cert-date, .cert-row.is-open .cert-date { color: var(--accent); }
  .cert-trigger:hover .cert-toggle { border-color: var(--text-h); }
  .cert-row.is-open .cert-toggle { transform: rotate(45deg); background: var(--accent); color: var(--on-accent); border-color: transparent; }
  .cert-trigger:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }

  /* Expanding panel (0fr -> 1fr keeps height animation in CSS) */
  .cert-panel {
    display: grid; grid-template-rows: 0fr;
    transition: grid-template-rows 0.6s var(--ease-out);
  }
  .cert-row.is-open .cert-panel { grid-template-rows: 1fr; }
  .cert-panel-clip { overflow: hidden; min-height: 0; }
  .cert-panel-body {
    display: grid;
    grid-template-columns: 7.5rem minmax(0, 1fr) minmax(0, 15rem) 2.75rem;
    gap: clamp(0.75rem, 2.5vw, 2rem);
    padding-bottom: clamp(1.5rem, 3vw, 2.5rem);
    opacity: 0; transform: translateY(-8px);
    transition: opacity 0.4s, transform 0.6s var(--ease-out);
  }
  .cert-row.is-open .cert-panel-body { opacity: 1; transform: none; transition-delay: 0.12s; }
  .cert-detail { grid-column: 2; display: flex; flex-direction: column; gap: 1.25rem; }
  .cert-desc { color: var(--text); line-height: 1.75; max-width: 56ch; font-size: var(--text-base); }
  .cert-skills { display: flex; flex-direction: column; gap: 0.45rem; text-transform: none; letter-spacing: 0; }
  .cert-k, .cert-meta dt {
    font-family: var(--mono); font-size: var(--text-xs); color: var(--text-dim);
    text-transform: uppercase; letter-spacing: 0.12em;
  }
  .cert-skill-list { color: var(--text-h); font-size: 0.85rem; line-height: 1.8; }
  .cert-skill-list i { color: var(--accent); font-style: normal; }
  .cert-meta { grid-column: 3 / 5; display: flex; flex-direction: column; gap: 1.25rem; }
  .cert-meta dl { display: flex; flex-direction: column; }
  .cert-meta dl > div {
    display: flex; justify-content: space-between; align-items: baseline; gap: 1rem;
    padding: 0.55rem 0; border-top: 1px solid var(--border);
  }
  .cert-meta dd { color: var(--text-h); font-size: 0.9rem; text-align: end; }
  .cert-id { font-family: var(--mono); font-size: 0.8rem !important; direction: ltr; unicode-bidi: isolate; }
  .cert-link {
    display: inline-flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    padding: 0.85rem 1.2rem; border-radius: var(--radius-pill);
    border: 1px solid var(--border-strong); color: var(--text-h);
    font-weight: 500; text-decoration: none;
    transition: background 0.3s, color 0.3s, border-color 0.3s;
  }
  .cert-link svg { transition: transform 0.4s var(--ease-out); }
  .cert-link:hover { background: var(--accent); color: var(--on-accent); border-color: transparent; }
  .cert-link:hover svg { transform: translate(2px, -2px); }
  [dir="rtl"] .cert-link svg { transform: scaleX(-1); }
  [dir="rtl"] .cert-link:hover svg { transform: scaleX(-1) translate(2px, -2px); }

  /* Titles, issuers and skills are English: lay them out LTR but keep them
     aligned to the RTL start edge so slashes and "&" stay in place */
  [dir="rtl"] .cert-name, [dir="rtl"] .cert-issuer, [dir="rtl"] .cert-skill-list { direction: ltr; text-align: right; }
  :lang(ur) .cert-title { line-height: 1.6; }
  :lang(ur) .cert-desc, :lang(ur) .cert-sub { line-height: 2.1; }
  :lang(ur) .cert-filter { line-height: 2; }

  @media (prefers-reduced-motion: reduce) {
    .cert-name, .cert-panel, .cert-panel-body { transition: none; }
  }

  @media (max-width: 900px) {
    .cert-head { grid-template-columns: 1fr; align-items: start; }
    .cert-trigger {
      grid-template-columns: minmax(0, 1fr) 2.5rem;
      grid-template-areas: "date toggle" "name toggle" "issuer toggle";
      row-gap: 0.4rem;
    }
    .cert-date { grid-area: date; }
    .cert-name { grid-area: name; font-variation-settings: 'wdth' 85; }
    .cert-issuer { grid-area: issuer; }
    .cert-toggle { grid-area: toggle; width: 2.5rem; height: 2.5rem; align-self: center; }
    .cert-panel-body { grid-template-columns: 1fr; gap: 1.5rem; }
    .cert-detail, .cert-meta { grid-column: 1; }
  }
`;
