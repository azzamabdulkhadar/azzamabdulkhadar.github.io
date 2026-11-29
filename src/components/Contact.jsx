import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { ArrowUpRight, ArrowRight, Copy, Check, CheckCircle, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import emailjs from '@emailjs/browser';
import SectionLabel from './SectionLabel';
import SplitText from './fx/SplitText';
import RollText from './fx/RollText';
import Magnetic from './fx/Magnetic';
import { EASE_OUT, accentLast } from '../lib/motion';

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

const EMAIL = 'azzamcse@gmail.com';
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

function Field({ id, label, error, multiline, ...props }) {
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <div className={`ct-field ${error ? 'has-error' : ''}`}>
      <Tag id={id} placeholder=" " aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...props} />
      <label htmlFor={id}>{label}</label>
      <span className="ct-field-line" aria-hidden="true" />
      {error && <span id={`${id}-err`} className="ct-field-err" role="alert">{error}</span>}
    </div>
  );
}

export default function Contact() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState(null); // null | 'loading' | 'success' | 'error'
  const [emailError, setEmailError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { emailjs.init(EMAILJS_PUBLIC_KEY); }, []);

  const loading = status === 'loading';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(form.email)) { setEmailError(true); return; }
    setEmailError(false);
    setStatus('loading');
    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        to_email: EMAIL,
        from_name: form.name,
        from_email: form.email,
        message: form.message,
        reply_to: form.email,
      });
      setForm({ name: '', email: '', message: '' });
      setStatus('success');
      setTimeout(() => setStatus(null), 5000);
    } catch (error) {
      console.error('Error sending message:', error);
      setStatus('error');
      setTimeout(() => setStatus(null), 5000);
    }
  };

  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(EMAIL); } catch { /* clipboard blocked */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const channels = [
    { label: t('contact.phone'), value: '+91 73497 01430', href: 'tel:+917349701430' },
    { label: t('contact.location'), value: 'Hyderabad, Telangana', href: null },
    { label: t('contact.github'), value: '@azzamabdulkhadar', href: 'https://github.com/azzamabdulkhadar' },
    { label: t('contact.linkedin'), value: 'in/azzamabdulkhadar', href: 'https://linkedin.com/in/azzamabdulkhadar' },
  ];

  return (
    <section id="contact" className="ct">
      <div className="ct-inner">
        <SectionLabel index={7}>{t('contact.label')}</SectionLabel>
        <SplitText as="h2" className="ct-title" text={accentLast(t('contact.heading'))} by="chars" />

        <motion.div
          className="ct-mail"
          initial={reduce ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
        >
          <a className="ct-mail-link roll-host" href={`mailto:${EMAIL}`} dir="ltr">
            <RollText>{EMAIL}</RollText>
            <span className="ct-mail-arrow" aria-hidden="true"><ArrowUpRight /></span>
          </a>
          <button type="button" className="ct-copy" onClick={copyEmail} aria-live="polite">
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? t('contact.copied') : t('contact.copy')}</span>
          </button>
        </motion.div>

        <div className="ct-grid">
          <div className="ct-side">
            <p className="ct-intro">{t('contact.intro')}</p>
            <span className="ct-k t-mono">{t('contact.channels')}</span>
            <ul className="ct-channels">
              {channels.map(c => (
                <li key={c.label}>
                  {c.href ? (
                    <a className="ct-ch roll-host" href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
                      <span className="ct-ch-k t-mono">{c.label}</span>
                      <span className="ct-ch-v" dir="ltr"><RollText>{c.value}</RollText></span>
                      <ArrowUpRight size={16} className="ct-ch-arrow" />
                    </a>
                  ) : (
                    <div className="ct-ch">
                      <span className="ct-ch-k t-mono">{c.label}</span>
                      <span className="ct-ch-v" dir="ltr">{c.value}</span>
                      <span />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <form className="ct-form" onSubmit={handleSubmit} noValidate>
            <span className="ct-k t-mono">{t('contact.formTitle')}</span>
            <Field
              id="ct-name" label={t('contact.formName')} required dir="auto" autoComplete="name"
              value={form.name} disabled={loading}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />
            <Field
              id="ct-email" label={t('contact.formEmail')} type="email" required dir="ltr" autoComplete="email"
              value={form.email} disabled={loading}
              error={emailError ? t('contact.invalidEmail') : null}
              onChange={e => { setForm({ ...form, email: e.target.value }); if (isValidEmail(e.target.value)) setEmailError(false); }}
            />
            <Field
              id="ct-msg" label={t('contact.formMessage')} multiline rows={4} required dir="auto"
              value={form.message} disabled={loading}
              onChange={e => setForm({ ...form, message: e.target.value })}
            />

            <div className="ct-submit-row">
              <AnimatePresence mode="wait">
                {(status === 'success' || status === 'error') && (
                  <motion.p
                    key={status}
                    className={`ct-status is-${status}`}
                    role="status"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {status === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                    {status === 'success' ? t('contact.successMessage') : t('contact.errorMessage')}
                  </motion.p>
                )}
              </AnimatePresence>
              <Magnetic strength={0.3}>
                <button
                  type="submit"
                  className="ct-submit"
                  disabled={loading || !form.name.trim() || !form.email.trim() || !form.message.trim()}
                >
                  <span>{loading ? t('contact.sending') : status === 'success' ? t('contact.messageSent') : t('contact.sendMessage')}</span>
                  <ArrowRight size={18} className="ct-submit-arrow" />
                </button>
              </Magnetic>
            </div>
          </form>
        </div>
      </div>
      <style>{ctStyles}</style>
    </section>
  );
}

const ctStyles = `
  .ct {
    position: relative;
    padding: var(--space-2xl) var(--gutter);
    background: var(--bg-secondary);
    border-top: 1px solid var(--border);
    overflow: hidden;
  }
  .ct-inner { max-width: var(--container); margin: 0 auto; }
  .ct-title { display: block; font-size: var(--fs-display); font-variation-settings: 'wdth' 85; line-height: 0.95; }
  .ct-title .t-serif { color: var(--accent); }

  /* Big email line */
  .ct-mail {
    display: flex; align-items: flex-end; justify-content: space-between; gap: 1.5rem; flex-wrap: wrap;
    margin: clamp(2rem, 5vw, 4rem) 0 clamp(2.5rem, 6vw, 5rem);
    padding-bottom: clamp(1rem, 2.5vw, 1.75rem);
    border-bottom: 1px solid var(--border-strong);
  }
  .ct-mail-link {
    display: inline-flex; align-items: center; gap: clamp(0.5rem, 1.5vw, 1.25rem);
    font-family: var(--display); font-weight: 600;
    font-size: clamp(1.7rem, 6.2vw, 5.6rem);
    letter-spacing: -0.045em; line-height: 1;
    font-variation-settings: 'wdth' 80;
    color: var(--text-h); text-decoration: none; min-width: 0;
    transition: font-variation-settings 0.8s var(--ease-out);
  }
  .ct-mail-link:hover { font-variation-settings: 'wdth' 100; }
  .ct-mail-link .roll-inner::after { color: var(--accent); }
  .ct-mail-arrow {
    flex: none; display: grid; place-items: center;
    width: 0.9em; height: 0.9em; border-radius: 50%;
    background: var(--accent); color: var(--on-accent);
    transition: transform 0.6s var(--ease-out);
  }
  .ct-mail-arrow svg { width: 45%; height: 45%; }
  .ct-mail-link:hover .ct-mail-arrow { transform: rotate(45deg); }
  .ct-copy {
    display: inline-flex; align-items: center; gap: 0.5rem;
    padding: 0.65rem 1rem; border-radius: var(--radius-pill);
    background: none; border: 1px solid var(--border-strong); color: var(--text-h);
    font-family: var(--mono); font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.1em;
    cursor: pointer; transition: background 0.25s, color 0.25s, border-color 0.25s;
  }
  .ct-copy:hover { background: var(--text-h); color: var(--bg); border-color: transparent; }

  .ct-grid {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: clamp(2.5rem, 7vw, 7rem);
  }
  .ct-k { display: block; color: var(--text-dim); margin-bottom: 1rem; }
  .ct-intro { color: var(--text); font-size: var(--text-lg); line-height: 1.6; max-width: 36ch; margin-bottom: clamp(2rem, 4vw, 3rem); }

  .ct-channels { list-style: none; border-top: 1px solid var(--border-strong); }
  .ct-ch {
    display: grid; grid-template-columns: 7rem minmax(0, 1fr) 1rem; gap: 1rem; align-items: center;
    padding: 1.05rem 0; border-bottom: 1px solid var(--border);
    color: var(--text-h); text-decoration: none;
  }
  .ct-ch-k { color: var(--text-dim); }
  .ct-ch-v { font-size: var(--text-lg); font-weight: 500; justify-self: start; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .ct-ch .roll-inner::after { color: var(--accent); }
  .ct-ch-arrow { color: var(--text-dim); transition: transform 0.4s var(--ease-out), color 0.3s; }
  a.ct-ch:hover .ct-ch-arrow { color: var(--accent); transform: translate(2px, -2px); }
  [dir="rtl"] .ct-ch-arrow { transform: scaleX(-1); }
  [dir="rtl"] a.ct-ch:hover .ct-ch-arrow { transform: scaleX(-1) translate(2px, -2px); }
  [dir="rtl"] .ct-ch-v { justify-self: end; }

  /* Form: underlined fields with floating labels */
  .ct-form { display: flex; flex-direction: column; gap: 1.5rem; }
  .ct-field { position: relative; padding-top: 1.1rem; }
  .ct-field input, .ct-field textarea {
    width: 100%; display: block;
    background: transparent; border: 0; outline: none; resize: none;
    border-bottom: 1px solid var(--border-strong);
    padding: 0.6rem 0 0.75rem;
    color: var(--text-h); font: inherit; font-size: var(--text-lg);
  }
  .ct-field textarea { min-height: 7.5rem; line-height: 1.6; }
  .ct-field label {
    position: absolute; inset-inline-start: 0; top: 1.7rem;
    color: var(--text-dim); font-size: var(--text-lg); pointer-events: none;
    transform-origin: left top;
    transition: transform 0.45s var(--ease-out), color 0.3s, top 0.45s var(--ease-out);
  }
  [dir="rtl"] .ct-field label { transform-origin: right top; }
  .ct-field input:focus + label, .ct-field input:not(:placeholder-shown) + label,
  .ct-field textarea:focus + label, .ct-field textarea:not(:placeholder-shown) + label {
    top: 0; transform: scale(0.72); color: var(--accent);
    font-family: var(--mono); letter-spacing: 0.06em; text-transform: uppercase;
  }
  .ct-field-line {
    position: absolute; inset-inline: 0; bottom: 0; height: 2px; background: var(--accent);
    transform: scaleX(0); transform-origin: left;
    transition: transform 0.6s var(--ease-out);
  }
  [dir="rtl"] .ct-field-line { transform-origin: right; }
  .ct-field:focus-within .ct-field-line { transform: scaleX(1); }
  .ct-field.has-error input { border-bottom-color: #ef4444; }
  .ct-field.has-error .ct-field-line { background: #ef4444; transform: scaleX(1); }
  .ct-field-err { display: block; margin-top: 0.4rem; color: #ef4444; font-size: var(--text-sm); }
  .ct-field input:disabled, .ct-field textarea:disabled { opacity: 0.5; }

  .ct-submit-row { display: flex; align-items: center; justify-content: flex-end; gap: 1.25rem; flex-wrap: wrap; margin-top: 0.5rem; }
  .ct-status { display: inline-flex; align-items: center; gap: 0.5rem; font-size: var(--text-sm); margin-inline-end: auto; }
  .ct-status.is-success { color: #16a34a; }
  .ct-status.is-error { color: #ef4444; }
  .ct-submit {
    display: inline-flex; align-items: center; gap: 0.85rem;
    padding: 1.05rem 1.6rem 1.05rem 1.9rem; border-radius: var(--radius-pill);
    background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
    font-family: var(--display); font-weight: 600; font-size: 1.05rem; letter-spacing: -0.01em;
    transition: opacity 0.25s;
  }
  .ct-submit:disabled { opacity: 0.4; cursor: not-allowed; }
  .ct-submit-arrow { transition: transform 0.5s var(--ease-out); }
  .ct-submit:not(:disabled):hover .ct-submit-arrow { transform: translateX(4px); }
  [dir="rtl"] .ct-submit-arrow { transform: scaleX(-1); }
  [dir="rtl"] .ct-submit:not(:disabled):hover .ct-submit-arrow { transform: scaleX(-1) translateX(4px); }

  :lang(ur) .ct-title { line-height: 1.6; }
  :lang(ur) .ct-intro { line-height: 2.1; }
  :lang(ur) .ct-field label { top: 1.3rem; }

  @media (max-width: 900px) {
    .ct-grid { grid-template-columns: 1fr; }
    .ct-ch { grid-template-columns: 5.5rem minmax(0, 1fr) 1rem; }
  }
`;
