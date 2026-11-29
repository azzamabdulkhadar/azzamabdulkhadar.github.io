import { motion, useScroll, useSpring } from 'framer-motion';

/** Thin gradient bar along the top edge showing page scroll progress. */
export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 2, zIndex: 1100,
        transformOrigin: '0% 50%', scaleX,
        background: 'var(--gradient)',
      }}
    />
  );
}
