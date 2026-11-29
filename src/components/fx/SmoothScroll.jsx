import { useEffect } from 'react';
import Lenis from 'lenis';
import { prefersReducedMotion } from '../../lib/motion';

/**
 * Mounts Lenis smooth scrolling for the page.
 * - Skipped for reduced-motion users.
 * - Modals keep native scrolling: anything inside [role="dialog"],
 *   .games-fullscreen or [data-lenis-prevent] is ignored by Lenis.
 * - When a modal locks the page (body overflow: hidden), Lenis is stopped so
 *   the page underneath can't drift.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      allowNestedScroll: true,
      prevent: (node) => node instanceof Element && (
        node.hasAttribute('data-lenis-prevent') ||
        node.getAttribute('role') === 'dialog' ||
        node.classList.contains('games-fullscreen')
      ),
    });
    window.__lenis = lenis;

    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });

    // Only the body is checked: Lenis itself puts overflow:hidden on <html>
    // while stopped, so watching <html> would keep it stopped forever.
    const syncLock = () => {
      if (getComputedStyle(document.body).overflow === 'hidden') lenis.stop();
      else lenis.start();
    };
    const mo = new MutationObserver(syncLock);
    mo.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });

    return () => {
      mo.disconnect();
      cancelAnimationFrame(raf);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);

  return null;
}
