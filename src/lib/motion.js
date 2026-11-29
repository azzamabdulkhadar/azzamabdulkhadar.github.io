// Shared motion tokens and helpers. Keep these in sync with the CSS
// custom properties in index.css (--ease-out, --ease-in-out).

export const EASE_OUT = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT = [0.65, 0, 0.35, 1];

/* Devanagari, Kannada and Arabic-script letters are shaped together by the
   font (conjuncts, joining forms). Wrapping single code points in spans
   breaks that shaping, so text in those scripts is split by word only. */
const COMPLEX_SCRIPT = /[\u0590-\u08FF\u0900-\u0DFF\uFB50-\uFDFF\uFE70-\uFEFF]/;
export const isComplexScript = (text = '') => COMPLEX_SCRIPT.test(text);

/* Wraps the last word of a translated headline in *asterisks* so SplitText
   renders it in the italic serif accent, whatever the language's word order. */
export function accentLast(text = '') {
  const parts = text.trim().split(/\s+/);
  if (parts.length < 2) return `*${text.trim()}*`;
  const last = parts.pop();
  return `${parts.join(' ')} *${last}*`;
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* Scroll to a section id. Uses Lenis when it's running so the scroll eases
   the same way as wheel scrolling; otherwise native smooth scroll. */
export function scrollToId(id, offset = -72) {
  if (id === 'top') {
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.4 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  if (window.__lenis) {
    window.__lenis.scrollTo(el, { offset, duration: 1.4 });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }
}
