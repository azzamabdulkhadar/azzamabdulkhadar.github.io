// Canvas helpers shared by the Dino and Flappy games.

/** Reads the theme tokens the canvas needs, from the element's computed style. */
export function readCanvasTheme(el) {
  const cs = getComputedStyle(el);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    bg: v('--bg') || '#08080b',
    bg2: v('--bg-secondary') || '#0e0e13',
    border: v('--border-strong') || 'rgba(255,255,255,0.2)',
    borderSoft: v('--border') || 'rgba(255,255,255,0.1)',
    text: v('--text') || '#9b9aa6',
    textH: v('--text-h') || '#f2f0ea',
    dim: v('--text-dim') || '#5f5e69',
    accent: v('--accent') || '#c6f432',
    onAccent: v('--on-accent') || '#0a0a0d',
    accent2: v('--accent-2') || '#8b7bff',
    accent3: v('--accent-3') || '#ff6b3d',
    display: "'Bricolage Grotesque', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  };
}

/** Centered kicker + title + subtitle drawn on the canvas (start / game over / paused). */
export function drawCanvasCard(ctx, c, W, H, { kicker, title, sub, dim = false }) {
  // The canvas is scaled down to fit narrow screens; grow the text to match
  // so it stays readable (1 on desktop, up to ~1.9 on phones).
  const shown = ctx.canvas.clientWidth || W;
  const k = Math.min(1.9, Math.max(1, (W / shown) * 0.55));
  const small = Math.min(2.4, k * 1.3);
  if (dim) {
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (kicker) {
    ctx.fillStyle = c.accent;
    ctx.font = `500 ${Math.round(13 * small)}px ${c.mono}`;
    ctx.fillText(kicker.toUpperCase().split('').join('\u200A'), W / 2, H / 2 - 30 - 20 * k);
  }
  ctx.fillStyle = c.textH;
  ctx.font = `700 ${Math.round(46 * k)}px ${c.display}`;
  ctx.fillText(title, W / 2, H / 2 - 4);
  if (sub) {
    ctx.fillStyle = c.text;
    ctx.font = `400 ${Math.round(15 * small)}px ${c.mono}`;
    ctx.fillText(sub, W / 2, H / 2 + 12 + 16 * small);
  }
}
