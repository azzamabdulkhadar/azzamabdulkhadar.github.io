import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useMotionValueEvent, useScroll } from 'framer-motion';
import { Sun, Moon, Gamepad2, ArrowUpRight } from 'lucide-react';
import { useTheme } from '../ThemeContext';
import { useTranslation } from 'react-i18next';
import GamesModal from './games/GamesModal';
import RollText from './fx/RollText';
import Magnetic from './fx/Magnetic';
import { EASE_OUT, EASE_IN_OUT, scrollToId } from '../lib/motion';
import { SITE_YEAR } from '../lib/year';

const LANGUAGES = {
  en: { code: 'en', short: 'EN', name: 'English' },
  hi: { code: 'hi', short: 'HI', name: 'हिंदी' },
  kn: { code: 'kn', short: 'KN', name: 'ಕನ್ನಡ' },
  ur: { code: 'ur', short: 'UR', name: 'اردو' },
};

const navIds = ['about', 'skills', 'projects', 'experience', 'education', 'certificates', 'contact'];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const { scrollY } = useScroll();
  const lastScrollY = useRef(0);

  const language = (i18n.resolvedLanguage || i18n.language || 'en').slice(0, 2);
  const links = navIds.map(id => ({ id, label: t(`nav.${id}`) }));

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const prev = lastScrollY.current;
    setHidden(latest > prev && latest > 200 && !open);
    setScrolled(latest > 40);
    if (latest < 300) setActiveSection('');
    lastScrollY.current = latest;
  });

  useEffect(() => {
    const observers = [];
    navIds.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
        { rootMargin: '-40% 0px -55% 0px' },
      );
      observer.observe(el);
      observers.push(observer);
    });
    return () => observers.forEach(o => o.disconnect());
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (!languageOpen) return;
    const handler = (e) => {
      if (!e.target.closest('.nav-lang')) setLanguageOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [languageOpen]);

  // Lock page scroll and close on Escape while the mobile menu is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleNav = (id) => {
    setOpen(false);
    // let the overlay start closing before scrolling
    setTimeout(() => scrollToId(id), open ? 350 : 0);
  };

  const changeLanguage = (code) => {
    i18n.changeLanguage(code);
    setLanguageOpen(false);
  };

  return (
    <>
      <motion.header
        className={`nav ${scrolled ? 'nav-scrolled' : ''}`}
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: hidden ? -100 : 0, opacity: hidden ? 0 : 1 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
      >
        <div className="nav-inner">
          {/* Wordmark */}
          <a
            href="#top"
            className="nav-logo roll-host"
            onClick={(e) => { e.preventDefault(); setOpen(false); scrollToId('top'); }}
            aria-label="Azzam Abdul Khadar, back to top"
          >
            <span className="nav-logo-mark" aria-hidden="true">
              <img src="/azzamIcon-96.png" alt="" width="48" height="48" decoding="async" />
            </span>
            <span className="nav-logo-roll">
              <span className="nav-logo-roll-inner">
                <span className="nav-logo-stack">
                  <span className="nav-logo-word">
                    Azzam
                    <sup>©{String(SITE_YEAR).slice(2)}</sup>
                  </span>
                  <span className="nav-logo-sub">Abdul Khadar</span>
                </span>
                <span className="nav-logo-stack nav-logo-copy" aria-hidden="true">
                  <span className="nav-logo-word">
                    Azzam
                    <sup>©{String(SITE_YEAR).slice(2)}</sup>
                  </span>
                  <span className="nav-logo-sub">Abdul Khadar</span>
                </span>
              </span>
            </span>
          </a>

          {/* Desktop links */}
          <nav className="nav-links" aria-label="Primary">
            <ul>
              {links.map(({ id, label }) => {
                const active = activeSection === id;
                return (
                  <li key={id}>
                    <button
                      onClick={() => handleNav(id)}
                      className={`nav-link roll-host ${active ? 'is-active' : ''}`}
                      aria-current={active ? 'true' : undefined}
                    >
                      {active && (
                        <motion.span
                          className="nav-link-bg"
                          layoutId="nav-active"
                          transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                        />
                      )}
                      <RollText>{label}</RollText>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Actions */}
          <div className="nav-actions">
            <button className="nav-icon" onClick={() => setGamesOpen(true)} aria-label={t('nav.games')} title={t('nav.games')}>
              <Gamepad2 size={17} />
            </button>

            <div className="nav-lang">
              <button
                className={`nav-icon nav-icon-text ${languageOpen ? 'is-open' : ''}`}
                onClick={() => setLanguageOpen(v => !v)}
                aria-label="Switch language"
                aria-expanded={languageOpen}
              >
                {LANGUAGES[language]?.short ?? 'EN'}
              </button>
              <AnimatePresence>
                {languageOpen && (
                  <motion.ul
                    className="nav-lang-menu"
                    initial={{ opacity: 0, y: -6, clipPath: 'inset(0 0 100% 0 round 14px)' }}
                    animate={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0 round 14px)' }}
                    exit={{ opacity: 0, y: -6, clipPath: 'inset(0 0 100% 0 round 14px)' }}
                    transition={{ duration: 0.4, ease: EASE_OUT }}
                  >
                    {Object.values(LANGUAGES).map(({ code, short, name }) => (
                      <li key={code}>
                        <button
                          onClick={() => changeLanguage(code)}
                          className={`nav-lang-item ${language === code ? 'is-active' : ''}`}
                        >
                          <span className="nav-lang-code">{short}</span>
                          <span>{name}</span>
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            <button
              className="nav-icon"
              onClick={(e) => toggleTheme(e)}
              aria-label={t('nav.theme')}
              title={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE_OUT }}
                  style={{ display: 'flex' }}
                >
                  {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                </motion.span>
              </AnimatePresence>
            </button>

            <Magnetic strength={0.25} className="nav-cta-wrap">
              <button className="nav-cta roll-host" onClick={() => handleNav('contact')}>
                <RollText>{t('nav.say')}</RollText>
                <ArrowUpRight size={15} />
              </button>
            </Magnetic>

            <button
              className={`nav-burger ${open ? 'is-open' : ''}`}
              onClick={() => setOpen(v => !v)}
              aria-label={open ? t('nav.close') : t('nav.menu')}
              aria-expanded={open}
            >
              <span className="nav-burger-label">{open ? t('nav.close') : t('nav.menu')}</span>
              <span className="nav-burger-lines"><span /><span /></span>
            </button>
          </div>
        </div>
      </motion.header>

      {/* Full-screen mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="nav-overlay"
            role="dialog"
            aria-modal="true"
            initial={{ clipPath: 'circle(0% at calc(100% - 44px) 40px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 44px) 40px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 44px) 40px)' }}
            transition={{ duration: 0.8, ease: EASE_IN_OUT }}
          >
            <ul className="nav-overlay-links">
              {links.map(({ id, label }, i) => (
                <li key={id} className="split-mask">
                  <motion.button
                    className={`nav-overlay-link ${activeSection === id ? 'is-active' : ''}`}
                    onClick={() => handleNav(id)}
                    initial={{ y: '110%', rotate: 6 }}
                    animate={{ y: '0%', rotate: 0 }}
                    exit={{ y: '110%', transition: { duration: 0.3 } }}
                    transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.25 + i * 0.05 }}
                  >
                    <span className="nav-overlay-num">{String(i + 1).padStart(2, '0')}</span>
                    <span>{label}</span>
                  </motion.button>
                </li>
              ))}
            </ul>
            <motion.div
              className="nav-overlay-foot"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.6, duration: 0.6, ease: EASE_OUT }}
            >
              <div className="nav-overlay-langs">
                {Object.values(LANGUAGES).map(({ code, short }) => (
                  <button key={code} onClick={() => changeLanguage(code)} className={language === code ? 'is-active' : ''}>{short}</button>
                ))}
              </div>
              <div className="nav-overlay-socials">
                <a href="https://github.com/azzamabdulkhadar" target="_blank" rel="noreferrer">GitHub</a>
                <a href="https://linkedin.com/in/azzamabdulkhadar" target="_blank" rel="noreferrer">LinkedIn</a>
                <a href="mailto:azzamcse@gmail.com">Email</a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {gamesOpen && <GamesModal onClose={() => setGamesOpen(false)} />}

      <style>{navStyles}</style>
    </>
  );
}

const navStyles = `
  .nav {
    position: fixed;
    top: 0; left: 0; right: 0;
    z-index: 1000;
    padding: 14px var(--gutter);
    pointer-events: none;
  }
  .nav-inner {
    max-width: var(--container);
    margin: 0 auto;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 1rem;
  }
  .nav-inner > * { pointer-events: auto; }

  /* Wordmark */
  .nav-logo {
    justify-self: start;
    display: inline-flex; align-items: center; gap: 0.7rem;
    color: var(--text-h);
  }
  .nav-logo-mark {
    width: 38px; height: 38px; border-radius: 50%;
    overflow: hidden;
    border: 1px solid var(--border-strong);
    background: var(--bg-card);
    transition: transform 0.6s var(--ease-out), border-color 0.3s;
  }
  .nav-logo-mark img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .nav-logo:hover .nav-logo-mark { transform: rotate(-12deg) scale(1.06); border-color: var(--accent); }
  .nav-logo-roll { display: inline-block; overflow: hidden; vertical-align: middle; }
  .nav-logo-roll-inner { position: relative; display: block; transition: transform 0.55s var(--ease-out); }
  .nav-logo-copy { position: absolute; inset-inline-start: 0; top: 100%; color: var(--accent); }
  .nav-logo-copy .nav-logo-sub, .nav-logo-copy sup { color: var(--accent); }
  .nav-logo:hover .nav-logo-roll-inner { transform: translateY(-100%); }
  :lang(ur) .nav-logo-copy { display: none; }
  :lang(ur) .nav-logo:hover .nav-logo-roll-inner { transform: none; color: var(--accent); }
  .nav-logo-stack { display: inline-flex; flex-direction: column; line-height: 1; gap: 0; }
  .nav-logo-stack .nav-logo-word { line-height: 1; }
  .nav-logo-sub { margin-top: -0.15rem; }
  .nav-logo-sub {
    font-family: var(--display); font-weight: 500; font-size: 0.6rem;
    letter-spacing: 0; color: var(--text-dim, var(--text)); white-space: nowrap;
  }
  .nav-logo-word {
    display: inline-flex; align-items: flex-start; gap: 0.15rem;
    font-family: var(--display); font-weight: 700; font-size: 1.25rem; letter-spacing: -0.04em;
  }
  .nav-logo-word sup {
    font-family: var(--mono); font-size: 0.6rem; font-weight: 500; letter-spacing: 0.04em;
    color: var(--text); margin-top: 0.15rem;
  }

  /* Links pill */
  .nav-links ul {
    display: flex; gap: 2px; list-style: none;
    padding: 5px;
    border-radius: var(--radius-pill);
    border: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg) 62%, transparent);
    backdrop-filter: blur(18px) saturate(1.4);
    -webkit-backdrop-filter: blur(18px) saturate(1.4);
    transition: background 0.4s, border-color 0.4s, box-shadow 0.4s;
  }
  .nav-scrolled .nav-links ul {
    background: color-mix(in srgb, var(--bg-secondary) 80%, transparent);
    box-shadow: 0 10px 40px -12px rgba(0, 0, 0, 0.35);
  }
  .nav-link {
    position: relative;
    background: none; border: none; cursor: pointer;
    padding: 0.5rem 0.95rem;
    border-radius: var(--radius-pill);
    color: var(--text);
    font-family: var(--font); font-size: 0.84rem; font-weight: 500;
    transition: color 0.3s;
  }
  .nav-link:hover { color: var(--text-h); }
  .nav-link.is-active { color: var(--on-accent); }
  .nav-link.is-active .roll-inner::after { color: var(--on-accent); }
  .nav-link .roll { position: relative; z-index: 1; }
  .nav-link-bg {
    position: absolute; inset: 0; border-radius: var(--radius-pill);
    background: var(--accent);
  }

  /* Actions */
  .nav-actions { justify-self: end; display: flex; align-items: center; gap: 0.4rem; }
  .nav-icon {
    width: 40px; height: 40px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    background: color-mix(in srgb, var(--bg) 62%, transparent);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border: 1px solid var(--border);
    color: var(--text-h);
    cursor: pointer;
    transition: border-color 0.3s, color 0.3s, transform 0.4s var(--ease-out);
  }
  .nav-icon:hover, .nav-icon.is-open { border-color: var(--accent); color: var(--accent); transform: translateY(-2px); }
  .nav-icon-text { font-family: var(--mono); font-size: 0.7rem; font-weight: 600; letter-spacing: 0.06em; }

  .nav-lang { position: relative; }
  .nav-lang-menu {
    position: absolute; top: calc(100% + 10px); right: 0;
    list-style: none; min-width: 170px; padding: 6px;
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: 14px;
    box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.5);
  }
  .nav-lang-item {
    width: 100%; display: flex; align-items: center; gap: 0.75rem;
    padding: 0.6rem 0.75rem; border-radius: 9px;
    background: none; border: none; cursor: pointer; text-align: start;
    color: var(--text); font-family: var(--font); font-size: 0.88rem;
    transition: background 0.2s, color 0.2s;
  }
  .nav-lang-item:hover { background: color-mix(in srgb, var(--accent) 10%, transparent); color: var(--text-h); }
  .nav-lang-item.is-active { color: var(--text-h); }
  .nav-lang-item.is-active .nav-lang-code { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  .nav-lang-code {
    font-family: var(--mono); font-size: 0.65rem; font-weight: 600;
    padding: 0.15rem 0.4rem; border-radius: 5px; border: 1px solid var(--border-strong);
  }

  .nav-cta {
    display: inline-flex; align-items: center; gap: 0.45rem;
    height: 40px; padding: 0 1.1rem;
    white-space: nowrap; flex-shrink: 0;
    border-radius: var(--radius-pill);
    border: none; cursor: pointer;
    background: var(--text-h); color: var(--bg);
    font-family: var(--font); font-size: 0.84rem; font-weight: 600;
    transition: background 0.35s, color 0.35s;
  }
  .nav-cta:hover { background: var(--accent); color: var(--on-accent); }
  .nav-cta .roll-inner::after { color: var(--on-accent); }
  /* The button turns accent on hover, so the (Urdu) colour-change hover
     must use the on-accent colour or the label vanishes */
  .nav-cta { --roll-hover: var(--on-accent); }
  .nav-cta svg { transition: transform 0.4s var(--ease-out); }
  .nav-cta:hover svg { transform: rotate(45deg); }

  /* Burger */
  .nav-burger {
    display: none;
    align-items: center; gap: 0.6rem;
    height: 40px; padding: 0 0.6rem 0 1rem;
    border-radius: var(--radius-pill);
    border: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg) 62%, transparent);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    color: var(--text-h); cursor: pointer;
    font-family: var(--mono); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase;
  }
  .nav-burger-lines {
    position: relative; width: 26px; height: 26px; border-radius: 50%;
    background: var(--text-h);
  }
  .nav-burger-lines span {
    position: absolute; left: 7px; right: 7px; height: 1.5px; background: var(--bg);
    transition: transform 0.45s var(--ease-out), top 0.45s var(--ease-out);
  }
  .nav-burger-lines span:nth-child(1) { top: 10px; }
  .nav-burger-lines span:nth-child(2) { top: 15px; }
  .nav-burger.is-open .nav-burger-lines span:nth-child(1) { top: 12.5px; transform: rotate(45deg); }
  .nav-burger.is-open .nav-burger-lines span:nth-child(2) { top: 12.5px; transform: rotate(-45deg); }

  /* Overlay */
  .nav-overlay {
    position: fixed; inset: 0; z-index: 999;
    background: var(--bg-secondary);
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 6.5rem var(--gutter) 2rem;
    overflow-y: auto;
  }
  .nav-overlay-links { list-style: none; display: flex; flex-direction: column; gap: 0.1rem; }
  .nav-overlay-links li { display: block; }
  .nav-overlay-link {
    display: flex; align-items: flex-start; gap: 0.75rem;
    background: none; border: none; cursor: pointer; padding: 0;
    color: var(--text-h);
    font-family: var(--display); font-weight: 600;
    font-size: clamp(2.4rem, 10vw, 4.5rem);
    letter-spacing: -0.045em; line-height: 1.02;
    text-align: start;
  }
  .nav-overlay-link.is-active { color: var(--accent); }
  .nav-overlay-num { font-family: var(--mono); font-size: 0.75rem; color: var(--text-dim); letter-spacing: 0.04em; margin-top: 0.7em; }
  .nav-overlay-foot {
    display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;
    padding-top: 1.5rem; border-top: 1px solid var(--border);
    font-family: var(--mono); font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.08em;
  }
  .nav-overlay-langs { display: flex; gap: 0.4rem; }
  .nav-overlay-langs button {
    background: none; border: 1px solid var(--border-strong); color: var(--text);
    border-radius: var(--radius-pill); padding: 0.4rem 0.7rem; cursor: pointer;
    font: inherit;
  }
  .nav-overlay-langs button.is-active { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  .nav-overlay-socials { display: flex; gap: 1rem; color: var(--text-h); }

  /* Responsive */
  @media (max-width: 1279px) {
    .nav-cta-wrap { display: none !important; }
  }
  @media (max-width: 960px) {
    .nav-inner { grid-template-columns: 1fr auto; }
    .nav-links { display: none; }
    .nav-burger { display: inline-flex; }
  }
  @media (max-width: 480px) {
    .nav { padding: 10px var(--gutter); }
    .nav-burger-label { display: none; }
    .nav-burger { padding: 0 6px; border: none; background: none; backdrop-filter: none; }
    .nav-burger-lines { width: 36px; height: 36px; }
    .nav-burger-lines span { left: 11px; right: 11px; }
    .nav-burger-lines span:nth-child(1) { top: 15px; }
    .nav-burger-lines span:nth-child(2) { top: 20px; }
    .nav-burger.is-open .nav-burger-lines span:nth-child(1),
    .nav-burger.is-open .nav-burger-lines span:nth-child(2) { top: 17.5px; }
    .nav-icon { width: 36px; height: 36px; }
    .nav-logo-word sup { display: none; }
  }
`;
