import { motion, useReducedMotion } from 'framer-motion';
import { Fragment, useMemo, useState } from 'react';
import { EASE_OUT, isComplexScript } from '../../lib/motion';

/**
 * Masked split-text reveal for headlines.
 *
 * - `text` may wrap words in *asterisks* to render them in the italic serif
 *   accent face, e.g. "Things I've *built*".
 * - `by="chars"` animates letter by letter, `by="words"` word by word.
 *   Hindi, Kannada and Urdu always fall back to words (see isComplexScript).
 * - `trigger="inView"` plays once when scrolled into view; `"mount"` plays
 *   immediately (used above the fold).
 */
export default function SplitText({
  text = '',
  as = 'span',
  by = 'chars',
  delay = 0,
  stagger,
  duration = 1,
  trigger = 'inView',
  amount = 0.4,
  className,
  style,
  dir,
  accentClassName = 't-serif',
}) {
  const reduce = useReducedMotion();
  // Masks clip only while the reveal plays. Afterwards they open up, so tall
  // marks (Devanagari/Kannada vowel signs, Nastaliq strokes) aren't cut off.
  // Keyed on text: a language switch remounts the Tag below and resets this.
  const [done, setDone] = useState({ text: null });
  const isDone = done.text === text;
  const Tag = motion[as] ?? motion.span;
  const mode = isComplexScript(text) ? 'words' : by;
  const step = stagger ?? (mode === 'chars' ? 0.028 : 0.07);

  // Parse *accent* segments, then split into words (keeping spaces).
  const words = useMemo(() => {
    const out = [];
    text.split(/(\*[^*]+\*)/).forEach(seg => {
      if (!seg) return;
      const accent = seg.startsWith('*') && seg.endsWith('*');
      const clean = accent ? seg.slice(1, -1) : seg;
      clean.split(/(\s+)/).forEach(w => {
        if (!w) return;
        out.push({ w, accent, space: /^\s+$/.test(w) });
      });
    });
    return out;
  }, [text]);

  const plain = text.replace(/\*/g, '');

  if (reduce) {
    return (
      <Tag className={className} style={style} dir={dir}>
        {words.map((t, i) => t.space ? <Fragment key={i}>{t.w}</Fragment> : (
          <span key={i} className={t.accent ? accentClassName : undefined}>{t.w}</span>
        ))}
      </Tag>
    );
  }

  const unit = {
    hidden: { y: '115%', rotate: 7 },
    show: { y: '0%', rotate: 0, transition: { duration, ease: EASE_OUT } },
  };

  // The last animated unit tells us the whole reveal has finished
  let lastWord = -1;
  words.forEach((t, i) => { if (!t.space) lastWord = i; });
  const finish = (def) => { if (def === 'show') setDone({ text }); };

  const playProps = trigger === 'mount'
    ? { initial: 'hidden', animate: 'show' }
    : { initial: 'hidden', whileInView: 'show', viewport: { once: true, amount } };

  return (
    <Tag
      // A new key remounts the headline when its text changes (language
      // switch), so the entrance replays instead of leaving new words hidden.
      key={text}
      className={[className, isDone ? 'split-done' : ''].filter(Boolean).join(' ') || undefined}
      style={style}
      dir={dir}
      aria-label={plain}
      variants={{ show: { transition: { staggerChildren: step, delayChildren: delay } } }}
      {...playProps}
    >
      {words.map((t, i) => {
        if (t.space) return <Fragment key={i}> </Fragment>;
        const cls = t.accent ? accentClassName : undefined;
        if (mode === 'words') {
          return (
            <span key={i} className="split-mask" aria-hidden="true">
              <motion.span className={`split-unit ${cls ?? ''}`} variants={unit} onAnimationComplete={i === lastWord ? finish : undefined}>{t.w}</motion.span>
            </span>
          );
        }
        // Keep each word on one line; split it into letters inside.
        return (
          // direction: ltr keeps the letters of a Latin word in order on RTL
          // pages (each letter is its own inline-block, which bidi reorders).
          <span key={i} aria-hidden="true" className={cls} style={{ display: 'inline-block', whiteSpace: 'nowrap', direction: 'ltr' }}>
            {Array.from(t.w).map((c, j, arr) => (
              <span key={j} className="split-mask">
                <motion.span className="split-unit" variants={unit} onAnimationComplete={i === lastWord && j === arr.length - 1 ? finish : undefined}>{c}</motion.span>
              </span>
            ))}
          </span>
        );
      })}
    </Tag>
  );
}
