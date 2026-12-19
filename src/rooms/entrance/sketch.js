// Small hand-drawn helpers for the entrance (T2). Wobbly lines so shapes look sketched.

// Seeded random so a sketch looks the same every time the room is built.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Points along a rounded rect outline, each nudged a little. */
function wobblyRoundedRectPoints(x, y, w, h, r, rand, jitter = 1.2) {
  const pts = [];
  const corner = (cx, cy, a0) => {
    for (let i = 0; i <= 4; i++) {
      const a = a0 + (i / 4) * (Math.PI / 2);
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
  };
  const edge = (x0, y0, x1, y1) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14));
    for (let i = 1; i < n; i++) pts.push({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n });
  };
  corner(x + w - r, y + r, -Math.PI / 2);
  edge(x + w, y + r, x + w, y + h - r);
  corner(x + w - r, y + h - r, 0);
  edge(x + w - r, y + h, x + r, y + h);
  corner(x + r, y + h - r, Math.PI / 2);
  edge(x, y + h - r, x, y + r);
  corner(x + r, y + r, Math.PI);
  edge(x + r, y, x + w - r, y);
  return pts.map((p) => ({ x: p.x + (rand() - 0.5) * jitter * 2, y: p.y + (rand() - 0.5) * jitter * 2 }));
}

/** Draws a sketchy rounded rect: a filled shape plus two slightly different outlines. */
export function sketchRoundedRect(g, x, y, w, h, { r = 7, fill, fillAlpha = 1, line, lineWidth = 2, rand }) {
  const rnd = rand || Math.random;
  if (fill != null) {
    g.fillStyle(fill, fillAlpha);
    g.fillPoints(wobblyRoundedRectPoints(x, y, w, h, r, rnd, 0.6), true);
  }
  if (line != null) {
    g.lineStyle(lineWidth, line, 1);
    g.strokePoints(wobblyRoundedRectPoints(x, y, w, h, r, rnd), true);
    g.lineStyle(1, line, 0.5);
    g.strokePoints(wobblyRoundedRectPoints(x + 1, y - 1, w - 1, h + 1, r, rnd, 1.6), true);
  }
}

/** A slightly wobbly straight line. */
export function sketchLine(g, x0, y0, x1, y1, color, width = 2, rand = Math.random) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 12));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const j = i === 0 || i === n ? 0.3 : 1;
    pts.push({
      x: x0 + ((x1 - x0) * i) / n + (rand() - 0.5) * 2 * j,
      y: y0 + ((y1 - y0) * i) / n + (rand() - 0.5) * 2 * j,
    });
  }
  g.lineStyle(width, color, 1);
  g.strokePoints(pts, false);
}
