import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { EASE_OUT } from '../../lib/motion';

/**
 * Counts the numeric part of a value like "50+" or "30%" up from zero the
 * first time it scrolls into view. Non-numeric prefixes and suffixes stay.
 */
export default function CountUp({ value, duration = 1.8, className, style }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const match = String(value).match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const target = match ? parseFloat(match[2]) : 0;
  const hasNumber = Boolean(match);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView || !hasNumber || reduce) return;
    const controls = animate(0, target, { duration, ease: EASE_OUT, onUpdate: v => setN(v) });
    return () => controls.stop();
  }, [inView, target, duration, reduce, hasNumber]);

  if (!match) return <span className={className} style={style}>{value}</span>;
  const shown = reduce ? target : Math.round(n);
  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums', ...style }} aria-label={String(value)}>
      {match[1]}{shown}{match[3]}
    </span>
  );
}
