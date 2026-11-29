import { useCallback, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { isComplexScript } from '../../lib/motion';

const GLYPHS = '!<>-_\\/[]{}=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * "Decoding" text effect for small mono labels. Letters start as random
 * glyphs and lock in from left to right. Re-plays on hover when `hover` is set.
 */
export default function ScrambleText({ text = '', as = 'span', duration = 900, delay = 0, hover = false, className, style }) {
  const Tag = as;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const skip = reduce || isComplexScript(text);
  const [out, setOut] = useState('');
  const raf = useRef(0);

  const run = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const start = performance.now() + delay;
    const chars = Array.from(text);
    const tick = (now) => {
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      const locked = Math.floor(p * chars.length);
      setOut(chars.map((c, i) => {
        if (c === ' ' || i < locked) return c;
        if (now < start) return '';
        return GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }).join(''));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [text, delay, duration]);

  useEffect(() => {
    if (skip || !inView) return;
    run();
    return () => cancelAnimationFrame(raf.current);
  }, [inView, skip, run]);

  const shown = skip ? text : out;

  return (
    <Tag
      ref={ref}
      className={className}
      style={style}
      aria-label={text}
      onMouseEnter={hover && !skip ? run : undefined}
    >
      <span aria-hidden="true">{shown || '\u00A0'}</span>
    </Tag>
  );
}
