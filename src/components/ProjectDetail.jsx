import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useState, useEffect, useCallback, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SplitText from './fx/SplitText';
import usePagePeel from './fx/usePagePeel';
import { accentLast } from '../lib/motion';

export default function ProjectDetail({ project, onClose }) {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const images = project?.images || [];
  const { t } = useTranslation();
  const timerRef = useRef(null);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  const isMobileApp = project?.type === 'mobile';
  const reduce = useReducedMotion();
  const { overlayRef, sheetRef, pageRef, flapWrapRef, flapRef, bandRef, requestClose, handleProps } =
    usePagePeel({ onClose, reduce });

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setDirection(1);
      setCurrent(c => (c + 1) % images.length);
    }, 5000);
  }, [images.length]);

  const next = useCallback(() => {
    setDirection(1);
    setCurrent(c => (c + 1) % images.length);
    resetTimer();
  }, [images.length, resetTimer]);

  const prev = useCallback(() => {
    setDirection(-1);
    setCurrent(c => (c - 1 + images.length) % images.length);
    resetTimer();
  }, [images.length, resetTimer]);

  const goTo = useCallback((index) => {
    setDirection(index > current ? 1 : -1);
    setCurrent(index);
    resetTimer();
  }, [current, resetTimer]);

  // Swipe on the image only. Taps on the arrows/bars are ignored here (they have
  // their own click), and each gesture starts fresh so an old end position can't
  // turn a tap into a second, phantom swipe.
  const handleTouchStart = (e) => {
    if (e.target.closest('button')) { touchStartX.current = null; return; }
    const t0 = e.touches[0];
    touchStartX.current = t0.clientX;
    touchEndX.current = t0.clientY; // reused: start Y, to tell swipes from scrolls
  };

  const handleTouchMove = () => {};

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const t1 = e.changedTouches[0];
    const dx = touchStartX.current - t1.clientX;
    const dy = touchEndX.current - t1.clientY;
    touchStartX.current = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx > 0) next();
      else prev();
    }
  };

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') requestClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [requestClose, next, prev]);

  // Auto-advance carousel
  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [resetTimer]);

  // No reset effect needed: Projects mounts a fresh ProjectDetail per open.

  if (!project) return null;

  const slideVariants = {
    enter: (dir) => ({
      x: dir > 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir) => ({
      x: dir > 0 ? '-100%' : '100%',
      opacity: 0,
    }),
  };

  const title = t(`${project.i18nKey}.title`);
  const highlights = t(`${project.i18nKey}.highlights`, { returnObjects: true });
  const coreFeatures = t(`${project.i18nKey}.coreFeatures`, { returnObjects: true });
  const pad = (n) => String(n).padStart(2, '0');

  return (
    <AnimatePresence>
      <motion.div
        ref={overlayRef}
        initial={reduce ? { opacity: 0 } : false}
        animate={reduce ? { opacity: 1 } : undefined}
        onClick={requestClose}
        className="pd-overlay"
      >
        <div
          ref={sheetRef}
          className="pd-sheet"
          onClick={e => e.stopPropagation()}
          style={{ '--pd-tint': project.color || 'var(--accent)' }}
        >
        <div
          ref={pageRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`pd ${isMobileApp ? 'pd--mobile' : 'pd--web'}`}
        >
          <button onClick={requestClose} aria-label="Close" className="pd-close" data-cursor="">
            <X size={18} />
          </button>

          {/* Left: screenshots */}
          <div
            className="pd-stage"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div className="pd-track">
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                <motion.img
                  key={current}
                  src={images[current]}
                  alt={`${title} screenshot ${current + 1}`}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="pd-img"
                  draggable={false}
                />
              </AnimatePresence>
            </div>

            {images.length > 1 && (
              <div className="pd-controls">
                <span className="pd-count t-mono">
                  <b>{pad(current + 1)}</b> / {pad(images.length)}
                </span>
                <div className="pd-bars">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => goTo(i)}
                      aria-label={`Go to image ${i + 1}`}
                      aria-current={i === current}
                      className={`pd-bar ${i === current ? 'is-on' : ''}`}
                    />
                  ))}
                </div>
                <div className="pd-arrows">
                  <button onClick={prev} aria-label="Previous image" className="pd-arrow">
                    <ChevronLeft size={18} />
                  </button>
                  <button onClick={next} aria-label="Next image" className="pd-arrow">
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: details */}
          <div className="pd-info" data-lenis-prevent>
            <span className="pd-meta t-mono">
              <span>{isMobileApp ? 'Mobile' : 'Web'}</span>
              <span aria-hidden="true">·</span>
              <span>{t(`${project.i18nKey}.date`)}</span>
            </span>
            <SplitText as="h2" className="pd-title" dir="ltr" text={accentLast(title)} by="words" />

            <p className="pd-desc">{t(`${project.i18nKey}.description`)}</p>

            {Array.isArray(highlights) && highlights.length > 0 && (
              <section className="pd-block">
                <h3 className="pd-label t-mono">{t('projects.keyHighlights')}</h3>
                <ol className="pd-list">
                  {highlights.map((h, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 + i * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <span className="pd-n t-mono">{pad(i + 1)}</span>
                      <span>{h}</span>
                    </motion.li>
                  ))}
                </ol>
              </section>
            )}

            {Array.isArray(coreFeatures) && coreFeatures.length > 0 && (
              <section className="pd-block">
                <h3 className="pd-label t-mono">{t('projects.coreFeatures')}</h3>
                <ul className="pd-features">
                  {coreFeatures.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </section>
            )}

            <section className="pd-block">
              <h3 className="pd-label t-mono">{t('projects.technologiesUsed')}</h3>
              <p className="pd-stack t-mono">
                {project.stack.map((tech, i) => (
                  <span key={tech}>{i > 0 && <i aria-hidden="true"> / </i>}{tech}</span>
                ))}
              </p>
            </section>

            {((Array.isArray(project.stores) && project.stores.length > 0) || project.github) && (
              <div className="pd-links">
                {Array.isArray(project.stores) && project.stores.map(s => (
                  <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="pd-link">
                    {s.label} <ArrowUpRight size={16} />
                  </a>
                ))}
                {project.github && (
                  <a href={project.github} target="_blank" rel="noreferrer" className="pd-link">
                    GitHub <ArrowUpRight size={16} />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

          {/* Back of the page while it is peeled (see usePagePeel) */}
          <div ref={flapWrapRef} className="pd-flapwrap" aria-hidden="true">
            <div ref={flapRef} className="pd-flap"><div ref={bandRef} className="pd-flap-band" /></div>
          </div>
          {!reduce && (
            <button
              type="button"
              className="pd-peel"
              aria-hidden="true"
              tabIndex={-1}
              title={t('projects.peelHint')}
              {...handleProps}
            />
          )}
        </div>
      </motion.div>

      <style>{pdStyles}</style>
    </AnimatePresence>
  );
}

const pdStyles = `
  .pd-overlay {
    position: fixed; inset: 0; z-index: 9999;
    background: color-mix(in srgb, var(--bg) 72%, transparent);
    backdrop-filter: blur(14px) saturate(1.1);
    -webkit-backdrop-filter: blur(14px) saturate(1.1);
    display: flex; align-items: center; justify-content: center;
    padding: clamp(0.5rem, 2.5vw, 2rem);
  }
  .pd-sheet {
    position: relative;
    width: 100%; max-width: var(--container);
    height: 86vh; height: 86dvh;
    border-radius: var(--radius-lg);
    box-shadow: 0 40px 120px -30px rgba(0,0,0,0.55);
    /* Back of the paper, used by the peel flap */
    --pf-base: color-mix(in srgb, var(--bg-secondary) 82%, var(--text-h));
    --pf-hi: color-mix(in srgb, var(--bg-secondary) 45%, #fff);
    --pf-deep: color-mix(in srgb, var(--bg-secondary) 66%, #000);
    --pf-crease: color-mix(in srgb, var(--bg-secondary) 55%, #000);
  }
  /* While peeling, the rectangular shadow would outline the missing corner */
  .pd-sheet.is-peeling { box-shadow: none; }
  .pd {
    position: relative;
    width: 100%; height: 100%;
    display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
    background: var(--bg-secondary);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }

  .pd-flapwrap { position: absolute; inset: 0; pointer-events: none; z-index: 6; display: none; }
  .pd-flap {
    position: absolute; left: -100%; top: -100%; width: 300%; height: 300%;
    background: var(--pf-base); overflow: hidden;
  }
  .pd-flap-band { position: absolute; left: 0; top: 0; transform-origin: 50% 0; }
  .pd-peel {
    position: absolute; right: 0; bottom: 0; z-index: 7;
    width: 72px; height: 72px; padding: 0;
    background: transparent; border: 0;
    cursor: grab; touch-action: none;
    border-bottom-right-radius: var(--radius-lg);
  }
  .pd-peel:active { cursor: grabbing; }
  .pd-close {
    position: absolute; top: 1rem; inset-inline-end: 1rem; z-index: 5;
    width: 42px; height: 42px; border-radius: 50%;
    display: grid; place-items: center;
    background: var(--bg-secondary); color: var(--text-h);
    border: 1px solid var(--border-strong);
    transition: transform 0.4s var(--ease-out), background 0.25s, color 0.25s;
  }
  .pd-close:hover { transform: rotate(90deg); background: var(--accent); color: var(--on-accent); border-color: transparent; }

  /* Stage */
  .pd-stage {
    position: relative; overflow: hidden;
    /* Horizontal swipes belong to the carousel, not to the browser's back gesture */
    touch-action: pan-y;
    overscroll-behavior-x: contain;
    background:
      radial-gradient(120% 80% at 30% 20%, color-mix(in srgb, var(--pd-tint) 22%, transparent), transparent 60%),
      var(--bg-card);
    border-inline-end: 1px solid var(--border);
  }
  .pd-track { position: absolute; inset: 0 0 64px; display: grid; place-items: center; overflow: hidden; }
  .pd-img { position: absolute; object-fit: contain; }
  .pd--web .pd-img {
    width: 88%; max-height: 80%;
    border-radius: var(--radius-md);
    box-shadow: 0 30px 70px -25px rgba(0,0,0,0.5);
  }
  .pd--mobile .pd-img {
    height: 86%; max-width: 60%;
    border-radius: 22px;
    box-shadow: 0 30px 70px -25px rgba(0,0,0,0.55);
  }
  .pd-controls {
    position: absolute; inset: auto 0 0 0; height: 64px;
    display: flex; align-items: center; gap: 1.25rem;
    padding: 0 1.25rem;
    border-top: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg-card) 80%, transparent);
  }
  .pd-count { color: var(--text-dim); font-size: var(--text-xs); direction: ltr; }
  .pd-count b { color: var(--text-h); font-weight: 600; }
  .pd-bars { flex: 1; display: flex; gap: 6px; }
  .pd-bar {
    flex: 1; height: 3px; border-radius: 2px;
    background: var(--border-strong);
    position: relative; overflow: hidden; padding: 0;
    border: 0; cursor: pointer;
    transition: background 0.3s;
  }
  .pd-bar:hover { background: var(--text-dim); }
  .pd-bar::before { content: ''; position: absolute; inset: -10px 0; }
  .pd-bar.is-on { background: var(--accent); }
  /* The global touch rule gives every button a 44px min-height, which turned the
     3px progress bars into big blocks on phones; ::before already widens the hit area. */
  .pd-bar { min-height: 0; }
  .pd-arrows { display: flex; gap: 0.5rem; }
  .pd-arrow {
    width: 38px; height: 38px; border-radius: 50%;
    display: grid; place-items: center;
    color: var(--text-h); background: transparent;
    border: 1px solid var(--border-strong); cursor: pointer;
    transition: background 0.25s, color 0.25s, border-color 0.25s;
  }
  .pd-arrow:hover { background: var(--text-h); color: var(--bg); border-color: transparent; }

  /* Info */
  .pd-info {
    overflow-y: auto; overscroll-behavior: contain;
    padding: clamp(1.5rem, 3.5vw, 3rem);
    padding-inline-end: clamp(1.5rem, 4vw, 3.5rem);
  }
  .pd-info::-webkit-scrollbar { width: 6px; }
  .pd-info::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }
  .pd-meta { display: flex; gap: 0.6rem; color: var(--accent); margin-bottom: 1rem; }
  .pd-title {
    display: block;
    font-size: clamp(2rem, 4vw, 3.6rem);
    line-height: 0.98;
    letter-spacing: -0.035em;
    font-variation-settings: 'wdth' 88;
    padding-inline-end: 3rem;
    margin-bottom: 1.5rem;
  }
  .pd-title .t-serif { color: var(--accent); }
  .pd-desc { color: var(--text); line-height: 1.75; font-size: var(--text-base); max-width: 58ch; }

  .pd-block { margin-top: 2.25rem; }
  .pd-label {
    display: flex; align-items: center; gap: 0.75rem;
    color: var(--text-dim); font-size: var(--text-xs); font-weight: 500;
    margin-bottom: 0.9rem;
  }
  .pd-label::after { content: ''; flex: 1; height: 1px; background: var(--border); }
  .pd-list { list-style: none; }
  .pd-list li {
    display: grid; grid-template-columns: 2.25rem 1fr; gap: 0.5rem;
    padding: 0.85rem 0;
    border-bottom: 1px solid var(--border);
    color: var(--text-h); line-height: 1.55; font-size: 0.95rem;
  }
  .pd-n { color: var(--accent); font-size: var(--text-xs); padding-top: 0.2rem; }
  .pd-features {
    list-style: none;
    display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 0.55rem 1.5rem;
  }
  .pd-features li {
    position: relative; padding-inline-start: 1rem;
    color: var(--text); font-size: 0.9rem; line-height: 1.5;
  }
  .pd-features li::before {
    content: ''; position: absolute; inset-inline-start: 0; top: 0.6em;
    width: 5px; height: 5px; border-radius: 50%; background: var(--pd-tint);
  }
  .pd-stack { color: var(--text-h); font-size: 0.82rem; line-height: 1.9; text-transform: none; letter-spacing: 0; }
  .pd-stack i { color: var(--text-dim); font-style: normal; }
  .pd-links { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 2.25rem; }
  .pd-link {
    display: inline-flex; align-items: center; gap: 0.45rem;
    padding: 0.7rem 1.2rem; border-radius: var(--radius-pill);
    border: 1px solid var(--border-strong); color: var(--text-h);
    font-weight: 500; font-size: 0.9rem; text-decoration: none;
    transition: background 0.25s, color 0.25s, border-color 0.25s;
  }
  .pd-link:hover { background: var(--accent); color: var(--on-accent); border-color: transparent; }

  /* RTL: keep the English layout (carousel left, content right); only the content column reads right-to-left */
  [dir="rtl"] .pd { direction: ltr; }
  [dir="rtl"] .pd-info {
    direction: rtl;
    padding-left: clamp(1.5rem, 3.5vw, 3rem);
    padding-right: clamp(1.5rem, 4vw, 3.5rem);
  }
  [dir="rtl"] .pd-title { text-align: right; padding-left: 0; padding-right: 3rem; }
  :lang(ur) .pd-desc, :lang(ur) .pd-list li, :lang(ur) .pd-features li { line-height: 2.1; }

  @media (max-width: 820px) {
    .pd-sheet { height: 94dvh; }
    .pd { grid-template-columns: 1fr; grid-template-rows: 300px minmax(0, 1fr); }
    .pd-peel { width: 64px; height: 64px; }
    .pd-stage { border-inline-end: 0; border-bottom: 1px solid var(--border); }
    .pd--mobile .pd-img { height: 92%; max-width: 70%; border-radius: 16px; }
    .pd--web .pd-img { width: 94%; max-height: 94%; }
    .pd-track { inset: 0 0 56px; }
    .pd-controls { height: 56px; }
    .pd-title { font-size: clamp(1.8rem, 8vw, 2.6rem); }
  }
  @media (max-width: 480px) {
    /* Bigger image area on phones: phone screenshots are tall, web ones are wide */
    .pd--mobile { grid-template-rows: min(58dvh, 480px) minmax(0, 1fr); }
    .pd--web { grid-template-rows: min(36dvh, 300px) minmax(0, 1fr); }
    .pd--web .pd-img { width: 96%; border-radius: 10px; }
    .pd-controls { gap: 0.75rem; padding: 0 0.9rem; }
  }
`;
