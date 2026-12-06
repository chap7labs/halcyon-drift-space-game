// cosmosRenderer.js — Deep Emerald Cosmos, Sector Star, Astrolabe Rings & Borderless Map Callouts

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { computeHomeLineRadius } from '../navigation/orbitalRouter.js';
import { computeHomeCost } from '../mechanics/relayOrHaul.js';
import { drawSectorPlanet } from './planetPainter.js';
import { pickBox, reserveShipLayout } from './effectsRenderer.js';
import { clamp, dot, markBox, rad, ring, seg, txt, w2s } from './drawPrimitives.js';

const { abs, atan2, cos, hypot, max, min, round, sin } = Math, vis = (p) => p.x >= -140 && p.x <= 1164 && p.y >= -140 && p.y <= 780;

export function renderCosmosMap(c, st, time = 0) {
  const cam = st.camera || { x: 0, y: 0, zoom: 1, centerX: 512, centerY: 282 };
  c.fillStyle = rad(c, cam.centerX, cam.centerY, 40, 512, 282, 760, [[0, '#0f2826'], [0.55, '#091b1a'], [1, '#061111']]);
  c.fillRect(0, 0, 1024, 640);
  const lay = st._coverLayout = buildLayout(st, cam, c);
  drawBackdrop(c, cam, time); drawSectorStar(c, cam, time, lay);
  drawAstrolabeGrid(c, cam, st, lay); drawRelays(c, cam, st, time);
  drawHomeLineArc(c, cam, st, time, lay); drawDualTrajectories(c, cam, st, time, lay);
  const lk = st.lockedSiteId || st.pendingDecisionSiteId || st.selectedSiteId;
  for (const s of st.sites || []) {
    const p = w2s(s.x, s.y, cam);
    if (vis(p)) drawSectorPlanet(c, s, p.x, p.y, cam.zoom, time, s.id === lk, s.id === st.hoveredSiteId, lay, st);
  }
}

export function drawSectorStar(c, cam, time = 0, lay = null) {
  const sx = clamp(96 - (cam?.x || 0) * 0.035, 58, 136), sy = clamp(114 - (cam?.y || 0) * 0.035, 82, 148), p = 1 + sin(time * 1.9) * 0.05;
  c.save();
  dot(c, sx, sy, 92 * p, rad(c, sx, sy, 4, sx, sy, 92 * p, [[0, 'rgba(255,246,214,0.65)'], [0.28, 'rgba(251,191,36,0.28)'], [1, 'rgba(6,17,17,0)']]));
  for (let i = 0; i < 4; i += 1) {
    const a = i * 0.785, l = (i % 2 ? 26 : 46) * p;
    seg(c, sx - cos(a) * l, sy - sin(a) * l, sx + cos(a) * l, sy + sin(a) * l, `rgba(254,240,180,${i % 2 ? 0.34 : 0.52})`, 1.3);
  }
  dot(c, sx, sy, 9, '#fffbeb'); dot(c, sx, sy, 4.5, '#fff');
  markBox(lay, sx - 28, sy - 28, 56, 56); c.restore();
}

export function drawAstrolabeGrid(c, cam, st, lay = null) {
  const o = w2s(0, 0, cam); c.save();
  for (const cfg of RING_CONFIGS) {
    c.setLineDash(cfg.ring % 2 ? [] : [8, 8]);
    ring(c, o.x, o.y, cfg.orbitalRadius * cam.zoom, `rgba(216,177,104,${cfg.ring <= (st.maxRingReached || 4) ? 0.28 : 0.14})`, cfg.ring === 4 ? 1.4 : 1);
  }
  c.setLineDash([]);
  if (o.x > 20 && o.x < 1004 && o.y > 58 && o.y < 502) {
    dot(c, o.x, o.y, 24 * cam.zoom, 'rgba(245,158,11,0.32)'); dot(c, o.x, o.y, max(5, 8 * cam.zoom), '#fff3d1');
    const ly = o.y + 22 * cam.zoom; mapText(c, 'AMBER BEACON · HOME', o.x, ly, '#f4de9c'); markBox(lay, o.x - 76, ly - 9, 152, 18);
  }
  c.restore();
}

export function drawHomeLineArc(c, cam, st, time = 0, lay = null) {
  const radU = computeHomeLineRadius(st), o = w2s(0, 0, cam), sr = radU * cam.zoom;
  const sAng = atan2(st.ship?.y || 300, st.ship?.x || 400), short = computeHomeCost(st).isShort, col = short ? '#fb7185' : '#fbbf24';
  c.save();
  ring(c, o.x, o.y, sr, short ? 'rgba(251,113,133,0.2)' : 'rgba(251,191,36,0.18)', 6);
  c.setLineDash([12, 8]); c.lineDashOffset = -(time * 26) % 28; ring(c, o.x, o.y, sr, col, 2.4); c.setLineDash([]);
  const rNum = RING_CONFIGS.reduce((a, b) => (abs(b.orbitalRadius - radU) < abs(a.orbitalRadius - radU) ? b : a)).ring;
  const pts = [-0.42, -0.62, 0.42, 0.62, -0.85, 0.85, -0.25, 0.25].map((off) => [o.x + cos(sAng + off) * (sr + (off > 0 ? 16 : -16)), o.y + sin(sAng + off) * (sr + (off > 0 ? 16 : -16))]);
  placeLabel(c, pts, `HOME LINE · FUEL ${(st.ship?.fuel || 0).toFixed(1)}t REACHES RING ${rNum}`, short ? '#fda4af' : '#fde68a', lay, 2, 10);
  c.restore();
}

export function drawDualTrajectories(c, cam, st, time = 0, lay = null) {
  const { direct: dr, slingshot: sg } = st.activeTrajectories || {}; if (!dr || !sg) return;
  const pref = st.routeKind || 'slingshot', dPts = dr.points.map((pt) => w2s(pt.x, pt.y, cam)), sPts = sg.points.map((pt) => w2s(pt.x, pt.y, cam));
  drawPath(c, dPts, '#f59e0b', 1, pref === 'direct', time);
  drawPath(c, sPts, 'rgba(94,234,212,0.26)', 0, pref === 'slingshot', time, 7);
  drawPath(c, sPts, '#d1fae5', 0, pref === 'slingshot', time);
  if (dPts.length < 2 || sPts.length < 2) return;
  const dM = dPts[dPts.length >> 1], sM = sPts[sPts.length >> 1], bx = sM.x - dM.x, by = sM.y - dM.y;
  routeLabel(c, sPts, [0.46, 0.58, 0.34, 0.7, 0.24], bx, by, `SLINGSHOT ${sg.fuelCost}t · ${sg.daysCost}d`, '#a7f3d0', lay);
  routeLabel(c, dPts, [0.5, 0.36, 0.66, 0.24, 0.76], -bx, -by, `DIRECT ${dr.fuelCost}t · ${dr.daysCost}d`, '#fbbf24', lay);
}

function drawPath(c, pts, col, dashed, act, time, lw = null) {
  if (pts.length < 2) return;
  c.save(); c.strokeStyle = col; c.lineWidth = lw || (act ? 2.8 : 1.9); c.globalAlpha = lw ? 1 : (act ? 0.96 : 0.8);
  if (dashed) { c.setLineDash([9, 7]); c.lineDashOffset = -(time * 24) % 16; }
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.stroke(); c.restore();
}

function routeLabel(c, pts, tList, dx, dy, text, col, lay) {
  const cands = [];
  for (const t of tList) {
    const i = clamp(round((pts.length - 1) * t), 1, pts.length - 2), a = pts[i - 1], b = pts[i + 1], an = pts[i], len = max(1, hypot(b.x - a.x, b.y - a.y));
    let nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
    if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }
    for (const d of [22, -22, 42, -42, 64, -64]) cands.push([an.x + nx * d, an.y + ny * d]);
  }
  placeLabel(c, cands, text, col, lay, 1.5, 8);
}

function placeLabel(c, cands, text, fg, lay, shiftW, mul = 1) {
  c.font = '800 11px sans-serif';
  const pw = c.measureText(text).width + 8, b = pickBox(cands.map(([cx, cy]) => [cx - pw * 0.5, cy - 9]), pw, 18, 12, mul, shiftW, lay);
  mapText(c, text, b.x + pw * 0.5, b.y + 9, fg); markBox(lay, b.x, b.y, b.w, b.h);
}

function mapText(c, s, x, y, col) {
  c.save(); c.shadowColor = 'rgba(4,12,12,0.96)'; c.shadowBlur = 5; c.textBaseline = 'middle';
  txt(c, s, x, y, col, 11, 800, 'center'); c.restore();
}

function drawRelays(c, cam, st, time) {
  const o = w2s(0, 0, cam); c.save(); c.setLineDash([5, 6]); c.lineDashOffset = -(time * 16) % 11;
  for (const r of st.relays || []) { const rp = w2s(r.x, r.y, cam); seg(c, o.x, o.y, rp.x, rp.y, 'rgba(94,234,212,0.34)', 1.6); }
  c.setLineDash([]);
  for (const l of st.relayLinks || []) { const a = w2s(l.fromX, l.fromY, cam), b = w2s(l.toX, l.toY, cam); seg(c, a.x, a.y, b.x, b.y, 'rgba(216,177,104,0.34)', 1.2); }
  c.restore();
}

function drawBackdrop(c, cam, time) {
  for (const [wx, wy, r, col, i] of [[210, 140, 360, 'rgba(24,92,82,0.22)', 0], [740, 390, 400, 'rgba(181,92,40,0.16)', 1]]) {
    const sx = (wx - cam.x * 0.45) * cam.zoom + cam.centerX + sin(time * 0.12 + i) * 14, sy = (wy - cam.y * 0.45) * cam.zoom + cam.centerY;
    dot(c, sx, sy, r * cam.zoom, rad(c, sx, sy, 20, sx, sy, r * cam.zoom, [[0, col], [1, 'rgba(7,20,20,0)']]));
  }
  for (let i = 0; i < 80; i += 1) {
    const par = 0.2 + (i % 3) * 0.12;
    c.fillStyle = i % 7 ? 'rgba(235,240,236,0.44)' : 'rgba(244,222,156,0.58)';
    c.fillRect(((i * 197 - cam.x * par) % 1024 + 1024) % 1024, ((i * 313 - cam.y * par) % 640 + 640) % 640, 1.5, 1.5);
  }
}

function buildLayout(st, cam, c = null) {
  const circles = [], boxes = [];
  for (const s of st.sites || []) {
    const p = w2s(s.x, s.y, cam);
    if (!vis(p)) continue;
    const vr = max(5.5, (s.visualRadius || 16) * cam.zoom);
    circles.push({ siteId: s.id, x: p.x, y: p.y, rx: vr * (s.hasRings ? 2.55 : 1.12), ry: vr * (s.hasRings ? 1.18 : 1.12) });
  }
  const lay = { circles, boxes, pen: (r, pad = 4, skip = null) => pen(r, lay, pad, skip) };
  if (st.activeHail) markBox(lay, 16, 422, 326, 78);
  if (st.lastDecisionFlash?.timer > 0) markBox(lay, 262, 58, 500, 26);
  if (st.ship) reserveShipLayout(st.ship, cam, c, lay);
  return lay;
}

function pen(r, lay, pad = 4, skipId = null) {
  if (!lay) return 0;
  let sc = r.x < 18 || r.x + r.w > 1006 || r.y < 58 || r.y + r.h > 502 ? 5000 : 0;
  for (const b of lay.boxes) sc += max(0, min(r.x + r.w + pad, b.x + b.w) - max(r.x - pad, b.x)) * max(0, min(r.y + r.h + pad, b.y + b.h) - max(r.y - pad, b.y));
  for (const c of lay.circles) {
    if (skipId && c.siteId === skipId) continue;
    const d = hypot((c.x - clamp(c.x, r.x, r.x + r.w)) / max(1, c.rx), (c.y - clamp(c.y, r.y, r.y + r.h)) / max(1, c.ry));
    if (d < 1.15) sc += (1.15 - d) * 1800;
  }
  return sc;
}
