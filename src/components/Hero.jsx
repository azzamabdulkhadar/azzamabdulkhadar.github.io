import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useVelocity, useSpring, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../ThemeContext';
import ProximityText from './fx/ProximityText';
import SplitText from './fx/SplitText';
import ScrambleText from './fx/ScrambleText';
import Magnetic from './fx/Magnetic';
import RollText from './fx/RollText';
import { EASE_OUT, scrollToId } from '../lib/motion';
import { SITE_YEAR } from '../lib/year';

const HeroScene = lazy(() => import('./hero/HeroScene'));

const STACK = ['MongoDB', 'Express', 'React', 'Node.js', 'Flutter', 'Dart', 'MySQL', 'REST APIs', 'Next.js', 'PostgreSQL', 'Redis', 'Tailwind'];

function canRender3D() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.innerWidth < 768) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function useLocalTime() {
  const fmt = () => new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata',
  }).format(new Date());
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setTime(fmt()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/* Vertical "slot machine" word swap */
function RotatingWords({ words, index }) {
  const reduce = useReducedMotion();
  const i = words.length ? index % words.length : 0;
  return (
    <span className="hero-rotator" data-rotating-word={words[i]}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={i}
          className="hero-rotator-word"
          initial={reduce ? { opacity: 0 } : { y: '100%', opacity: 0, rotateX: -70 }}
          animate={{ y: '0%', opacity: 1, rotateX: 0 }}
          exit={reduce ? { opacity: 0 } : { y: '-100%', opacity: 0, rotateX: 70 }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* Endless stack ticker that skews with scroll velocity */
function StackMarquee() {
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 300 });
  const skew = useTransform(smooth, [-2000, 0, 2000], [8, 0, -8], { clamp: true });
  const row = [...STACK, ...STACK];
  return (
    <motion.div className="hero-marquee" style={{ skewX: skew }} aria-hidden="true">
      <div className="hero-marquee-track">
        {row.map((s, i) => (
          <span key={i} className="hero-marquee-item">
            <span className={i % 2 ? 't-outline' : ''}>{s}</span>
            <span className="hero-marquee-star">✦</span>
          </span>
        ))}
      </div>
    </motion.div>
  );
}

export default function Hero() {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const sectionRef = useRef(null);
  const [use3D] = useState(canRender3D);
  const time = useLocalTime();
  const rotating = t('hero.rotating', { returnObjects: true });
  const words = Array.isArray(rotating) ? rotating : [];

  // One clock drives both the rotating line and the particle shape, so the
  // figure always matches the words (web app -> browser, mobile -> phone...)
  const [wordIndex, setWordIndex] = useState(0);
  useEffect(() => {
    if (!words.length) return;
    const id = setInterval(() => setWordIndex(n => (n + 1) % words.length), 3600);
    return () => clearInterval(id);
  }, [words.length]);

  // Parallax: the headline drifts up and fades as the hero scrolls out
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const nameY = useTransform(scrollYProgress, [0, 1], ['0%', '-35%']);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const fadeUp = (delay) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EASE_OUT, delay },
  });

  return (
    <section ref={sectionRef} className="hero" id="top">
      {/* Background */}
      <div className="hero-bg">
        {use3D ? (
          <Suspense fallback={<div className="hero-orbs" />}>
            <HeroScene theme={theme} hostRef={sectionRef} shape={wordIndex} />
          </Suspense>
        ) : (
          <div className="hero-orbs">
            <span /><span /><span />
          </div>
        )}
      </div>
      <div className="hero-vignette" aria-hidden="true" />

      <div className="hero-inner">
        {/* Meta row */}
        <motion.div className="hero-meta" {...fadeUp(0.1)}>
          <div className="hero-meta-item">
            <span className="hero-dot" />
            <ScrambleText text={t('hero.available')} />
          </div>
          <div className="hero-meta-item hero-meta-hide-sm">
            <span className="hero-meta-k">{t('hero.basedIn')}</span>
            <span>Hyderabad, IN</span>
          </div>
          <div className="hero-meta-item hero-meta-hide-md">
            <span className="hero-meta-k">{t('hero.localTime')}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{time} IST</span>
          </div>
          <div className="hero-meta-item hero-meta-right">
            <span className="hero-meta-k">Portfolio</span>
            <span>©{SITE_YEAR}</span>
          </div>
        </motion.div>

        {/* Name */}
        {/* The name is Latin in every language: keep the English layout (LTR,
            left side) so it never overlaps the 3D figure on RTL pages. */}
        <motion.h1 className="hero-name" dir="ltr" style={{ y: nameY, opacity: fade }}>
          <span className="hero-name-line">
            <ProximityText text="Azzam" delay={0.25} />
            <motion.sup className="hero-name-sup" dir="auto" {...fadeUp(1.1)}>
              <ScrambleText text={`(${t('hero.roleTag1')}`} delay={1100} />
              <ScrambleText text={`& ${t('hero.roleTag2')})`} delay={1350} />
            </motion.sup>
          </span>
          <span className="hero-name-line hero-name-line-2">
            <SplitText text="*Abdul*" trigger="mount" delay={0.55} by="chars" className="hero-name-serif" />
            {' '}
            <ProximityText text="Khadar" delay={0.7} />
          </span>
        </motion.h1>

        {/* Bottom row */}
        <div className="hero-bottom">
          <motion.div className="hero-role" {...fadeUp(1.0)}>
            <span className="t-mono hero-role-k">{t('hero.iBuild')}</span>
            <RotatingWords words={words} index={wordIndex} />
          </motion.div>

          <motion.div className="hero-copy" {...fadeUp(1.15)}>
            <p className="hero-desc">{t('hero.description')}</p>
            <p className="hero-note t-mono">{t('hero.performanceNote')}</p>
          </motion.div>

          <motion.div className="hero-cta" {...fadeUp(1.3)}>
            <Magnetic strength={0.4}>
              <button className="hero-cta-orb" onClick={() => scrollToId('projects')} data-cursor="Work">
                <span className="hero-cta-orb-fill" />
                <span className="hero-cta-orb-text">{t('hero.viewProjects')}</span>
                <ArrowDownRight size={20} className="hero-cta-orb-icon" />
              </button>
            </Magnetic>
            <div className="hero-cta-links">
              <a className="hero-link roll-host" href="/azzamResume/Azzam_Resume.pdf" download="Azzam_Resume.pdf">
                <RollText>{t('hero.downloadResume')}</RollText>
                <Download size={15} />
              </a>
              <button className="hero-link roll-host" onClick={() => scrollToId('contact')}>
                <RollText>{t('hero.contactMe')}</RollText>
                <ArrowUpRight size={15} />
              </button>
              <div className="hero-socials">
                <a href="https://github.com/azzamabdulkhadar" target="_blank" rel="noreferrer">GitHub</a>
                <span>/</span>
                <a href="https://linkedin.com/in/azzamabdulkhadar" target="_blank" rel="noreferrer">LinkedIn</a>
                <span>/</span>
                <a href="mailto:azzamcse@gmail.com">Email</a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <StackMarquee />

      <button className="hero-scroll" onClick={() => scrollToId('about')} aria-label={t('hero.scroll')}>
        <span className="t-mono">{t('hero.scroll')}</span>
        <span className="hero-scroll-line"><span /></span>
      </button>

      <style>{heroStyles}</style>
    </section>
  );
}

const heroStyles = `
  .hero {
    position: relative;
    min-height: 100svh;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    overflow: hidden;
    isolation: isolate;
    padding: clamp(6.5rem, 12vh, 8rem) 0 0;
  }

  .hero-bg { position: absolute; inset: 0; z-index: -2; }
  .hero-vignette {
    position: absolute; inset: 0; z-index: -1; pointer-events: none;
    /* Left fade keeps the copy readable over the particles */
    background:
      linear-gradient(90deg, var(--bg) 0%, color-mix(in srgb, var(--bg) 75%, transparent) 38%, transparent 66%),
      radial-gradient(120% 80% at 70% 40%, transparent 40%, var(--bg) 100%),
      linear-gradient(to bottom, transparent 60%, var(--bg) 100%);
  }

  /* Static fallback for phones / reduced motion / no WebGL */
  .hero-orbs { position: absolute; inset: 0; overflow: hidden; }
  .hero-orbs span {
    position: absolute; border-radius: 50%; filter: blur(70px); opacity: 0.55;
    animation: orb-float 16s var(--ease-in-out) infinite alternate;
  }
  .hero-orbs span:nth-child(1) { width: 60vmax; height: 60vmax; left: 30%; top: -20%; background: var(--accent); opacity: 0.22; }
  .hero-orbs span:nth-child(2) { width: 45vmax; height: 45vmax; left: -15%; top: 30%; background: var(--accent-2); opacity: 0.25; animation-delay: -5s; }
  .hero-orbs span:nth-child(3) { width: 30vmax; height: 30vmax; right: -10%; bottom: -10%; background: var(--accent-3); opacity: 0.18; animation-delay: -9s; }
  @keyframes orb-float {
    from { transform: translate3d(0, 0, 0) scale(1); }
    to   { transform: translate3d(6%, 8%, 0) scale(1.15); }
  }

  .hero-inner {
    width: 100%;
    max-width: calc(var(--container) + 2 * var(--gutter));
    margin: 0 auto;
    padding: 0 var(--gutter);
    display: flex;
    flex-direction: column;
    gap: clamp(1.5rem, 4vh, 3rem);
    flex: 1;
    justify-content: space-between;
  }

  /* Meta row */
  .hero-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--border);
    font-family: var(--mono);
    font-size: var(--text-xs);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-h);
  }
  .hero-meta-item { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
  .hero-meta-k { color: var(--text-dim); }
  .hero-meta-right { justify-content: flex-end; }
  .hero-dot {
    width: 8px; height: 8px; border-radius: 50%; background: #22c55e;
    box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.6);
    animation: hero-ping 2s infinite;
  }
  @keyframes hero-ping {
    0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.55); }
    70% { box-shadow: 0 0 0 10px rgba(34, 197, 94, 0); }
    100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
  }

  /* Name */
  .hero-name {
    font-family: var(--display);
    font-size: var(--fs-mega);
    line-height: 0.86;
    letter-spacing: -0.045em;
    font-weight: 400;
    color: var(--text-h);
    margin-top: auto;
    display: flex;
    flex-direction: column;
    will-change: transform;
  }
  .hero-name-line { display: block; position: relative; white-space: nowrap; width: fit-content; }
  .hero-name-line-2 { padding-left: clamp(0rem, 9vw, 10rem); white-space: normal; }
  .hero-name-serif {
    font-family: var(--serif);
    font-style: italic;
    font-weight: 400;
    letter-spacing: -0.02em;
    color: var(--accent);
    font-size: 0.92em;
    margin-right: 0.04em;
  }
  .hero-name-sup {
    position: absolute;
    left: 100%;
    top: 0.55em;
    margin-left: 0.9rem;
    font-family: var(--mono);
    font-size: clamp(0.7rem, 1vw, 0.85rem);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--text);
    line-height: 1.5;
    display: flex;
    flex-direction: column;
    white-space: nowrap;
  }

  /* Bottom row */
  .hero-bottom {
    display: grid;
    grid-template-columns: 1.1fr 1.2fr 1fr;
    gap: clamp(1.25rem, 3vw, 3rem);
    align-items: end;
    padding-bottom: clamp(1.25rem, 3vh, 2rem);
  }
  .hero-role { display: flex; flex-direction: column; gap: 0.5rem; }
  .hero-role-k { color: var(--text-dim); }
  .hero-rotator {
    position: relative;
    display: inline-flex;
    height: 1.15em;
    overflow: hidden;
    perspective: 600px;
    font-family: var(--display);
    font-size: var(--text-xl);
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--text-h);
    line-height: 1.15;
  }
  .hero-rotator-word { display: inline-block; white-space: nowrap; transform-origin: 50% 50% -20px; }
  /* Taller masks so matras (hi/kn) and Nastaliq ascenders/descenders (ur) are not cut */
  :lang(hi) .hero-rotator, :lang(kn) .hero-rotator { height: 1.7em; line-height: 1.7; }
  :lang(ur) .hero-rotator { height: 2.3em; line-height: 2.3; }
  :lang(ur) .hero-desc { line-height: 2.1; }

  .hero-copy { display: flex; flex-direction: column; gap: 0.75rem; }
  .hero-desc { font-size: var(--text-base); line-height: 1.65; color: var(--text); max-width: 34rem; }
  .hero-note { color: var(--accent); font-size: 0.68rem; line-height: 1.5; }
  [data-theme="light"] .hero-note { color: var(--accent); }

  .hero-cta { display: flex; align-items: flex-end; justify-content: flex-end; gap: 1.5rem; }
  .hero-cta-orb {
    position: relative;
    width: clamp(7.5rem, 11vw, 9.5rem);
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid var(--border-strong);
    background: transparent;
    color: var(--text-h);
    font-family: var(--display);
    font-weight: 600;
    font-size: var(--text-sm);
    letter-spacing: -0.01em;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.4rem;
    overflow: hidden;
    cursor: pointer;
    isolation: isolate;
    transition: color 0.4s var(--ease-out), border-color 0.4s;
  }
  .hero-cta-orb-fill {
    position: absolute; inset: 0; z-index: -1; border-radius: 50%;
    background: var(--accent);
    transform: translateY(101%);
    transition: transform 0.6s var(--ease-out);
  }
  .hero-cta-orb:hover { color: var(--on-accent); border-color: var(--accent); }
  .hero-cta-orb:hover .hero-cta-orb-fill { transform: translateY(0); }
  .hero-cta-orb-icon { transition: transform 0.5s var(--ease-out); }
  .hero-cta-orb:hover .hero-cta-orb-icon { transform: rotate(-45deg); }

  .hero-cta-links { display: flex; flex-direction: column; gap: 0.65rem; align-items: flex-start; }
  .hero-link {
    display: inline-flex; align-items: center; gap: 0.5rem;
    background: none; border: none; padding: 0; cursor: pointer;
    color: var(--text-h);
    font-family: var(--font); font-size: var(--text-sm); font-weight: 500;
  }
  .hero-link svg { transition: transform 0.4s var(--ease-out); }
  .hero-link:hover svg { transform: translate(2px, -2px); color: var(--accent); }

  .hero-socials {
    display: flex; gap: 0.5rem; margin-top: 0.4rem;
    font-family: var(--mono); font-size: var(--text-xs); letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--text-dim);
  }
  .hero-socials a { color: var(--text); transition: color 0.25s; }
  .hero-socials a:hover { color: var(--accent); }

  /* Marquee */
  .hero-marquee {
    width: 100%;
    overflow: hidden;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    padding: clamp(0.6rem, 1.5vh, 1rem) 0;
    background: color-mix(in srgb, var(--bg) 55%, transparent);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
  }
  .hero-marquee-track {
    display: flex; width: max-content;
    animation: marquee 38s linear infinite;
  }
  .hero-marquee:hover .hero-marquee-track { animation-play-state: paused; }
  .hero-marquee-item {
    display: inline-flex; align-items: center; gap: clamp(1rem, 2.5vw, 2rem);
    padding-right: clamp(1rem, 2.5vw, 2rem);
    font-family: var(--display);
    font-size: clamp(1.5rem, 3.4vw, 3rem);
    font-weight: 600;
    letter-spacing: -0.03em;
    color: var(--text-h);
    white-space: nowrap;
    line-height: 1.1;
  }
  .hero-marquee-star { color: var(--accent); font-size: 0.5em; }
  @keyframes marquee { to { transform: translateX(-50%); } }
  [dir="rtl"] .hero-marquee-track { animation-direction: reverse; }

  /* Scroll cue */
  .hero-scroll {
    position: absolute;
    right: var(--gutter);
    top: 50%;
    transform: translateY(-50%) rotate(90deg);
    transform-origin: 100% 50%;
    display: flex; align-items: center; gap: 0.75rem;
    background: none; border: none; cursor: pointer; color: var(--text);
  }
  .hero-scroll-line { position: relative; width: 56px; height: 1px; background: var(--border-strong); overflow: hidden; }
  .hero-scroll-line span {
    position: absolute; inset: 0; background: var(--accent);
    animation: scroll-line 2.2s var(--ease-in-out) infinite;
  }
  @keyframes scroll-line {
    0% { transform: translateX(-100%); }
    60%, 100% { transform: translateX(100%); }
  }

  /* ── Responsive ───────────────────────────────────── */
  @media (max-width: 1100px) {
    .hero-bottom { grid-template-columns: 1fr 1fr; }
    .hero-role { grid-column: 1 / -1; }
    .hero-meta { grid-template-columns: repeat(3, 1fr); }
    .hero-meta-hide-md { display: none; }
    .hero-scroll { display: none; }
  }
  @media (max-width: 720px) {
    .hero { padding-top: 6rem; }
    .hero-meta { grid-template-columns: 1fr 1fr; }
    .hero-meta-hide-sm { display: none; }
    .hero-bottom { grid-template-columns: 1fr; }
    .hero-cta { justify-content: space-between; }
    .hero-name-line-2 { padding-left: 0; }
    /* Phones: the tag drops under "Azzam" on one line instead of floating */
    .hero-name-sup {
      position: static;
      margin-left: 0 !important;
      flex-direction: row;
      gap: 0.5em;
      margin: 0.6rem 0 0.9rem;
      font-size: 0.68rem;
      white-space: normal;
      flex-wrap: wrap;
    }
  }
`;
