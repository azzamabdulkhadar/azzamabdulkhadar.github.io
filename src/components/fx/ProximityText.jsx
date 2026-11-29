import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT, isFinePointer } from '../../lib/motion';

/**
 * Headline whose letters react to the cursor through the variable font axes
 * of Bricolage Grotesque: letters near the pointer get heavier and wider,
 * letters far away relax. Also plays a masked letter-by-letter entrance.
 *
 * Only intended for short Latin strings (the hero name).
 */
export default function ProximityText({
  text,
  radius = 260,
  from = { wght: 300, wdth: 80 },
  to = { wght: 800, wdth: 100 },
  delay = 0,
  className,
  style,
  charClassName,
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || !isFinePointer()) return;
    const root = ref.current;
    if (!root) return;
    const chars = Array.from(root.querySelectorAll('[data-prox]'));
    const mouse = { x: -9999, y: -9999 };
    const current = chars.map(() => 0);
    let raf = 0;
    let running = false;

    const frame = () => {
      let moving = false;
      chars.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(mouse.x - cx, mouse.y - cy);
        const target = Math.max(0, 1 - d / radius);
        // ease toward target so letters "breathe" rather than snap
        current[i] += (target - current[i]) * 0.14;
        if (Math.abs(target - current[i]) > 0.002) moving = true;
        const t = current[i] * current[i] * (3 - 2 * current[i]); // smoothstep
        const w = from.wght + (to.wght - from.wght) * t;
        const wd = from.wdth + (to.wdth - from.wdth) * t;
        el.style.fontVariationSettings = `'wght' ${w.toFixed(0)}, 'wdth' ${wd.toFixed(1)}`;
      });
      if (moving) raf = requestAnimationFrame(frame);
      else running = false;
    };

    // Skip the per-frame layout reads while the text is off screen
    let inView = false;
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; });
    io.observe(root);

    const onMove = (e) => {
      if (!inView) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!running) { running = true; raf = requestAnimationFrame(frame); }
    };
    const onLeave = () => {
      mouse.x = -9999; mouse.y = -9999;
      if (!running) { running = true; raf = requestAnimationFrame(frame); }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [reduce, radius, from.wght, from.wdth, to.wght, to.wdth]);

  const base = `'wght' ${from.wght}, 'wdth' ${from.wdth}`;

  return (
    <span ref={ref} className={className} style={{ direction: 'ltr', unicodeBidi: 'isolate', ...style }} aria-label={text}>
      {Array.from(text).map((c, i) => c === ' ' ? (
        <span key={i} aria-hidden="true"> </span>
      ) : (
        <span key={i} className="split-mask" aria-hidden="true">
          <motion.span
            data-prox=""
            className={`split-unit ${charClassName ?? ''}`}
            style={{ fontVariationSettings: base, transition: 'color 0.3s' }}
            initial={reduce ? false : { y: '110%', rotate: 10 }}
            animate={{ y: '0%', rotate: 0 }}
            transition={{ duration: 1.15, ease: EASE_OUT, delay: delay + i * 0.045 }}
          >
            {c}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
