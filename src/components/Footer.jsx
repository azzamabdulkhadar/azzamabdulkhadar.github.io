import { useEffect, useState } from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ProximityText from './fx/ProximityText';
import RollText from './fx/RollText';
import Magnetic from './fx/Magnetic';
import { SITE_YEAR } from '../lib/year';

const SECTIONS = ['about', 'skills', 'projects', 'experience', 'education', 'certificates', 'contact'];
const ELSEWHERE = [
  { key: 'github', label: 'GitHub', href: 'https://github.com/azzamabdulkhadar' },
  { key: 'linkedin', label: 'LinkedIn', href: 'https://linkedin.com/in/azzamabdulkhadar' },
  { key: 'email', label: 'Email', href: 'mailto:azzamcse@gmail.com' },
  { key: 'resume', href: '/azzamResume/Azzam_Resume.pdf', download: 'Azzam_Resume.pdf' },
];

const timeFmt = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata',
});

function useIstTime() {
  const [time, setTime] = useState(() => timeFmt.format(new Date()));
  useEffect(() => {
    const id = setInterval(() => setTime(timeFmt.format(new Date())), 15000);
    return () => clearInterval(id);
  }, []);
  return time;
}

const scrollToId = (id) => (e) => {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  if (window.__lenis) window.__lenis.scrollTo(el, { offset: -20 });
  else el.scrollIntoView({ behavior: 'smooth' });
};

const toTop = () => {
  if (window.__lenis) window.__lenis.scrollTo(0);
  else window.scrollTo({ top: 0, behavior: 'smooth' });
};

export default function Footer() {
  const { t } = useTranslation();
  const time = useIstTime();
  const year = SITE_YEAR;

  return (
    <footer className="ft">
      <div className="ft-inner">
        <div className="ft-cols">
          <nav className="ft-col" aria-label={t('footer.navigate')}>
            <span className="ft-k t-mono">{t('footer.navigate')}</span>
            <ul>
              {SECTIONS.map(id => (
                <li key={id}>
                  <a className="ft-link roll-host" href={`#${id}`} onClick={scrollToId(id)}>
                    <RollText>{t(`nav.${id}`)}</RollText>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ft-col">
            <span className="ft-k t-mono">{t('footer.elsewhere')}</span>
            <ul>
              {ELSEWHERE.map(l => (
                <li key={l.key}>
                  <a
                    className="ft-link roll-host"
                    href={l.href}
                    target={l.href.startsWith('http') ? '_blank' : undefined}
                    rel="noreferrer"
                    download={l.download}
                  >
                    <RollText>{l.label ?? t('footer.resume')}</RollText>
                    <ArrowUpRight size={14} className="ft-arrow" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="ft-col ft-col-end">
            <span className="ft-k t-mono">{t('footer.localTime')}</span>
            <p className="ft-time" dir="ltr">
              <span>{time}</span> <small className="t-mono">IST · Hyderabad</small>
            </p>
            <Magnetic strength={0.4}>
              <button type="button" className="ft-top" onClick={toTop} aria-label={t('footer.backToTop')}>
                <ArrowUp size={20} />
              </button>
            </Magnetic>
          </div>
        </div>

        {/* Letters swell toward the cursor (variable font axes) */}
        <div className="ft-mark" dir="ltr">
          <ProximityText text="Azzam" className="ft-mark-name" radius={420} from={{ wght: 250, wdth: 75 }} to={{ wght: 800, wdth: 100 }} />
          <span className="ft-mark-sub t-serif">Abdul Khadar</span>
        </div>

        <div className="ft-bottom">
          <p>{t('footer.text').replace(/\d{4}/, String(year))}</p>
        </div>
      </div>
      <style>{ftStyles}</style>
    </footer>
  );
}

const ftStyles = `
  .ft {
    position: relative;
    padding: clamp(3.5rem, 8vw, 6rem) var(--gutter) clamp(1.5rem, 3vw, 2rem);
    background: var(--bg);
    border-top: 1px solid var(--border-strong);
    overflow: hidden;
  }
  .ft-inner { max-width: var(--container); margin: 0 auto; }
  .ft-cols {
    display: grid; grid-template-columns: 1fr 1fr 1.2fr;
    gap: clamp(2rem, 5vw, 4rem);
  }
  .ft-k { display: block; color: var(--text-dim); margin-bottom: 1.1rem; }
  .ft-col ul { list-style: none; display: flex; flex-direction: column; gap: 0.35rem; }
  .ft-link {
    display: inline-flex; align-items: center; gap: 0.35rem;
    color: var(--text-h); text-decoration: none;
    font-family: var(--display); font-size: clamp(1.05rem, 1.5vw, 1.3rem); font-weight: 500; letter-spacing: -0.015em;
  }
  .ft-link .roll-inner::after { color: var(--accent); }
  .ft-arrow { color: var(--text-dim); transition: transform 0.4s var(--ease-out), color 0.3s; }
  .ft-link:hover .ft-arrow { color: var(--accent); transform: translate(2px, -2px); }
  [dir="rtl"] .ft-arrow { transform: scaleX(-1); }
  .ft-col-end { display: flex; flex-direction: column; align-items: flex-end; text-align: end; }
  .ft-time { font-family: var(--display); font-size: clamp(2rem, 4vw, 3.2rem); font-weight: 600; letter-spacing: -0.04em; color: var(--text-h); line-height: 1; font-variant-numeric: tabular-nums; }
  .ft-time small { font-size: var(--text-xs); color: var(--text-dim); letter-spacing: 0.1em; font-weight: 400; }
  .ft-top {
    margin-top: 1.75rem;
    width: 64px; height: 64px; border-radius: 50%;
    display: grid; place-items: center;
    background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
  }
  .ft-top svg { transition: transform 0.5s var(--ease-out); }
  .ft-top:hover svg { transform: translateY(-4px); }

  .ft-mark {
    display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem;
    margin-top: clamp(3rem, 7vw, 5rem);
    padding-bottom: clamp(1rem, 2vw, 1.5rem);
    border-bottom: 1px solid var(--border-strong);
  }
  .ft-mark-name {
    display: block;
    font-family: var(--display);
    font-size: clamp(6rem, 30vw, 28rem);
    line-height: 0.78; letter-spacing: -0.06em;
    color: var(--text-h);
    white-space: nowrap;
  }
  .ft-mark-sub {
    font-size: clamp(1.2rem, 3vw, 2.6rem); color: var(--accent);
    padding-bottom: 0.4em; white-space: nowrap;
  }

  .ft-bottom {
    display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
    padding-top: 1.25rem; color: var(--text-dim); font-size: var(--text-sm);
  }

  :lang(ur) .ft-bottom, :lang(ur) .ft-link { line-height: 2; }
  :lang(ur) .ft-col ul { gap: 0.9rem; }

  @media (max-width: 760px) {
    .ft-cols { grid-template-columns: 1fr 1fr; }
    .ft-col-end { grid-column: 1 / -1; flex-direction: row; align-items: center; justify-content: space-between; text-align: start; flex-wrap: wrap; }
    .ft-col-end .ft-k { width: 100%; margin-bottom: 0; }
    .ft-top { margin-top: 0; }
    .ft-mark { flex-direction: column; align-items: flex-start; gap: 0.25rem; }
    .ft-mark-sub { padding-bottom: 0; }
  }
`;
