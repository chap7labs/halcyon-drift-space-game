// drawPrimitives.js — Shared Canvas 2D Geometry, Text, Gradient & Projection Primitives

export function rr(c, x, y, w, h, r, fl, st, lw = 1.2) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fl) { c.fillStyle = fl; c.fill(); }
  if (st) { c.strokeStyle = st; c.lineWidth = lw; c.stroke(); }
}

export function txt(c, s, x, y, col, sz = 12, w = 800, al = 'left') {
  c.font = `${w} ${sz}px sans-serif`; c.fillStyle = col; c.textAlign = al; c.fillText(s, x, y);
}

export function fitTxt(c, s, x, y, col, sz, w, al, mw) {
  let n = sz; const t = String(s || '');
  while (n > 8.5) { c.font = `${w} ${n}px sans-serif`; if (c.measureText(t).width <= mw) break; n -= 0.5; }
  c.fillStyle = col; c.textAlign = al; c.fillText(t, x, y);
}

export function pill(c, cx, cy, s, fg, bg, br, sz = 11, lw = 1.4) {
  c.font = `800 ${sz}px sans-serif`;
  const w = c.measureText(s).width + 14;
  rr(c, cx - w * 0.5, cy - 10, w, 20, 5, bg, br, lw);
  c.textBaseline = 'middle'; txt(c, s, cx, cy + 0.5, fg, sz, 800, 'center');
}

export function dot(c, x, y, r, col) { if (col) c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
export function ring(c, x, y, r, col, lw = 1.5, a0 = 0, a1 = Math.PI * 2) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); }
export function seg(c, x1, y1, x2, y2, col, lw) { if (col) c.strokeStyle = col; if (lw) c.lineWidth = lw; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

export function elli(c, x, y, rx, ry, rot, a0, a1, col, lw = 1.5, fl = false) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, a0, a1);
  if (fl) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }
}

export function poly(c, pts, fl, st) {
  c.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y))); c.closePath();
  if (fl) c.fill(); if (st) c.stroke();
}

export function lin(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

export function rad(c, x0, y0, r0, x1, y1, r1, stops) {
  const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}

export function w2s(wx, wy, cam) { return { x: (wx - cam.x) * cam.zoom + cam.centerX, y: (wy - cam.y) * cam.zoom + cam.centerY }; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function inBox(x, y, b) { const [rx, ry, rw, rh] = Array.isArray(b) ? b : [b.x, b.y, b.w, b.h]; return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh; }
export function markBox(lay, x, y, w, h) { if (lay?.boxes) lay.boxes.push({ x, y, w, h }); }
