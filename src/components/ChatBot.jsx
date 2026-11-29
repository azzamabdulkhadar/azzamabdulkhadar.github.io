import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, animate, useDragControls, useMotionValue, useReducedMotion } from 'framer-motion';
import { X, ArrowUp, Square, ThumbsUp, ThumbsDown, Copy, Check, Mic, RotateCcw, GripHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { aiComplete } from '../services/aiProvider';
import { SYSTEM_CONTEXT } from '../data/chatContext';
import useMediaQuery from '../hooks/useMediaQuery';
import { EASE_OUT } from '../lib/motion';

/* ── Launcher geometry ──────────────────────────────────────────────
   The launcher is anchored bottom-right; x/y are drag offsets from there
   (always <= 0). After a drag it snaps to the nearest side edge, and the
   side + height are saved so it stays where the visitor put it. */
const SIZE = 60;
const MARGIN = 20;
const GAP = 12;
const POS_KEY = 'chat-launcher-pos';
const VOICE_LANG = { en: 'en-US', hi: 'hi-IN', kn: 'kn-IN', ur: 'ur-PK' };

const bounds = () => ({
  left: -(window.innerWidth - SIZE - MARGIN * 2),
  top: -(window.innerHeight - SIZE - MARGIN * 2),
});

function readPos() {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY));
    if (p && (p.side === 'left' || p.side === 'right') && p.ratio >= 0 && p.ratio <= 1) return p;
  } catch { /* ignore bad JSON */ }
  return { side: 'right', ratio: 0 };
}

/* Where the chat window goes for a launcher at (side, ratio): beside the
   launcher on its side of the screen, opening upward from the lower half
   and downward from the upper half. */
function placement({ side, ratio }) {
  const vh = window.innerHeight;
  const launcherTop = vh - MARGIN - SIZE + ratio * bounds().top;
  const upper = launcherTop + SIZE / 2 < vh / 2;
  const style = side === 'left' ? { left: MARGIN } : { right: MARGIN };
  if (upper) {
    const top = launcherTop + SIZE + GAP;
    return { ...style, top, maxHeight: vh - top - MARGIN, origin: `${side} top` };
  }
  const bottom = vh - launcherTop + GAP;
  return { ...style, bottom, maxHeight: vh - bottom - MARGIN, origin: `${side} bottom` };
}

/* ── Minimal markdown renderer for bot replies ─────────────────────── */
function inline(str) {
  return str.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/g).map((part, i) => {
    if (/^(\*\*|__).+(\*\*|__)$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^`.+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>;
    return part || null;
  });
}

function Markdown({ text }) {
  const lines = text.split('\n');
  const out = [];
  let i = 0;
  const collect = (re, Tag, extra = {}) => {
    const items = [];
    while (i < lines.length && re.test(lines[i].trim())) {
      items.push(<li key={i}>{inline(lines[i].trim().replace(re, ''))}</li>);
      i++;
    }
    out.push(<Tag key={`l${i}`} {...extra}>{items}</Tag>);
  };
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    if (/^\d+[.)]\s/.test(line)) { collect(/^\d+[.)]\s/, 'ol'); continue; }
    if (/^[a-z][.)]\s/i.test(line)) { collect(/^[a-z][.)]\s/i, 'ol', { type: 'a' }); continue; }
    if (/^[-*•]\s/.test(line)) { collect(/^[-*•]\s/, 'ul'); continue; }
    if (/^#{1,4}\s/.test(line)) { out.push(<h4 key={i}>{inline(line.replace(/^#{1,4}\s/, ''))}</h4>); i++; continue; }
    out.push(<p key={i}>{inline(line)}</p>);
    i++;
  }
  return <div className="chat-md">{out}</div>;
}

const plainText = (text) => text
  .replace(/#{1,4}\s/g, '')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/__([^_]+)__/g, '$1')
  .replace(/`([^`]+)`/g, '$1')
  .replace(/^[-*•]\s/gm, '• ')
  .trim();

/* ── Launcher icon: a little face whose eyes follow the cursor ───────
   The launcher itself is the body (a slowly morphing blob). The eyes
   blink, track the pointer when `follow` is set, and turn into happy
   ^ ^ arcs on hover. */
function ChatGlyph({ follow = false }) {
  const svgRef = useRef(null);
  const lookRef = useRef(null);

  useEffect(() => {
    if (!follow) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;

    let frame = 0;
    const onMove = (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const svg = svgRef.current;
        const look = lookRef.current;
        if (!svg || !look) return;
        const r = svg.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const dist = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, dist / 240) * 2.6; // max shift in SVG units
        look.style.transform = `translate(${(dx / dist) * reach}px, ${(dy / dist) * reach}px)`;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', onMove); };
  }, [follow]);

  return (
    <svg ref={svgRef} className="chat-glyph" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <g ref={lookRef} className="chat-look">
        <g className="chat-eyes">
          <rect x="9.4" y="10.5" width="4" height="8" rx="2" fill="currentColor" />
          <rect x="18.6" y="10.5" width="4" height="8" rx="2" fill="currentColor" />
        </g>
        <path
          className="chat-happy"
          d="M9.2 15.6q2.2-3.2 4.4 0M18.4 15.6q2.2-3.2 4.4 0"
          fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
        />
        <path
          className="chat-mouth"
          d="M13.6 21.4q2.4 2 4.8 0"
          fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

let nextId = 1;
const greeting = () => ({ id: 0, role: 'bot', greeting: true });

export default function ChatBot() {
  const { t, i18n } = useTranslation();
  const reduce = useReducedMotion();
  const phone = useMediaQuery('(max-width: 640px)');
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => [greeting()]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({});
  const [copied, setCopied] = useState(null);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState(false);

  // Launcher position
  const [pos, setPos] = useState(readPos);
  const [place, setPlace] = useState(() => placement(readPos()));
  const x = useMotionValue(pos.side === 'left' ? bounds().left : 0);
  const y = useMotionValue(pos.ratio * bounds().top);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);

  const panelDrag = useDragControls();
  const viewportRef = useRef(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const abortRef = useRef(null);

  const lang = i18n.resolvedLanguage || 'en';
  const suggestions = t('chat.suggestions', { returnObjects: true });

  /* Keep the launcher on screen when the viewport changes size */
  useEffect(() => {
    const onResize = () => {
      const b = bounds();
      x.set(pos.side === 'left' ? b.left : 0);
      y.set(pos.ratio * b.top);
      setPlace(placement(pos));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pos, x, y]);

  const onDragEnd = () => {
    const b = bounds();
    const side = x.get() < b.left / 2 ? 'left' : 'right';
    const yy = Math.min(0, Math.max(b.top, y.get()));
    const next = { side, ratio: b.top ? yy / b.top : 0 };
    const spring = { type: 'spring', stiffness: 500, damping: 38 };
    animate(x, side === 'left' ? b.left : 0, spring);
    animate(y, yy, spring);
    setPos(next);
    setPlace(placement(next));
    setDragging(false);
    try { localStorage.setItem(POS_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };

  const toggle = () => {
    if (dragged.current) { dragged.current = false; return; }
    setPlace(placement(pos));
    setOpen(v => !v);
  };

  /* Scroll to the newest message */
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [messages, loading, reduce]);

  /* Focus the input on open; Escape closes */
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(id); window.removeEventListener('keydown', onKey); };
  }, [open]);

  /* Speech recognition, re-created when the language changes */
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    const r = new SR();
    r.continuous = false;
    r.interimResults = true;
    r.lang = VOICE_LANG[lang] ?? 'en-US';
    r.onstart = () => setListening(true);
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    r.onresult = (event) => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += `${event.results[i][0].transcript} `;
      }
      if (finalText.trim()) setInput(prev => `${prev} ${finalText}`.trim());
    };
    recognitionRef.current = r;
    return () => { r.abort(); recognitionRef.current = null; };
  }, [lang]);

  const send = useCallback(async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput('');
    setMessages(m => [...m, { id: nextId++, role: 'user', text: msg }]);
    setLoading(true);
    const ticket = {};
    abortRef.current = ticket;
    let reply;
    try {
      ({ content: reply } = await aiComplete(
        [{ role: 'system', content: SYSTEM_CONTEXT }, { role: 'user', content: msg }],
        { maxTokens: 500, temperature: 0.7 },
      ));
    } catch (e) {
      reply = e.message.includes('No API keys configured')
        ? '⚠️ No API keys configured. Add at least one key (VITE_GROQ_API_KEY, VITE_GEMINI_API_KEY, or VITE_OPENROUTER_API_KEY) to the .env file, then restart the dev server.'
        : `⚠️ ${e.message}`;
    }
    // Ignore the reply if the visitor cleared the chat or pressed stop meanwhile
    if (abortRef.current !== ticket) return;
    abortRef.current = null;
    setMessages(m => [...m, { id: nextId++, role: 'bot', text: reply }]);
    setLoading(false);
  }, [input, loading]);

  const stop = () => { abortRef.current = null; setLoading(false); };

  const clear = () => {
    abortRef.current = null;
    setLoading(false);
    setMessages([greeting()]);
    setFeedback({});
  };

  const copy = (m) => {
    navigator.clipboard?.writeText(plainText(m.text));
    setCopied(m.id);
    setTimeout(() => setCopied(c => (c === m.id ? null : c)), 1800);
  };

  const rate = (id, type) => setFeedback(f => ({ ...f, [id]: f[id] === type ? null : type }));

  const toggleVoice = () => {
    const r = recognitionRef.current;
    if (!r) { setVoiceError(true); setTimeout(() => setVoiceError(false), 3000); return; }
    if (listening) r.stop(); else r.start();
  };

  const panelStyle = phone ? undefined : {
    ...('left' in place ? { left: place.left } : { right: place.right }),
    ...('top' in place ? { top: place.top } : { bottom: place.bottom }),
    maxHeight: Math.min(620, place.maxHeight),
    transformOrigin: place.origin,
  };

  return (
    <>
      <div ref={viewportRef} className="chat-viewport" aria-hidden="true" />

      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="false"
            aria-label={t('chat.name')}
            className={`chat-panel ${phone ? 'is-sheet' : ''}`}
            style={panelStyle}
            drag={!phone}
            dragControls={panelDrag}
            dragListener={false}
            dragMomentum={false}
            dragElastic={0.04}
            dragConstraints={viewportRef}
            initial={reduce ? { opacity: 0 } : phone ? { y: '100%' } : { opacity: 0, scale: 0.85, filter: 'blur(6px)' }}
            animate={reduce ? { opacity: 1 } : phone ? { y: 0 } : { opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={reduce ? { opacity: 0 } : phone ? { y: '100%' } : { opacity: 0, scale: 0.9, filter: 'blur(6px)' }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
          >
            <header
              className="chat-head"
              onPointerDown={(e) => { if (!phone && !e.target.closest('button')) panelDrag.start(e); }}
            >
              {!phone && <span className="chat-grip" title={t('chat.drag')}><GripHorizontal size={16} /></span>}
              <div className="chat-id">
                <span className="chat-avatar" aria-hidden="true"><ChatGlyph /></span>
                <div>
                  <span className="chat-name t-mono">{t('chat.name')}</span>
                  <span className="chat-status"><i aria-hidden="true" />{t('chat.status')}</span>
                </div>
              </div>
              <div className="chat-actions">
                <button type="button" className="chat-icon-btn" onClick={clear} aria-label={t('chat.clear')} title={t('chat.clear')}>
                  <RotateCcw size={16} />
                </button>
                <button type="button" className="chat-icon-btn" onClick={() => setOpen(false)} aria-label={t('chat.close')} title={t('chat.close')}>
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="chat-scroll" ref={scrollRef} data-lenis-prevent aria-live="polite">
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  className={`chat-msg is-${m.role}`}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: EASE_OUT }}
                >
                  {m.role === 'bot' ? (
                    <>
                      {m.greeting ? (
                        <p className="chat-hello">{t('chat.greeting')}</p>
                      ) : (
                        <>
                          <Markdown text={m.text} />
                          <div className="chat-tools">
                            <button type="button" onClick={() => copy(m)} aria-label={t('chat.copy')} title={copied === m.id ? t('chat.copied') : t('chat.copy')}>
                              {copied === m.id ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            <button type="button" className={feedback[m.id] === 'like' ? 'is-on' : ''} onClick={() => rate(m.id, 'like')} aria-label={t('chat.helpful')} aria-pressed={feedback[m.id] === 'like'}>
                              <ThumbsUp size={14} />
                            </button>
                            <button type="button" className={feedback[m.id] === 'dislike' ? 'is-off' : ''} onClick={() => rate(m.id, 'dislike')} aria-label={t('chat.notHelpful')} aria-pressed={feedback[m.id] === 'dislike'}>
                              <ThumbsDown size={14} />
                            </button>
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <p className="chat-bubble">{m.text}</p>
                  )}
                </motion.div>
              ))}

              {loading && (
                <div className="chat-msg is-bot chat-typing" aria-label={t('chat.thinking')}>
                  <span /><span /><span />
                </div>
              )}

              {messages.length === 1 && Array.isArray(suggestions) && (
                <div className="chat-suggest">
                  <span className="chat-suggest-k t-mono">{t('chat.suggestionsLabel')}</span>
                  <ol>
                    {suggestions.map((s, i) => (
                      <li key={s}>
                        <button type="button" onClick={() => send(s)}>
                          <span className="t-mono">{String(i + 1).padStart(2, '0')}</span>
                          <span>{s}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
              {voiceError && <p className="chat-voice-err" role="status">{t('chat.noVoice')}</p>}
              <button
                type="button"
                className={`chat-icon-btn chat-mic ${listening ? 'is-live' : ''}`}
                onClick={toggleVoice}
                disabled={loading}
                aria-label={listening ? t('chat.voiceStop') : t('chat.voiceStart')}
                aria-pressed={listening}
              >
                <Mic size={16} />
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={t('chat.placeholder')}
                aria-label={t('chat.placeholder')}
                autoComplete="off"
              />
              {loading ? (
                <button type="button" className="chat-send" onClick={stop} aria-label={t('chat.stop')}>
                  <Square size={12} fill="currentColor" />
                </button>
              ) : (
                <button type="submit" className="chat-send" disabled={!input.trim()} aria-label={t('chat.send')}>
                  <ArrowUp size={18} />
                </button>
              )}
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {!(phone && open) && (
        <motion.button
          type="button"
          className={`chat-launcher ${open ? 'is-open' : ''} ${dragging ? 'is-dragging' : ''} side-${pos.side}`}
          style={{ x, y }}
          drag
          dragMomentum={false}
          dragElastic={0.12}
          dragConstraints={{ left: bounds().left, right: 0, top: bounds().top, bottom: 0 }}
          onPointerDown={() => { dragged.current = false; }}
          onDragStart={() => { dragged.current = true; setDragging(true); }}
          onDragEnd={onDragEnd}
          onClick={toggle}
          whileTap={{ scale: 0.92 }}
          aria-label={open ? t('chat.close') : t('chat.open')}
          aria-expanded={open}
          title={t('chat.drag')}
          data-cursor=""
        >
          <span className="chat-launcher-ring" aria-hidden="true" />
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.span key="x" className="chat-launcher-icon" initial={{ rotate: -90, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} exit={{ rotate: 90, scale: 0.6 }} transition={{ duration: 0.2 }}>
                <X size={24} />
              </motion.span>
            ) : (
              <motion.span key="glyph" className="chat-launcher-icon" initial={{ scale: 0.6 }} animate={{ scale: 1 }} exit={{ scale: 0.6 }} transition={{ duration: 0.2 }}>
                <ChatGlyph follow />
              </motion.span>
            )}
          </AnimatePresence>
          {!open && <span className="chat-launcher-dot" aria-hidden="true" />}
          <span className="chat-launcher-tip t-mono" aria-hidden="true">{t('chat.title')}</span>
        </motion.button>
      )}

      <style>{chatStyles}</style>
    </>
  );
}

const chatStyles = `
  .chat-viewport { position: fixed; inset: ${MARGIN / 2}px; pointer-events: none; z-index: -1; }

  /* ── Launcher ─────────────────────────────────────────────── */
  .chat-launcher {
    position: fixed; right: ${MARGIN}px; bottom: ${MARGIN}px; z-index: 160;
    width: ${SIZE}px; height: ${SIZE}px;
    border-radius: 58% 42% 52% 48% / 46% 56% 44% 54%;
    display: grid; place-items: center;
    background:
      radial-gradient(60% 50% at 30% 22%, color-mix(in srgb, #fff 38%, transparent) 0%, transparent 70%),
      var(--accent);
    color: var(--on-accent);
    border: 0; cursor: grab; touch-action: none;
    box-shadow: 0 14px 34px -10px var(--accent-glow), inset 0 -6px 12px -4px color-mix(in srgb, #000 22%, transparent);
    animation: chat-blob 9s ease-in-out infinite;
    transition: box-shadow 0.3s, scale 0.4s var(--ease-out);
  }
  .chat-launcher:hover:not(.is-open):not(.is-dragging) { scale: 1.06; }
  /* The body slowly changes shape, like something breathing */
  @keyframes chat-blob {
    0%, 100% { border-radius: 58% 42% 52% 48% / 46% 56% 44% 54%; }
    33% { border-radius: 44% 56% 46% 54% / 56% 44% 58% 42%; }
    66% { border-radius: 52% 48% 60% 40% / 42% 58% 46% 54%; }
  }
  .chat-glyph { overflow: visible; }
  .chat-look { transition: transform 0.25s var(--ease-out); }
  .chat-happy { opacity: 0; transition: opacity 0.2s; }
  .chat-eyes { transition: opacity 0.2s; }
  .chat-mouth { opacity: 0; transform-origin: 16px 21.4px; transform: scaleX(0.4); transition: opacity 0.2s, transform 0.3s var(--ease-out); }
  .chat-launcher:hover:not(.is-open):not(.is-dragging) .chat-eyes { opacity: 0; }
  .chat-launcher:hover:not(.is-open):not(.is-dragging) .chat-happy,
  .chat-launcher:hover:not(.is-open):not(.is-dragging) .chat-mouth { opacity: 1; transform: none; }
  .chat-launcher.is-dragging { cursor: grabbing; box-shadow: 0 24px 60px -14px rgba(0,0,0,0.45); }
  .chat-launcher.is-open { animation: none; border-radius: 50%; background: var(--text-h); color: var(--bg); }
  .chat-launcher:focus-visible { outline: 2px solid var(--text-h); outline-offset: 4px; }
  .chat-launcher-icon { display: grid; place-items: center; }
  .chat-launcher-ring {
    position: absolute; inset: -6px; border-radius: inherit;
    border: 1px solid var(--accent); opacity: 0;
    animation: chat-ring 3.2s var(--ease-out) infinite;
    pointer-events: none;
  }
  .chat-launcher.is-open .chat-launcher-ring, .chat-launcher.is-dragging .chat-launcher-ring { animation: none; }
  @keyframes chat-ring {
    0% { transform: scale(0.9); opacity: 0.7; }
    70%, 100% { transform: scale(1.35); opacity: 0; }
  }
  .chat-launcher-dot {
    position: absolute; top: -3px; right: -3px;
    width: 14px; height: 14px; border-radius: 50%;
    background: #22c55e; border: 3px solid var(--bg);
  }
  .chat-eyes { transform-origin: 16px 14.5px; animation: chat-blink 4.5s infinite; }
  @keyframes chat-blink {
    0%, 92%, 100% { transform: scaleY(1); }
    95% { transform: scaleY(0.1); }
  }
  .chat-launcher-tip {
    position: absolute; bottom: 50%; transform: translateY(50%);
    right: calc(100% + 12px);
    white-space: nowrap; padding: 0.45rem 0.8rem; border-radius: var(--radius-pill);
    background: var(--text-h); color: var(--bg);
    font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase;
    opacity: 0; pointer-events: none;
    transition: opacity 0.25s, transform 0.4s var(--ease-out);
  }
  .chat-launcher.side-left .chat-launcher-tip { right: auto; left: calc(100% + 12px); }
  .chat-launcher:hover:not(.is-open):not(.is-dragging) .chat-launcher-tip { opacity: 1; }
  @media (hover: none) { .chat-launcher-tip { display: none; } }

  /* ── Panel ────────────────────────────────────────────────── */
  .chat-panel {
    position: fixed; z-index: 155;
    width: min(400px, calc(100vw - ${MARGIN * 2}px));
    height: 620px;
    display: flex; flex-direction: column;
    background: color-mix(in srgb, var(--bg-secondary) 92%, transparent);
    backdrop-filter: blur(18px) saturate(1.2);
    -webkit-backdrop-filter: blur(18px) saturate(1.2);
    border: 1px solid var(--border-strong);
    border-radius: 24px;
    box-shadow: 0 40px 100px -30px rgba(0,0,0,0.55);
    overflow: hidden;
  }
  .chat-panel.is-sheet {
    inset: auto 0.5rem 0.5rem 0.5rem; width: auto;
    height: min(82dvh, 640px); max-height: none;
    border-radius: 24px;
  }

  .chat-head {
    position: relative;
    display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;
    padding: 1.1rem 1rem 1rem 1.25rem;
    border-bottom: 1px solid var(--border);
    cursor: grab; user-select: none; touch-action: none;
  }
  .chat-panel.is-sheet .chat-head { cursor: default; }
  .chat-grip {
    position: absolute; top: 2px; left: 50%; transform: translateX(-50%);
    color: var(--text-dim); line-height: 0;
  }
  .chat-id { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
  .chat-avatar {
    flex: none; width: 40px; height: 40px; border-radius: 58% 42% 52% 48% / 46% 56% 44% 54%;
    display: grid; place-items: center;
    background: var(--accent); color: var(--on-accent);
  }
  .chat-avatar .chat-glyph { width: 24px; height: 24px; }
  .chat-id > div { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
  .chat-name { color: var(--text-h); font-size: 0.78rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; }
  .chat-status { display: inline-flex; align-items: center; gap: 0.4rem; color: var(--text-dim); font-size: 0.76rem; }
  .chat-status i { width: 6px; height: 6px; border-radius: 50%; background: #22c55e; box-shadow: 0 0 0 3px rgba(34,197,94,0.18); }
  .chat-actions { display: flex; gap: 0.35rem; }
  .chat-icon-btn {
    width: 36px; height: 36px; border-radius: 50%;
    display: grid; place-items: center; flex: none;
    background: transparent; color: var(--text-h);
    border: 1px solid var(--border-strong); cursor: pointer;
    transition: background 0.25s, color 0.25s, border-color 0.25s;
  }
  .chat-icon-btn:hover { background: var(--text-h); color: var(--bg); border-color: transparent; }
  .chat-icon-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  .chat-scroll {
    flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain;
    padding: 1.25rem; display: flex; flex-direction: column; gap: 1.1rem;
  }
  .chat-scroll::-webkit-scrollbar { width: 5px; }
  .chat-scroll::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }

  .chat-msg { display: flex; flex-direction: column; gap: 0.4rem; max-width: 100%; }
  .chat-msg.is-user { align-items: flex-end; }
  .chat-msg.is-bot {
    padding-inline-start: 0.9rem;
    border-inline-start: 2px solid var(--accent);
  }
  .chat-hello {
    font-family: var(--display); font-size: 1.2rem; line-height: 1.3; letter-spacing: -0.02em;
    color: var(--text-h); font-weight: 500;
  }
  .chat-bubble {
    max-width: 85%;
    background: var(--text-h); color: var(--bg);
    padding: 0.65rem 0.95rem; border-radius: 18px 18px 4px 18px;
    font-size: 0.9rem; line-height: 1.55; overflow-wrap: anywhere;
  }
  [dir="rtl"] .chat-bubble { border-radius: 18px 18px 18px 4px; }

  .chat-md { color: var(--text); font-size: 0.9rem; line-height: 1.65; display: flex; flex-direction: column; gap: 0.45rem; overflow-wrap: anywhere; }
  .chat-md strong { color: var(--text-h); font-weight: 600; }
  .chat-md code {
    font-family: var(--mono); font-size: 0.8em; color: var(--text-h);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    padding: 0.05em 0.4em; border-radius: 5px;
  }
  .chat-md h4 { font-family: var(--mono); font-size: 0.7rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.12em; color: var(--accent); margin-top: 0.35rem; }
  .chat-md ul, .chat-md ol { padding-inline-start: 1.1rem; display: flex; flex-direction: column; gap: 0.3rem; }
  .chat-md ul { list-style: none; padding-inline-start: 0; }
  .chat-md ul li { position: relative; padding-inline-start: 1rem; }
  .chat-md ul li::before { content: ''; position: absolute; inset-inline-start: 0; top: 0.65em; width: 6px; height: 1px; background: var(--accent); }
  .chat-md ol li::marker { color: var(--accent); font-family: var(--mono); font-size: 0.8em; }

  .chat-tools { display: flex; gap: 0.15rem; opacity: 0.55; transition: opacity 0.2s; }
  .chat-msg:hover .chat-tools, .chat-tools:focus-within { opacity: 1; }
  .chat-tools button {
    width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center;
    background: none; border: 0; color: var(--text); cursor: pointer;
    transition: color 0.2s, background 0.2s;
  }
  .chat-tools button:hover { color: var(--text-h); background: var(--border); }
  .chat-tools button.is-on { color: var(--accent); }
  .chat-tools button.is-off { color: #ef4444; }

  .chat-typing { flex-direction: row; align-items: flex-end; gap: 4px; height: 26px; }
  .chat-typing span {
    width: 4px; height: 8px; border-radius: 2px; background: var(--accent);
    animation: chat-bars 0.9s var(--ease-in-out) infinite;
  }
  .chat-typing span:nth-child(2) { animation-delay: 0.12s; }
  .chat-typing span:nth-child(3) { animation-delay: 0.24s; }
  @keyframes chat-bars { 0%, 100% { height: 6px; } 50% { height: 20px; } }

  .chat-suggest { margin-top: auto; display: flex; flex-direction: column; gap: 0.5rem; }
  .chat-suggest-k { color: var(--text-dim); font-size: 0.68rem; letter-spacing: 0.12em; text-transform: uppercase; }
  .chat-suggest ol { list-style: none; border-top: 1px solid var(--border); }
  .chat-suggest button {
    width: 100%; display: flex; align-items: baseline; gap: 0.75rem;
    padding: 0.7rem 0; background: none; border: 0; border-bottom: 1px solid var(--border);
    color: var(--text-h); text-align: start; cursor: pointer;
    font-family: inherit; font-size: 0.9rem; line-height: inherit;
    transition: color 0.25s, padding 0.4s var(--ease-out);
  }
  .chat-suggest button .t-mono { color: var(--accent); font-size: 0.68rem; }
  .chat-suggest button:hover { color: var(--accent); padding-inline-start: 0.4rem; }

  .chat-input {
    position: relative;
    display: flex; align-items: center; gap: 0.5rem;
    padding: 0.75rem 0.75rem 0.75rem 0.9rem;
    border-top: 1px solid var(--border);
  }
  .chat-input input {
    flex: 1; min-width: 0;
    background: transparent; border: 0; outline: none;
    color: var(--text-h); font: inherit; font-size: 0.95rem;
    padding: 0.6rem 0.25rem;
  }
  .chat-input input::placeholder { color: var(--text-dim); }
  .chat-input:focus-within { box-shadow: inset 0 2px 0 -1px var(--accent); }
  .chat-mic.is-live { background: #ef4444; color: #fff; border-color: transparent; animation: chat-live 1.2s infinite; }
  @keyframes chat-live { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.5); } 100% { box-shadow: 0 0 0 10px rgba(239,68,68,0); } }
  .chat-send {
    width: 40px; height: 40px; border-radius: 50%; flex: none;
    display: grid; place-items: center;
    background: var(--accent); color: var(--on-accent);
    border: 0; cursor: pointer;
    transition: transform 0.3s var(--ease-out), opacity 0.2s;
  }
  .chat-send:hover:not(:disabled) { transform: translateY(-2px); }
  .chat-send:disabled { opacity: 0.35; cursor: not-allowed; }
  .chat-voice-err {
    position: absolute; bottom: calc(100% + 6px); inset-inline: 0.75rem;
    padding: 0.5rem 0.75rem; border-radius: 10px;
    background: var(--text-h); color: var(--bg); font-size: 0.8rem;
  }

  :lang(ur) .chat-md, :lang(ur) .chat-hello, :lang(ur) .chat-bubble { line-height: 2; }

  @media (prefers-reduced-motion: reduce) {
    .chat-launcher, .chat-launcher-ring, .chat-eyes, .chat-typing span { animation: none; }
  }
`;
