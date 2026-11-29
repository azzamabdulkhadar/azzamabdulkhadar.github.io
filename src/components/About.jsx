import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import ScrollRevealText from './fx/ScrollRevealText';
import { EASE_OUT, accentLast } from '../lib/motion';

const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.9, ease: EASE_OUT, delay },
});

export default function About() {
  const { t } = useTranslation();

  const disciplines = [
    { title: t('about.highlights.frontend'), desc: t('about.highlights.frontendDesc') },
    { title: t('about.highlights.backend'), desc: t('about.highlights.backendDesc') },
    { title: t('about.highlights.database'), desc: t('about.highlights.databaseDesc') },
    { title: t('about.highlights.mobileDev'), desc: t('about.highlights.mobileDevDesc') },
    { title: t('about.highlights.versionControl'), desc: t('about.highlights.versionControlDesc') },
  ];

  const companyLink = (href, label) => (
    <a href={href} target="_blank" rel="noreferrer" className="about-company">{label}</a>
  );

  return (
    <section id="about" className="about">
      <div className="about-inner">
        <header className="about-head">
          <SectionLabel index={1}>{t('about.label')}</SectionLabel>
          <SplitText as="h2" className="about-title" text={accentLast(t('about.heading'))} by="chars" />
        </header>

        {/* Manifesto: words light up as you read down the page */}
        <ScrollRevealText className="about-manifesto" text={t('about.para1')} />

        {/* Now / before */}
        <div className="about-story">
          <motion.div className="about-story-item" {...reveal(0)}>
            <span className="t-mono about-story-k"><i className="about-live" />{t('about.now')}</span>
            <p>{t('about.para2_prefix')}{companyLink('https://atmez.ai/', t('about.para2_company'))}{t('about.para2_suffix')}</p>
          </motion.div>
          <motion.div className="about-story-item" {...reveal(0.12)}>
            <span className="t-mono about-story-k">{t('about.before')}</span>
            <p>{t('about.para3_prefix')}{companyLink('https://zenexistech.com/', t('about.para3_company'))}{t('about.para3_suffix')}</p>
          </motion.div>
        </div>

        {/* Disciplines */}
        <div className="about-sub t-mono">{t('about.whatIDo')}</div>
        <ol className="about-list">
          {disciplines.map(({ title, desc }, i) => (
            <motion.li key={title} className="about-row" {...reveal(i * 0.06)}>
              <span className="about-row-i t-mono">{String(i + 1).padStart(2, '0')}</span>
              <span className="about-row-t">{title}</span>
              <span className="about-row-d">{desc}</span>
              <ArrowUpRight className="about-row-a" size={22} aria-hidden="true" />
            </motion.li>
          ))}
        </ol>
      </div>
      <style>{aboutStyles}</style>
    </section>
  );
}

const aboutStyles = `
  .about {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .about-inner { max-width: var(--container); margin: 0 auto; }
  .about-head { margin-bottom: clamp(2.5rem, 7vw, 6rem); }
  .about-title {
    display: block;
    font-size: var(--fs-display);
    max-width: 14ch;
    font-variation-settings: 'wdth' 85;
  }
  .about-title .t-serif { color: var(--accent); }

  .about-manifesto {
    font-family: var(--display);
    font-size: clamp(1.55rem, 3.6vw, 3.25rem);
    line-height: 1.18;
    letter-spacing: -0.025em;
    color: var(--text-h);
    max-width: 30ch;
    margin-inline-start: auto;
    margin-bottom: clamp(3rem, 8vw, 7rem);
  }

  .about-story {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: clamp(1.5rem, 5vw, 5rem);
    margin-bottom: clamp(3rem, 8vw, 7rem);
  }
  .about-story-item { border-top: 1px solid var(--border-strong); padding-top: 1.25rem; }
  .about-story-k {
    display: inline-flex; align-items: center; gap: 0.5rem;
    color: var(--text-dim); margin-bottom: 1rem;
  }
  .about-live {
    width: 7px; height: 7px; border-radius: 50%;
    background: #22c55e; box-shadow: 0 0 0 0 rgba(34,197,94,0.6);
    animation: about-pulse 2s infinite;
  }
  @keyframes about-pulse {
    70% { box-shadow: 0 0 0 8px rgba(34,197,94,0); }
    100% { box-shadow: 0 0 0 0 rgba(34,197,94,0); }
  }
  .about-story-item p { font-size: var(--text-lg); line-height: 1.65; color: var(--text); }
  .about-company {
    color: var(--text-h);
    background: linear-gradient(var(--accent), var(--accent)) 0 100% / 100% 1px no-repeat;
    transition: background-size 0.45s var(--ease-out), color 0.3s;
    padding: 0 0.1em;
  }
  .about-company:hover { background-size: 100% 100%; color: var(--on-accent); }

  .about-sub {
    color: var(--text-dim);
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--border-strong);
  }

  /* Stats: one ruled row, no boxes */
  .about-stats {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    margin-bottom: clamp(3rem, 8vw, 7rem);
  }
  .about-stat {
    padding: clamp(1.25rem, 3vw, 2.25rem) clamp(0.75rem, 2vw, 1.5rem) 0;
    border-inline-start: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 0.6rem;
  }
  .about-stat:first-child { border-inline-start: 0; padding-inline-start: 0; }
  .about-stat-n {
    font-family: var(--display);
    font-size: clamp(3rem, 8vw, 7rem);
    font-weight: 600;
    line-height: 0.9;
    letter-spacing: -0.05em;
    color: var(--text-h);
    transition: color 0.3s;
  }
  .about-stat:hover .about-stat-n {
    font-family: var(--serif);
    font-style: italic;
    font-weight: 400;
    letter-spacing: -0.02em;
    color: var(--accent);
  }
  .about-stat-l { color: var(--text); }

  /* Disciplines: indexed rows, colour floods up on hover */
  .about-list { list-style: none; }
  .about-row {
    position: relative;
    display: grid;
    grid-template-columns: 4rem minmax(0, 1.1fr) minmax(0, 1fr) 2rem;
    align-items: center;
    gap: 1.5rem;
    padding: clamp(1.1rem, 2.6vw, 1.9rem) 0.5rem;
    border-bottom: 1px solid var(--border);
    isolation: isolate;
    overflow: hidden;
  }
  .about-row::before {
    content: '';
    position: absolute; inset: 0;
    background: var(--accent);
    transform: scaleY(0);
    transform-origin: bottom;
    transition: transform 0.55s var(--ease-out);
    z-index: -1;
  }
  .about-row-i { color: var(--text-dim); transition: color 0.3s; }
  .about-row-t {
    font-family: var(--display);
    font-size: var(--h3);
    font-weight: 600;
    letter-spacing: -0.03em;
    color: var(--text-h);
    transition: transform 0.55s var(--ease-out), color 0.3s;
  }
  .about-row-d { font-size: var(--text-sm); color: var(--text); font-family: var(--mono); transition: color 0.3s; }
  .about-row-a { color: var(--text-dim); transition: transform 0.55s var(--ease-out), color 0.3s; }

  @media (hover: hover) {
    .about-row:hover::before { transform: scaleY(1); }
    .about-row:hover .about-row-t { transform: translateX(0.6rem); color: var(--on-accent); }
    .about-row:hover .about-row-i,
    .about-row:hover .about-row-d,
    .about-row:hover .about-row-a { color: var(--on-accent); }
    .about-row:hover .about-row-a { transform: rotate(45deg); }
  }

  /* Numbers keep their LTR order ("10+") inside RTL pages */
  .about-stat-n { direction: ltr; unicode-bidi: isolate; text-align: start; }
  [dir="rtl"] .about-stat-n { text-align: end; }
  [dir="rtl"] .about-row-a { transform: scaleX(-1); }
  @media (hover: hover) {
    [dir="rtl"] .about-row:hover .about-row-a { transform: scaleX(-1) rotate(45deg); }
    [dir="rtl"] .about-row:hover .about-row-t { transform: translateX(-0.6rem); }
  }
  /* Nastaliq has tall ascenders and deep descenders */
  :lang(ur) .about-title { line-height: 1.5; }
  :lang(ur) .about-manifesto { line-height: 2; font-size: clamp(1.35rem, 2.8vw, 2.5rem); }
  :lang(ur) .about-story-item p { line-height: 2.1; }
  :lang(ur) .about-row-t { line-height: 1.7; }

  @media (max-width: 900px) {
    .about-story { grid-template-columns: 1fr; }
    .about-stats { grid-template-columns: 1fr 1fr; }
    .about-stat:nth-child(3) { border-inline-start: 0; padding-inline-start: 0; }
    .about-stat:nth-child(n+3) { border-top: 1px solid var(--border); margin-top: 1.25rem; }
    .about-row { grid-template-columns: 2.5rem 1fr 1.5rem; row-gap: 0.4rem; }
    .about-row-d { grid-column: 2 / 3; grid-row: 2; }
    .about-row-a { grid-row: 1; grid-column: 3; }
  }
  @media (max-width: 480px) {
    .about-stat-n { font-size: clamp(2.6rem, 14vw, 3.4rem); }
  }
`;
