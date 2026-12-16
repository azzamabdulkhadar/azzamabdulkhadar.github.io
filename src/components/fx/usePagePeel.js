import { useCallback, useEffect, useRef } from 'react';
import { animate } from 'framer-motion';

/*
 * Page peel for a modal "sheet".
 *
 * The bottom-right corner C of the sheet is pulled to a point P. The fold line is
 * the perpendicular bisector of C–P: everything on C's side of it is cut from the
 * page (clip-path) and drawn again, mirrored across the fold, as the paper's back
 * (the "flap"). Works on the live DOM, so there is no screenshot and no delay.
 *
 * - Rest: a small dog-ear, which grows on hover.
 * - Drag the corner: the page follows the pointer; release past ~30% to close.
 * - requestClose(): the same peel, played programmatically.
 * - Opening plays the peel in reverse (the sheet lays down).
 */

const EAR = 22;
const EAR_HOVER = 44;
const DONE_AT = 0.16; // fraction of the full pull (about a third of the sheet) that closes on release

const ease = [0.65, 0, 0.35, 1];
const easeOut = [0.16, 1, 0.3, 1];

// Keep the part of `poly` where s * (X - m)·n >= 0 (Sutherland–Hodgman, one plane).
function clipHalf(poly, n, m, s) {
  const f = ([x, y]) => s * ((x - m[0]) * n[0] + (y - m[1]) * n[1]);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

const toPolygon = (pts, ox = 0, oy = 0) =>
  `polygon(${pts.map(([x, y]) => `${(x + ox).toFixed(1)}px ${(y + oy).toFixed(1)}px`).join(', ')})`;

export default function usePagePeel({ onClose, reduce }) {
  const overlayRef = useRef(null);
  const sheetRef = useRef(null);
  const pageRef = useRef(null);
  const flapWrapRef = useRef(null);
  const flapRef = useRef(null);
  const bandRef = useRef(null);

  const pos = useRef(null); // current P, in sheet-local px
  const anim = useRef(null);
  const closing = useRef(false);
  const drag = useRef(null);
  const ear = useRef(EAR);

  const size = () => {
    const el = pageRef.current;
    return el ? [el.offsetWidth, el.offsetHeight] : [0, 0];
  };

  // Unit vector from C (bottom-right) toward the top-left corner.
  const diag = (W, H) => {
    const L = Math.hypot(W, H) || 1;
    return [-W / L, -H / L];
  };
  const restPoint = (W, H, e = ear.current) => {
    const u = diag(W, H);
    return [W + u[0] * e * 2, H + u[1] * e * 2];
  };
  // Pulling C this far moves the fold past the top-left corner: the page is gone.
  const endPoint = (W, H) => [-1.14 * W, -1.14 * H];

  const render = useCallback((P) => {
    pos.current = P;
    const page = pageRef.current;
    const flap = flapRef.current;
    const wrap = flapWrapRef.current;
    const band = bandRef.current;
    const sheet = sheetRef.current;
    if (!page || !flap || !wrap || !band || !sheet) return;

    const [W, H] = size();
    const dx = P[0] - W;
    const dy = P[1] - H;
    const L = Math.hypot(dx, dy);
    if (L < 0.5) {
      page.style.clipPath = '';
      wrap.style.display = 'none';
      return;
    }
    const n = [dx / L, dy / L];
    const M = [(W + P[0]) / 2, (H + P[1]) / 2];
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];

    const kept = clipHalf(rect, n, M, 1);
    page.style.clipPath = kept.length > 2 ? toPolygon(kept) : 'polygon(0 0, 0 0, 0 0)';

    const folded = clipHalf(rect, n, M, -1).map(([x, y]) => {
      const k = (x - M[0]) * n[0] + (y - M[1]) * n[1];
      return [x - 2 * k * n[0], y - 2 * k * n[1]];
    });
    if (folded.length < 3) {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'block';
    // The flap box is 3W x 3H, offset by (-W, -H), so mirrored points may land outside the sheet.
    flap.style.clipPath = toPolygon(folded, W, H);

    // Shading band: its top edge sits on the fold, its "down" points along n (over the flap).
    const B = 2.4 * Math.hypot(W, H);
    const theta = Math.atan2(-n[0], n[1]);
    band.style.width = `${B}px`;
    band.style.height = `${B}px`;
    band.style.transform = `translate(${M[0] + W - B / 2}px, ${M[1] + H}px) rotate(${theta}rad)`;
    const tip = Math.max(L / 2, 1);
    band.style.backgroundImage = `linear-gradient(to bottom,
      var(--pf-crease) 0px, var(--pf-hi) ${Math.min(8, tip * 0.15)}px,
      var(--pf-base) ${tip * 0.45}px, var(--pf-deep) ${tip}px)`;

    // Fade near the end of a full pull.
    const [Ex, Ey] = endPoint(W, H);
    const p = Math.min(1, L / Math.hypot(Ex - W, Ey - H));
    // (A drop-shadow filter on this oversized, clipped box stops Chrome painting it; the band's gradient does the shading.)
    wrap.style.opacity = p > 0.72 ? String(Math.max(0, 1 - (p - 0.72) / 0.28)) : '1';

    sheet.classList.toggle('is-peeling', L > ear.current * 2 + 2);
    if (overlayRef.current) {
      overlayRef.current.style.opacity = String(1 - Math.max(0, (p - 0.45) / 0.55));
    }
  }, []);

  const stop = () => {
    anim.current?.stop();
    anim.current = null;
  };

  // Move P from its current position to `to`, bowing slightly sideways like cloth.
  const tween = useCallback((to, { duration, curve = ease, arc = 0, onDone } = {}) => {
    stop();
    const from = pos.current ?? to;
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const perp = [-dy / len, dx / len];
    anim.current = animate(0, 1, {
      duration,
      ease: curve,
      onUpdate: (t) => {
        const bow = Math.sin(Math.PI * t) * arc;
        render([from[0] + dx * t + perp[0] * bow, from[1] + dy * t + perp[1] * bow]);
      },
      onComplete: () => { anim.current = null; onDone?.(); },
    });
  }, [render]);

  const requestClose = useCallback(() => {
    if (reduce) { onClose(); return; }
    if (closing.current) return;
    closing.current = true;
    const [W, H] = size();
    tween(endPoint(W, H), {
      duration: 0.95,
      curve: [0.55, 0.05, 0.35, 1],
      arc: Math.hypot(W, H) * 0.09,
      onDone: onClose,
    });
  }, [onClose, reduce, tween]);

  // Open: start fully peeled and lay the sheet down. Keep the ear in place on resize.
  useEffect(() => {
    if (reduce) return undefined;
    const [W, H] = size();
    render(endPoint(W, H));
    tween(restPoint(W, H), { duration: 1.05, curve: easeOut, arc: -Math.hypot(W, H) * 0.06 });

    const onResize = () => {
      if (closing.current || drag.current || anim.current) return;
      const [w, h] = size();
      render(restPoint(w, h));
    };
    window.addEventListener('resize', onResize);
    return () => { stop(); window.removeEventListener('resize', onResize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const setEar = (e) => {
    if (reduce || closing.current || drag.current) return;
    ear.current = e;
    const [W, H] = size();
    tween(restPoint(W, H), { duration: 0.45, curve: easeOut });
  };

  const handleProps = reduce ? { onClick: onClose } : {
    onPointerEnter: () => setEar(EAR_HOVER),
    onPointerLeave: () => setEar(EAR),
    onPointerDown: (e) => {
      if (closing.current) return;
      stop();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = {
        x: e.clientX, y: e.clientY, P: pos.current, moved: 0,
        t: performance.now(), vx: 0, vy: 0,
      };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d) return;
      const now = performance.now();
      const dt = Math.max(1, now - d.t);
      const ddx = e.clientX - d.x;
      const ddy = e.clientY - d.y;
      d.vx = ddx / dt; d.vy = ddy / dt; d.t = now;
      d.x = e.clientX; d.y = e.clientY;
      d.moved += Math.hypot(ddx, ddy);
      d.P = [d.P[0] + ddx, d.P[1] + ddy];
      render(d.P);
    },
    onPointerUp: () => {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      if (d.moved < 5) { requestClose(); return; } // a tap on the dog-ear closes
      const [W, H] = size();
      const [Ex, Ey] = endPoint(W, H);
      const full = Math.hypot(Ex - W, Ey - H);
      const L = Math.hypot(pos.current[0] - W, pos.current[1] - H);
      const u = diag(W, H);
      const flick = d.vx * u[0] + d.vy * u[1]; // px/ms toward the top-left
      if (L / full > DONE_AT || flick > 0.9) requestClose();
      else tween(restPoint(W, H), { duration: 0.55, curve: easeOut });
    },
    onPointerCancel: () => {
      drag.current = null;
      const [W, H] = size();
      tween(restPoint(W, H), { duration: 0.4, curve: easeOut });
    },
  };

  return { overlayRef, sheetRef, pageRef, flapWrapRef, flapRef, bandRef, requestClose, handleProps };
}
