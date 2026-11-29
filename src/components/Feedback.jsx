import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { ArrowRight, CheckCircle, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import emailjs from '@emailjs/browser';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import Magnetic from './fx/Magnetic';
import { EASE_OUT, accentLast } from '../lib/motion';

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const SCORES = [1, 2, 3, 4, 5];

export default function Feedback() {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState(null);
  const shown = hover || rating;
  const loading = status === 'loading';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) return;
    setStatus('loading');
    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email: 'azzamcse@gmail.com',
        from_name: 'Portfolio Feedback',
        from_email: 'feedback@portfolio.com',
        message: `⭐ Rating: ${rating}/5\n\n💬 Comment: ${comment || '(No comment provided)'}`,
        reply_to: 'noreply@portfolio.com',
      });
      setStatus('success');
      setRating(0);
      setComment('');
      setTimeout(() => setStatus(null), 5000);
    } catch (err) {
      console.error('Feedback error:', err);
      setStatus('error');
      setTimeout(() => setStatus(null), 5000);
    }
  };

  // Radio group keyboard support: arrows move and select
  const onScaleKey = (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    // The scale is laid out LTR in every language, so arrows are not flipped
    const next = Math.min(5, Math.max(1, (rating || 0) + step));
    setRating(next);
    document.getElementById(`fb-score-${next}`)?.focus();
  };

  return (
    <section id="feedback" className="fb">
      <div className="fb-inner">
        <div className="fb-head">
          <SectionLabel index={8}>{t('feedback.label')}</SectionLabel>
          <SplitText as="h2" className="fb-title" text={accentLast(t('feedback.heading'))} by="chars" />
          <p className="fb-sub">{t('feedback.subtitle')}</p>
        </div>

        <form className="fb-form" onSubmit={handleSubmit}>
          <p className="fb-q" id="fb-q">{t('feedback.rateQuestion')}</p>
          {/* The scale always reads 1 → 5 left to right, in every language */}
          <div className="fb-scale" dir="ltr" role="radiogroup" aria-labelledby="fb-q" onKeyDown={onScaleKey} onMouseLeave={() => setHover(0)}>
            {SCORES.map(n => (
              <button
                key={n}
                id={`fb-score-${n}`}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} – ${t(`feedback.rating${n}`)}`}
                tabIndex={rating === n || (!rating && n === 1) ? 0 : -1}
                className={`fb-score ${shown >= n ? 'is-lit' : ''} ${rating === n ? 'is-picked' : ''}`}
                onClick={() => setRating(n)}
                onMouseEnter={() => setHover(n)}
                onFocus={() => setHover(0)}
              >
                <span className="fb-num" data-n={n}>{n}</span>
              </button>
            ))}
          </div>
          <div className="fb-scale-ends t-mono" dir="ltr" aria-hidden="true">
            <span>{t('feedback.scaleLow')}</span>
            <span>{t('feedback.scaleHigh')}</span>
          </div>
          <div className="fb-verdict" aria-live="polite">
            <AnimatePresence mode="wait">
              {shown > 0 && (
                <motion.span
                  key={shown}
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE_OUT }}
                >
                  {t(`feedback.rating${shown}`)}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="fb-field">
            <textarea
              id="fb-comment"
              dir="auto"
              rows={3}
              placeholder=" "
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={loading}
            />
            <label htmlFor="fb-comment">{t('feedback.commentLabel')}</label>
            <span className="fb-field-line" aria-hidden="true" />
          </div>

          <div className="fb-submit-row">
            <AnimatePresence mode="wait">
              {(status === 'success' || status === 'error') && (
                <motion.p
                  key={status}
                  className={`fb-status is-${status}`}
                  role="status"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {status === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  {status === 'success' ? t('feedback.successMessage') : t('feedback.errorMessage')}
                </motion.p>
              )}
            </AnimatePresence>
            <Magnetic strength={0.3}>
              <button type="submit" className="fb-submit" disabled={!rating || loading}>
                <span>{loading ? t('feedback.submitting') : t('feedback.submit')}</span>
                <ArrowRight size={18} className="fb-submit-arrow" />
              </button>
            </Magnetic>
          </div>
        </form>
      </div>
      <style>{fbStyles}</style>
    </section>
  );
}

const fbStyles = `
  .fb {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg);
    border-top: 1px solid var(--border);
  }
  .fb-inner {
    max-width: var(--container); margin: 0 auto;
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: clamp(2.5rem, 7vw, 7rem); align-items: start;
  }
  .fb-head { position: sticky; top: 7rem; }
  .fb-title { display: block; font-size: clamp(2.4rem, 5.6vw, 5.2rem); font-variation-settings: 'wdth' 85; line-height: 0.98; }
  .fb-title .t-serif { color: var(--accent); }
  .fb-sub { color: var(--text); line-height: 1.7; max-width: 38ch; margin-top: 1.5rem; }

  .fb-form { display: flex; flex-direction: column; }
  .fb-q { color: var(--text-h); font-size: var(--text-lg); margin-bottom: 1.25rem; }

  /* 1–5 scale: outlined serif numerals that fill up to the hovered one */
  .fb-scale {
    display: grid; grid-template-columns: repeat(5, 1fr);
    border-top: 1px solid var(--border-strong); border-bottom: 1px solid var(--border-strong);
  }
  .fb-score {
    position: relative; overflow: hidden;
    display: grid; place-items: center;
    aspect-ratio: 1 / 1.05;
    background: none; border: 0; cursor: pointer; padding: 0;
    border-inline-start: 1px solid var(--border);
  }
  .fb-score:first-child { border-inline-start: 0; }
  .fb-score::before {
    content: ''; position: absolute; inset: 0;
    background: var(--accent);
    transform: scaleY(0); transform-origin: bottom;
    transition: transform 0.55s var(--ease-out);
  }
  .fb-score.is-lit::before { transform: scaleY(1); }
  .fb-score:nth-child(2)::before { transition-delay: 0.03s; }
  .fb-score:nth-child(3)::before { transition-delay: 0.06s; }
  .fb-score:nth-child(4)::before { transition-delay: 0.09s; }
  .fb-score:nth-child(5)::before { transition-delay: 0.12s; }
  .fb-num {
    position: relative;
    font-family: var(--serif); font-size: clamp(3rem, 7vw, 6.5rem); line-height: 1;
    color: transparent; -webkit-text-stroke: 1.2px var(--text-h);
    transition: color 0.35s, -webkit-text-stroke-color 0.35s, transform 0.55s var(--ease-out);
  }
  .fb-score.is-lit .fb-num { color: var(--on-accent); -webkit-text-stroke-color: transparent; }
  .fb-score.is-picked .fb-num { font-style: italic; transform: scale(1.08); }
  .fb-score:focus-visible { outline: 2px solid var(--accent); outline-offset: -4px; }
  .fb-scale-ends { display: flex; justify-content: space-between; color: var(--text-dim); margin-top: 0.75rem; }
  .fb-verdict {
    height: 2.2rem; overflow: hidden; margin: 1.25rem 0 1.5rem;
    font-family: var(--display); font-weight: 600; font-size: clamp(1.4rem, 2.4vw, 1.9rem);
    letter-spacing: -0.03em; color: var(--accent); line-height: 2.2rem;
  }
  .fb-verdict span { display: block; }

  .fb-field { position: relative; padding-top: 1.1rem; }
  .fb-field textarea {
    width: 100%; display: block; min-height: 6rem; resize: none;
    background: transparent; border: 0; outline: none;
    border-bottom: 1px solid var(--border-strong);
    padding: 0.6rem 0 0.75rem; line-height: 1.6;
    color: var(--text-h); font: inherit; font-size: var(--text-lg);
  }
  .fb-field label {
    position: absolute; inset-inline-start: 0; top: 1.7rem;
    color: var(--text-dim); font-size: var(--text-lg); pointer-events: none;
    transform-origin: left top;
    transition: transform 0.45s var(--ease-out), color 0.3s, top 0.45s var(--ease-out);
  }
  [dir="rtl"] .fb-field label { transform-origin: right top; }
  .fb-field textarea:focus + label, .fb-field textarea:not(:placeholder-shown) + label {
    top: 0; transform: scale(0.72); color: var(--accent);
    font-family: var(--mono); letter-spacing: 0.06em; text-transform: uppercase;
  }
  .fb-field-line {
    position: absolute; inset-inline: 0; bottom: 0; height: 2px; background: var(--accent);
    transform: scaleX(0); transform-origin: left; transition: transform 0.6s var(--ease-out);
  }
  [dir="rtl"] .fb-field-line { transform-origin: right; }
  .fb-field:focus-within .fb-field-line { transform: scaleX(1); }

  .fb-submit-row { display: flex; align-items: center; justify-content: flex-end; gap: 1.25rem; flex-wrap: wrap; margin-top: 2rem; }
  .fb-status { display: inline-flex; align-items: center; gap: 0.5rem; font-size: var(--text-sm); margin-inline-end: auto; }
  .fb-status.is-success { color: #16a34a; }
  .fb-status.is-error { color: #ef4444; }
  .fb-submit {
    display: inline-flex; align-items: center; gap: 0.85rem;
    padding: 1.05rem 1.6rem 1.05rem 1.9rem; border-radius: var(--radius-pill);
    background: var(--text-h); color: var(--bg); border: 0; cursor: pointer;
    font-family: var(--display); font-weight: 600; font-size: 1.05rem;
    transition: opacity 0.25s, background 0.3s, color 0.3s;
  }
  .fb-submit:not(:disabled):hover { background: var(--accent); color: var(--on-accent); }
  .fb-submit:disabled { opacity: 0.35; cursor: not-allowed; }
  .fb-submit-arrow { transition: transform 0.5s var(--ease-out); }
  .fb-submit:not(:disabled):hover .fb-submit-arrow { transform: translateX(4px); }
  [dir="rtl"] .fb-submit-arrow { transform: scaleX(-1); }

  :lang(ur) .fb-title { line-height: 1.6; }
  :lang(ur) .fb-sub, :lang(ur) .fb-q { line-height: 2.1; }
  :lang(hi) .fb-verdict, :lang(kn) .fb-verdict { height: 3.2rem; line-height: 3.2rem; }
  :lang(ur) .fb-verdict { height: 4.6rem; line-height: 4.6rem; }

  @media (max-width: 900px) {
    .fb-inner { grid-template-columns: 1fr; }
    .fb-head { position: static; }
  }
`;
