// cosmosRenderer.js — Deep Emerald-Obsidian Cosmos, Astrolabe Rings, Home Line & Dual Trajectories

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { computeHomeLineRadius } from '../navigation/orbitalRouter.js';
import { computeHomeCost } from '../mechanics/relayOrHaul.js';
import { drawSectorPlanet } from './planetPainter.js';
import { pickBox, reserveShipLayout } from './effectsRenderer.js';
import { clamp, dot, markBox, pill, rad, ring, seg, txt, w2s } from './drawPrimitives.js';

export function renderCosmosMap(c, st, time = 0) {
  const cam = st.camera || { x: 0, y: 0, zoom: 1, centerX: 386, centerY: 312 };
  c.fillStyle = rad(c, cam.centerX, cam.centerY, 40, 512, 320, 760, [[0, '#0f2826'], [0.55, '#091b1a'], [1, '#061111']]);
  c.fillRect(0, 0, 1024, 640);

  const lay = st._coverLayout = buildLayout(st, cam, c);

  drawBackdrop(c, cam, time); drawAstrolabeGrid(c, cam, st, lay); drawRelays(c, cam, st, time);
  drawHomeLineArc(c, cam, st, time, lay); drawDualTrajectories(c, cam, st, time, lay);

  const lk = st.lockedSiteId || st.pendingDecisionSiteId || st.selectedSiteId;
  for (const s of st.sites || []) {
    const p = w2s(s.x, s.y, cam);
    if (inView(p)) drawSectorPlanet(c, s, p.x, p.y, cam.zoom, time, s.id === lk, s.id === st.hoveredSiteId, lay, st);
  }
}

export function drawAstrolabeGrid(c, cam, st, lay = null) {
  const o = w2s(0, 0, cam); c.save();
  for (const cfg of RING_CONFIGS) {
    c.setLineDash(cfg.ring % 2 === 0 ? [8, 8] : []);
    ring(c, o.x, o.y, cfg.orbitalRadius * cam.zoom, cfg.ring <= (st.maxRingReached || 4) ? 'rgba(216,177,104,0.28)' : 'rgba(216,177,104,0.14)', cfg.ring === 4 ? 1.4 : 1);
  }
  c.setLineDash([]);
  if (o.x > 20 && o.x < 730 && o.y > 72 && o.y < 535) {
    dot(c, o.x, o.y, 24 * cam.zoom, 'rgba(245,158,11,0.32)'); dot(c, o.x, o.y, Math.max(5, 8 * cam.zoom), '#fff3d1');
    const ly = o.y + 22 * cam.zoom;
    txt(c, 'AMBER BEACON · HOME', o.x, ly, '#f4de9c', 11, 700, 'center');
    markBox(lay, o.x - 76, ly - 10, 152, 20);
  }
  c.restore();
}

export function drawHomeLineArc(c, cam, st, time = 0, lay = null) {
  const radU = computeHomeLineRadius(st), o = w2s(0, 0, cam), sr = radU * cam.zoom;
  const sAng = Math.atan2(st.ship?.y || 300, st.ship?.x || 400), short = computeHomeCost(st).isShort, col = short ? '#fb7185' : '#fbbf24';

  c.save();
  ring(c, o.x, o.y, sr, short ? 'rgba(251,113,133,0.24)' : 'rgba(251,191,36,0.22)', 7);
  c.setLineDash([12, 8]); c.lineDashOffset = -(time * 26) % 28; ring(c, o.x, o.y, sr, col, 2.5); c.setLineDash([]);

  const text = `HOME LINE · ${Math.round(radU)}u`;
  c.font = '800 11px sans-serif';
  const pw = c.measureText(text).width + 14;
  const pts = [-0.34, -0.5, 0.34, 0.5, -0.2, 0.2, -0.72, 0.72, -1.0, 1.0, -1.35, 1.35].map((off) => [o.x + Math.cos(sAng + off) * sr, o.y + Math.sin(sAng + off) * sr]);
  placePill(c, pts, pw, text, short ? '#fecdd3' : '#fde68a', '#071e1c', col, 11, lay, 2);
  c.restore();
}

export function drawDualTrajectories(c, cam, st, time = 0, lay = null) {
  const r = st.activeTrajectories;
  if (!r?.direct || !r?.slingshot) return;
  const pref = st.routeKind || 'slingshot', dPts = r.direct.points.map((pt) => w2s(pt.x, pt.y, cam)), sPts = r.slingshot.points.map((pt) => w2s(pt.x, pt.y, cam));
  drawPath(c, dPts, '#f59e0b', true, pref === 'direct', time); drawPath(c, sPts, '#5eead4', false, pref === 'slingshot', time);
  if (dPts.length < 2 || sPts.length < 2) return;
  const dM = dPts[Math.floor(dPts.length * 0.5)], sM = sPts[Math.floor(sPts.length * 0.5)], bx = sM.x - dM.x, by = sM.y - dM.y;
  routePill(c, sPts, [0.42, 0.52, 0.32, 0.64], bx, by, `GRAVITY SLINGSHOT · ${r.slingshot.fuelCost}t · ${r.slingshot.daysCost}d`, '#5eead4', lay);
  routePill(c, dPts, [0.52, 0.35, 0.68, 0.22], -bx, -by, `DIRECT · ${r.direct.fuelCost}t · ${r.direct.daysCost}d`, '#f59e0b', lay);
}

function drawPath(c, pts, col, dashed, act, time) {
  if (pts.length < 2) return;
  c.save(); c.strokeStyle = col; c.lineWidth = act ? 3 : 2; c.globalAlpha = act ? 0.96 : 0.8;
  if (dashed) { c.setLineDash([9, 7]); c.lineDashOffset = -(time * 24) % 16; }
  c.beginPath(); pts.forEach((p, i) => (i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y))); c.stroke(); c.restore();
}

function routePill(c, pts, tList, dx, dy, text, col, lay) {
  c.font = '800 10.5px sans-serif';
  const pw = c.measureText(text).width + 14, cands = [];
  for (const t of tList) {
    const idx = clamp(Math.round((pts.length - 1) * t), 1, pts.length - 2), a = pts[idx - 1], b = pts[idx + 1], an = pts[idx], len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
    let nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
    if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
    for (const dist of [24, -24, 40, -40, 58, -58, 78, -78]) cands.push([an.x + nx * dist, an.y + ny * dist]);
  }
  placePill(c, cands, pw, text, col, 'rgba(7,20,20,0.94)', col, 10.5, lay, 1.5, 10, 8);
}

function placePill(c, cands, pw, text, fg, bg, br, sz, lay, shiftW, pad = 8, mul = 1) {
  const b = pickBox(cands.map(([cx, cy]) => [cx - pw * 0.5, cy - 10]), pw, 20, pad, mul, shiftW, lay);
  pill(c, b.x + pw * 0.5, b.y + 10, text, fg, bg, br, sz); markBox(lay, b.x, b.y, b.w, b.h);
}

function drawRelays(c, cam, st, time) {
  const o = w2s(0, 0, cam); c.save(); c.setLineDash([5, 6]); c.lineDashOffset = -(time * 16) % 11;
  for (const r of st.relays || []) { const rp = w2s(r.x, r.y, cam); seg(c, o.x, o.y, rp.x, rp.y, 'rgba(94,234,212,0.34)', 1.6); }
  c.setLineDash([]);
  for (const l of st.relayLinks || []) { const a = w2s(l.fromX, l.fromY, cam), b = w2s(l.toX, l.toY, cam); seg(c, a.x, a.y, b.x, b.y, 'rgba(216,177,104,0.34)', 1.2); }
  c.restore();
}

function drawBackdrop(c, cam, time) {
  [[180, 140, 340, 'rgba(24,92,82,0.22)'], [620, 430, 380, 'rgba(181,92,40,0.16)']].forEach(([wx, wy, r, col], i) => {
    const sx = (wx - cam.x * 0.45) * cam.zoom + cam.centerX + Math.sin(time * 0.12 + i) * 14, sy = (wy - cam.y * 0.45) * cam.zoom + cam.centerY;
    dot(c, sx, sy, r * cam.zoom, rad(c, sx, sy, 20, sx, sy, r * cam.zoom, [[0, col], [1, 'rgba(7,20,20,0)']]));
  });
  for (let i = 0; i < 70; i += 1) {
    const par = 0.2 + (i % 3) * 0.12;
    c.fillStyle = i % 7 === 0 ? 'rgba(244,222,156,0.55)' : 'rgba(235,240,236,0.42)';
    c.fillRect(((i * 197 - cam.x * par) % 1024 + 1024) % 1024, ((i * 313 - cam.y * par) % 640 + 640) % 640, 1.5, 1.5);
  }
}

function buildLayout(st, cam, c = null) {
  const circles = [], boxes = [];
  for (const s of st.sites || []) {
    const p = w2s(s.x, s.y, cam);
    if (!inView(p)) continue;
    const vr = Math.max(5.5, (s.visualRadius || 16) * cam.zoom);
    circles.push({ siteId: s.id, x: p.x, y: p.y, rx: vr * (s.hasRings ? 2.55 : 1.12), ry: vr * (s.hasRings ? 1.18 : 1.12) });
  }
  const lay = { circles, boxes, pen: (r, pad = 4, skip = null) => pen(r, lay, pad, skip) };
  if (st.activeHail) markBox(lay, 14, 428, 312, 116);
  if (st.lastDecisionFlash?.timer > 0) markBox(lay, 244, 68, 516, 30);
  if (st.ship) reserveShipLayout(st.ship, cam, c, lay);
  return lay;
}

function inView(p) { return p.x >= -140 && p.x <= 1164 && p.y >= -140 && p.y <= 780; }

function pen(r, lay, pad = 4, skipId = null) {
  if (!lay) return 0;
  let sc = r.x < 16 || r.x + r.w > 730 || r.y < 72 || r.y + r.h > 535 ? 5000 : 0;
  for (const b of lay.boxes) sc += Math.max(0, Math.min(r.x + r.w + pad, b.x + b.w) - Math.max(r.x - pad, b.x)) * Math.max(0, Math.min(r.y + r.h + pad, b.y + b.h) - Math.max(r.y - pad, b.y));
  for (const c of lay.circles) {
    if (skipId && c.siteId === skipId) continue;
    const nx = clamp(c.x, r.x, r.x + r.w), ny = clamp(c.y, r.y, r.y + r.h);
    const d = Math.hypot((c.x - nx) / Math.max(1, c.rx), (c.y - ny) / Math.max(1, c.ry));
    if (d < 1.15) sc += (1.15 - d) * 1800;
  }
  return sc;
}
