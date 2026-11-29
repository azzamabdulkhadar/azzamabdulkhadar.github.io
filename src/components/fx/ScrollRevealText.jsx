import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';

/**
 * Paragraph whose words light up one after another as it scrolls through
 * the viewport, like a reading cursor. Splits on whitespace only, so it is
 * safe for Hindi, Kannada and Urdu (no per-letter spans).
 */
export default function ScrollRevealText({ text = '', as = 'p', className, style, dim = 0.16 }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] });
  const Tag = as;
  const words = text.split(/\s+/).filter(Boolean);

  if (reduce) return <Tag className={className} style={style}>{text}</Tag>;

  return (
    <Tag ref={ref} className={className} style={style} aria-label={text}>
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} dim={dim}>
          {w}
        </Word>
      ))}
    </Tag>
  );
}

function Word({ children, progress, range, dim }) {
  const opacity = useTransform(progress, range, [dim, 1]);
  return (
    <>
      <motion.span aria-hidden="true" style={{ opacity }}>{children}</motion.span>{' '}
    </>
  );
}
