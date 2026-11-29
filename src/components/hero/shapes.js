/*
 * Point-cloud targets for the hero morph. Each shape is a list of outline
 * polylines and filled regions in world units (roughly 2.4 tall, centred on
 * the origin). buildShape() distributes N points across them by length/area
 * and returns a shuffled Float32Array so the swarm travels chaotically
 * between shapes instead of sliding in rows.
 *
 * Order matches hero.rotating in the locale files:
 *   0 scalable web apps  -> browser window
 *   1 Flutter mobile apps -> phone
 *   2 REST APIs           -> service network
 *   3 fast interfaces     -> lightning bolt with speed lines
 *   4 MERN products       -> database stack
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

/* ── Primitive builders (return { type, ... }) ───────────────────────── */
const line = (x1, y1, x2, y2) => ({ type: 'line', pts: [[x1, y1], [x2, y2]], closed: false });

function arc(cx, cy, rx, ry, a0, a1, segs = 40) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = a0 + (a1 - a0) * (i / segs);
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}
const circle = (cx, cy, r) => ({ type: 'line', pts: arc(cx, cy, r, r, 0, TAU, 48), closed: true });
const ellipse = (cx, cy, rx, ry, a0 = 0, a1 = TAU) => ({ type: 'line', pts: arc(cx, cy, rx, ry, a0, a1, 64), closed: false });

function roundedRect(cx, cy, w, h, r) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  const pts = [
    ...arc(x1 - r, y1 - r, r, r, 0, Math.PI / 2, 8),
    ...arc(x0 + r, y1 - r, r, r, Math.PI / 2, Math.PI, 8),
    ...arc(x0 + r, y0 + r, r, r, Math.PI, Math.PI * 1.5, 8),
    ...arc(x1 - r, y0 + r, r, r, Math.PI * 1.5, TAU, 8),
  ];
  return { type: 'line', pts, closed: true };
}

const fillRect = (cx, cy, w, h, density = 1) => ({ type: 'fill', area: w * h * density, sample: () => [cx + rand(-w / 2, w / 2), cy + rand(-h / 2, h / 2)] });
const fillCircle = (cx, cy, r, density = 1) => ({
  type: 'fill', area: Math.PI * r * r * density,
  sample: () => { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r; return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; },
});

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function fillPolygon(poly, density = 1) {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // rough area via shoelace for weighting
  let area = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) area += (poly[j][0] + poly[i][0]) * (poly[j][1] - poly[i][1]);
  return {
    type: 'fill', area: Math.abs(area / 2) * density,
    sample: () => {
      for (let k = 0; k < 50; k++) {
        const x = rand(minX, maxX), y = rand(minY, maxY);
        if (inPolygon(x, y, poly)) return [x, y];
      }
      return poly[0];
    },
  };
}

/* ── Shapes ───────────────────────────────────────────────────────────── */
function browser() {
  const items = [
    roundedRect(0, 0, 3.0, 2.1, 0.14),
    line(-1.5, 0.72, 1.5, 0.72),
    fillCircle(-1.3, 0.88, 0.045, 3), fillCircle(-1.16, 0.88, 0.045, 3), fillCircle(-1.02, 0.88, 0.045, 3),
    roundedRect(0.2, 0.88, 1.5, 0.14, 0.07),
    // hero block + headline lines + button
    fillRect(-0.68, 0.33, 1.2, 0.5, 0.55),
    line(0.15, 0.5, 1.3, 0.5), line(0.15, 0.37, 1.05, 0.37), line(0.15, 0.24, 0.8, 0.24),
    roundedRect(0.4, 0.06, 0.5, 0.13, 0.065),
    // three cards
    ...[-0.95, 0, 0.95].flatMap(x => [
      roundedRect(x, -0.55, 0.8, 0.66, 0.06),
      line(x - 0.3, -0.42, x + 0.25, -0.42),
      line(x - 0.3, -0.56, x + 0.1, -0.56),
      fillRect(x, -0.75, 0.6, 0.12, 0.8),
    ]),
  ];
  return items;
}

function phone() {
  const items = [
    roundedRect(0, 0, 1.3, 2.5, 0.22),
    roundedRect(0, 1.08, 0.36, 0.08, 0.04),
    line(-0.2, -1.13, 0.2, -1.13),
    // profile header
    circle(-0.33, 0.74, 0.14), fillCircle(-0.33, 0.74, 0.07, 2),
    line(-0.1, 0.8, 0.45, 0.8), line(-0.1, 0.68, 0.25, 0.68),
    // feature card
    roundedRect(0, 0.25, 1.02, 0.5, 0.08), fillRect(-0.2, 0.25, 0.5, 0.26, 0.7),
    // list rows
    ...[-0.22, -0.47, -0.72].flatMap(y => [circle(-0.38, y, 0.07), line(-0.22, y + 0.03, 0.42, y + 0.03), line(-0.22, y - 0.05, 0.15, y - 0.05)]),
    // tab bar
    line(-0.65, -0.93, 0.65, -0.93),
    ...[-0.42, -0.14, 0.14, 0.42].map(x => fillCircle(x, -1.02, 0.04, 3)),
  ];
  return items;
}

function network() {
  const items = [circle(0, 0, 0.34), fillCircle(0, 0, 0.2, 1.4)];
  const nodes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 6;
    nodes.push([Math.cos(a) * 1.25, Math.sin(a) * 1.05]);
  }
  nodes.forEach(([x, y], i) => {
    items.push(circle(x, y, 0.17), fillCircle(x, y, 0.07, 3));
    const d = Math.hypot(x, y), ux = x / d, uy = y / d;
    items.push(line(ux * 0.38, uy * 0.38, x - ux * 0.2, y - uy * 0.2));
    const [nx, ny] = nodes[(i + 1) % 6];
    if (i % 2 === 0) items.push(line(x + (nx - x) * 0.17, y + (ny - y) * 0.17, nx - (nx - x) * 0.17, ny - (ny - y) * 0.17));
  });
  // braces around the hub: "{ }"
  items.push(ellipse(-0.1, 0, 0.12, 0.2, Math.PI * 0.55, Math.PI * 1.45));
  items.push(ellipse(0.1, 0, 0.12, 0.2, -Math.PI * 0.45, Math.PI * 0.45));
  return items;
}

function bolt() {
  const poly = [[0.35, 1.25], [-0.5, -0.05], [0.02, -0.05], [-0.2, -1.25], [0.68, 0.15], [0.14, 0.15]];
  return [
    { type: 'line', pts: poly, closed: true },
    fillPolygon(poly, 0.45),
    line(-1.55, 0.62, -0.75, 0.62),
    line(-1.35, 0.25, -0.55, 0.25),
    line(-1.7, -0.12, -0.75, -0.12),
    line(-1.25, -0.5, -0.65, -0.5),
    circle(0.1, 0, 1.45),
  ];
}

function database() {
  const rx = 1.0, ry = 0.28, top = 0.95, bands = [0.3, -0.35, -1.0];
  const items = [
    ellipse(0, top, rx, ry),
    line(-rx, top, -rx, bands[2]),
    line(rx, top, rx, bands[2]),
  ];
  // only the front (lower) half of each band ellipse is visible
  bands.forEach(y => items.push(ellipse(0, y, rx, ry, Math.PI, TAU)));
  // status LEDs and label lines on each layer
  [0.62, -0.03, -0.68].forEach(y => {
    items.push(fillCircle(0.65, y - 0.12, 0.045, 3), fillCircle(0.8, y - 0.1, 0.045, 3));
    items.push(line(-0.7, y - 0.12, -0.15, y - 0.14));
  });
  return items;
}

export const SHAPES = [browser, phone, network, bolt, database];

/* ── Sampling ─────────────────────────────────────────────────────────── */
function polyLength(pts, closed) {
  let len = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    len += Math.hypot(x2 - x1, y2 - y1);
  }
  return len;
}

function samplePolyline(pts, closed, count, out) {
  const segs = [];
  const n = closed ? pts.length : pts.length - 1;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push([a, b, l]);
    total += l;
  }
  for (let k = 0; k < count; k++) {
    let t = Math.random() * total;
    let s = segs[0];
    for (const seg of segs) { if (t <= seg[2]) { s = seg; break; } t -= seg[2]; }
    const f = s[2] ? t / s[2] : 0;
    const [a, b] = s;
    // slight perpendicular jitter gives the stroke a soft, hand-drawn width
    const nx = -(b[1] - a[1]) / (s[2] || 1), ny = (b[0] - a[0]) / (s[2] || 1);
    const j = rand(-0.014, 0.014);
    out.push([a[0] + (b[0] - a[0]) * f + nx * j, a[1] + (b[1] - a[1]) * f + ny * j]);
  }
}

const FILL_DENSITY = 0.35; // fills read as soft tone, outlines carry the shape

export function buildShape(index, count, scale = 1) {
  const items = SHAPES[index % SHAPES.length]();
  const weights = items.map(it => it.type === 'line' ? polyLength(it.pts, it.closed) : it.area * FILL_DENSITY);
  const total = weights.reduce((a, b) => a + b, 0);
  const pts = [];
  items.forEach((it, i) => {
    const c = Math.round((weights[i] / total) * count);
    if (!c) return;
    if (it.type === 'line') samplePolyline(it.pts, it.closed, c, pts);
    else for (let k = 0; k < c; k++) pts.push(it.sample());
  });
  // fix rounding drift
  while (pts.length < count) pts.push(pts[(Math.random() * pts.length) | 0]);
  pts.length = count;

  // shuffle so index pairs between shapes are random
  for (let i = pts.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }

  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = pts[i][0] * scale;
    arr[i * 3 + 1] = pts[i][1] * scale;
    arr[i * 3 + 2] = rand(-0.07, 0.07);
  }
  return arr;
}
