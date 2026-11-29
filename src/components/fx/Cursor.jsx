import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { isFinePointer, prefersReducedMotion } from '../../lib/motion';

/**
 * Custom cursor: a small dot that tracks the pointer exactly and a ring that
 * trails it on a spring. Over links/buttons the ring grows; elements with
 * data-cursor="Label" show that label inside the ring.
 * Only mounts on devices with a fine pointer and without reduced motion.
 */
export default function Cursor() {
  const [enabled] = useState(() => isFinePointer() && !prefersReducedMotion());
  const [state, setState] = useState({ hover: false, label: '', down: false, hidden: true });
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 380, damping: 32, mass: 0.6 });
  const ry = useSpring(y, { stiffness: 380, damping: 32, mass: 0.6 });

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add('has-custom-cursor');

    const evaluate = (target) => {
      const labelled = target?.closest('[data-cursor]');
      const interactive = target?.closest('a, button, [role="button"], input, textarea, select, label, [data-cursor]');
      // Text fields keep a normal I-beam feel: shrink rather than grow
      const typing = target?.closest('input, textarea');
      setState(s => {
        const next = {
          hover: !!interactive && !typing,
          label: labelled?.getAttribute('data-cursor') || '',
          down: s.down,
          hidden: false,
        };
        return (next.hover === s.hover && next.label === s.label && !s.hidden) ? s : next;
      });
    };
    const onMove = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
      evaluate(e.target instanceof Element ? e.target : null);
    };
    const onDown = () => setState(s => ({ ...s, down: true }));
    // A click often opens a modal or moves content under a still pointer;
    // re-check what's under it so a stale label like "Open" doesn't linger.
    let raf = 0;
    const onUp = () => {
      setState(s => ({ ...s, down: false }));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => requestAnimationFrame(() => {
        evaluate(document.elementFromPoint(x.get(), y.get()));
      }));
    };
    const onLeave = () => setState(s => ({ ...s, hidden: true }));

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const size = state.label ? 84 : state.hover ? 54 : 34;

  // The motion.div only carries position (x/y). Size, colour and press
  // scale live on the inner element so CSS transitions don't fight the
  // transform Framer Motion writes every frame.
  const anchor = { position: 'fixed', left: 0, top: 0, width: 0, height: 0, pointerEvents: 'none' };

  return (
    <>
      <motion.div aria-hidden="true" style={{ ...anchor, zIndex: 10000, x: rx, y: ry }}>
        <div style={{
          position: 'absolute', left: -size / 2, top: -size / 2,
          width: size, height: size, borderRadius: '50%',
          border: state.label ? '1px solid transparent' : '1px solid var(--text-h)',
          background: state.label ? 'var(--accent)' : state.hover ? 'color-mix(in srgb, var(--accent) 18%, transparent)' : 'transparent',
          color: 'var(--on-accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 600,
          letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap',
          opacity: state.hidden ? 0 : 1,
          transform: `scale(${state.down ? 0.82 : 1})`,
          transition: 'width 0.35s var(--ease-out), height 0.35s var(--ease-out), left 0.35s var(--ease-out), top 0.35s var(--ease-out), background 0.3s, border-color 0.3s, opacity 0.3s, transform 0.2s',
        }}>
          {state.label}
        </div>
      </motion.div>
      <motion.div aria-hidden="true" style={{ ...anchor, zIndex: 10001, x, y }}>
        <div style={{
          position: 'absolute', left: -3, top: -3, width: 6, height: 6, borderRadius: '50%',
          background: 'var(--accent)',
          opacity: state.hidden || state.label ? 0 : 1,
          transition: 'opacity 0.2s',
        }} />
      </motion.div>
    </>
  );
}
