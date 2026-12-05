/**
 * cosmosRenderer.js — Deep Emerald-Obsidian Cosmos, Astrolabe Rings, Home Line & Dual Trajectories
 * Primary exports at top; camera, collision & pill helpers sit below.
 */

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { computeHomeLineRadius } from '../navigation/orbitalRouter.js';
import { drawSectorPlanet } from './planetPainter.js';

export function renderCosmosMap(ctx, state, time = 0) {
  const cam = state.camera || { x: 0, y: 0, zoom: 1, centerX: 386, centerY: 312 };
  const bg = ctx.createRadialGradient(cam.centerX, cam.centerY, 40, 512, 320, 760);
  bg.addColorStop(0, '#0f2826'); bg.addColorStop(0.55, '#091b1a'); bg.addColorStop(1, '#061111');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 640);

  const layout = buildLayout(state, cam);
  try { if (state && typeof state === 'object') state._coverLayout = layout; } catch {}

  drawBackdrop(ctx, cam, time);
  drawAstrolabeGrid(ctx, cam, state, layout);
  drawRelays(ctx, cam, state, time);
  drawHomeLineArc(ctx, cam, state, time, layout);
  drawDualTrajectories(ctx, cam, state, time, layout);

  const lockedId = state.lockedSiteId || state.pendingDecisionSiteId || state.selectedSiteId;
  for (const s of state.sites || []) {
    const p = w2s(s.x, s.y, cam);
    if (p.x >= -140 && p.x <= 1164 && p.y >= -140 && p.y <= 780) {
      drawSectorPlanet(ctx, s, p.x, p.y, cam.zoom, time, s.id === lockedId, s.id === state.hoveredSiteId, layout);
    }
  }
}

export function drawAstrolabeGrid(ctx, cam, state, layout = null) {
  const o = w2s(0, 0, cam);
  const sAng = Math.atan2((state.ship || {}).y || 300, (state.ship || {}).x || 400);
  ctx.save();
  for (const cfg of RING_CONFIGS) {
    const r = cfg.orbitalRadius * cam.zoom;
    ctx.strokeStyle = cfg.ring <= (state.maxRingReached || 4) ? 'rgba(216,177,104,0.26)' : 'rgba(216,177,104,0.13)';
    ctx.lineWidth = cfg.ring === 4 ? 1.4 : 1;
    ctx.setLineDash(cfg.ring % 2 === 0 ? [8, 8] : []);
    arc(ctx, o.x, o.y, r, true);

    const label = `R${cfg.ring} · ×${cfg.yieldMultiplier.toFixed(1)}`;
    ctx.font = '800 10px sans-serif';
    const pw = ctx.measureText(label).width + 14;
    const base = cfg.ring % 2 === 0 ? -0.28 : 0.24;
    for (const off of [base, base - 0.16, base + 0.16, -base, -0.46, 0.46]) {
      const tx = o.x + Math.cos(sAng + off) * r; const ty = o.y + Math.sin(sAng + off) * r;
      const rect = { x: tx - pw * 0.5, y: ty - 10, w: pw, h: 20 };
      if (rect.x >= 16 && rect.x + pw <= 730 && rect.y >= 72 && rect.y + 20 <= 535 && pen(rect, layout, 6) === 0) {
        ctx.setLineDash([]);
        pill(ctx, tx, ty, label, cfg.accentColor || '#d8b168', 'rgba(7,20,20,0.88)', 'rgba(216,177,104,0.45)', 10);
        if (layout?.boxes) layout.boxes.push(rect);
        break;
      }
    }
  }
  ctx.setLineDash([]);
  if (o.x > 20 && o.x < 730 && o.y > 72 && o.y < 535) {
    ctx.fillStyle = 'rgba(245,158,11,0.32)'; arc(ctx, o.x, o.y, 24 * cam.zoom, false);
    ctx.fillStyle = '#fff3d1'; arc(ctx, o.x, o.y, Math.max(5, 8 * cam.zoom), false);
    ctx.font = '700 11px sans-serif'; ctx.fillStyle = '#f4de9c'; ctx.textAlign = 'center';
    ctx.fillText('AMBER BEACON · HOME', o.x, o.y + 22 * cam.zoom);
  }
  ctx.restore();
}

export function drawHomeLineArc(ctx, cam, state, time = 0, layout = null) {
  const radius = computeHomeLineRadius(state);
  const o = w2s(0, 0, cam);
  const screenR = radius * cam.zoom;
  const sAng = Math.atan2((state.ship || {}).y || 300, (state.ship || {}).x || 400);

  ctx.save();
  ctx.strokeStyle = 'rgba(245,158,11,0.22)'; ctx.lineWidth = 7; arc(ctx, o.x, o.y, screenR, true);
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -(time * 26) % 28;
  arc(ctx, o.x, o.y, screenR, true); ctx.setLineDash([]);

  const text = `HOME LINE · ${Math.round(radius)}u`;
  ctx.font = '800 11px sans-serif';
  const pw = ctx.measureText(text).width + 14;
  let best = null; let bestP = Infinity;
  for (const off of [-0.34, -0.46, 0.34, 0.46, -0.2, 0.2, -0.62, 0.62]) {
    const cx = o.x + Math.cos(sAng + off) * screenR; const cy = o.y + Math.sin(sAng + off) * screenR;
    const rect = clampRect(cx - pw * 0.5, cy - 10, pw, 20);
    const p = pen(rect, layout, 8) + Math.abs(cx - (rect.x + pw * 0.5)) * 2 + Math.abs(cy - (rect.y + 10)) * 2;
    if (p < bestP) { bestP = p; best = rect; }
    if (p === 0) break;
  }
  if (best) { pill(ctx, best.x + pw * 0.5, best.y + 10, text, '#fde68a', '#071e1c', '#fbbf24', 11); if (layout?.boxes) layout.boxes.push(best); }
  ctx.restore();
}

export function drawDualTrajectories(ctx, cam, state, time = 0, layout = null) {
  const r = state.activeTrajectories;
  if (!r?.direct || !r?.slingshot) return;
  const pref = state.routeKind || 'slingshot';
  const dPts = (r.direct.points || []).map((pt) => w2s(pt.x, pt.y, cam));
  const sPts = (r.slingshot.points || []).map((pt) => w2s(pt.x, pt.y, cam));

  drawPath(ctx, dPts, '#f59e0b', true, pref === 'direct', time);
  drawPath(ctx, sPts, '#5eead4', false, pref === 'slingshot', time);
  if (dPts.length < 2 || sPts.length < 2) return;

  const dMid = dPts[Math.floor(dPts.length * 0.5)]; const sMid = sPts[Math.floor(sPts.length * 0.5)];
  const bx = sMid.x - dMid.x; const by = sMid.y - dMid.y;
  routePill(ctx, dPts, 0.36, -bx, -by, `DIRECT · ${r.direct.fuelCost}t · ${r.direct.daysCost}d`, '#f59e0b', layout);
  routePill(ctx, sPts, 0.64, bx, by, `GRAVITY SLINGSHOT · ${r.slingshot.fuelCost}t · ${r.slingshot.daysCost}d`, '#5eead4', layout);
}

function drawPath(ctx, pts, col, dashed, active, time) {
  if (pts.length < 2) return;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = active ? 3 : 2; ctx.globalAlpha = active ? 0.96 : 0.8;
  if (dashed) { ctx.setLineDash([9, 7]); ctx.lineDashOffset = -(time * 24) % 16; }
  ctx.beginPath(); pts.forEach((sp, i) => (i === 0 ? ctx.moveTo(sp.x, sp.y) : ctx.lineTo(sp.x, sp.y))); ctx.stroke();
  ctx.restore();
}

function routePill(ctx, pts, t, dx, dy, text, col, layout) {
  const idx = Math.max(1, Math.min(pts.length - 2, Math.round((pts.length - 1) * t)));
  const a = pts[idx - 1]; const b = pts[idx + 1]; const anchor = pts[idx];
  const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
  let nx = -(b.y - a.y) / len; let ny = (b.x - a.x) / len;
  if (nx * dx + ny * dy < 0) { nx = -nx; ny = -ny; }

  ctx.save(); ctx.font = '800 10.5px sans-serif';
  const pw = ctx.measureText(text).width + 14;
  let best = null; let bestP = Infinity;
  for (const dist of [24, 38, 52, 66, -28, 80]) {
    const cx = anchor.x + nx * dist; const cy = anchor.y + ny * dist;
    const rect = clampRect(cx - pw * 0.5, cy - 10, pw, 20);
    const p = pen(rect, layout, 6) + Math.abs(cx - (rect.x + pw * 0.5)) * 1.5 + Math.abs(cy - (rect.y + 10)) * 1.5;
    if (p < bestP) { bestP = p; best = rect; }
    if (p === 0) break;
  }
  if (best) { pill(ctx, best.x + pw * 0.5, best.y + 10, text, col, 'rgba(7,20,20,0.94)', col, 10.5); if (layout?.boxes) layout.boxes.push(best); }
  ctx.restore();
}

function drawRelays(ctx, cam, state, time) {
  const o = w2s(0, 0, cam);
  ctx.save(); ctx.strokeStyle = 'rgba(94,234,212,0.34)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 6]); ctx.lineDashOffset = -(time * 16) % 11;
  for (const r of state.relays || []) { const rp = w2s(r.x, r.y, cam); seg(ctx, o.x, o.y, rp.x, rp.y); }
  ctx.setLineDash([]); ctx.strokeStyle = 'rgba(216,177,104,0.34)'; ctx.lineWidth = 1.2;
  for (const l of state.relayLinks || []) { const a = w2s(l.fromX, l.fromY, cam); const b = w2s(l.toX, l.toY, cam); seg(ctx, a.x, a.y, b.x, b.y); }
  ctx.restore();
}

function drawBackdrop(ctx, cam, time) {
  [[180, 140, 340, 'rgba(24,92,82,0.22)'], [620, 430, 380, 'rgba(181,92,40,0.16)']].forEach(([wx, wy, r, col], i) => {
    const sx = (wx - cam.x * 0.45) * cam.zoom + cam.centerX + Math.sin(time * 0.12 + i) * 14;
    const sy = (wy - cam.y * 0.45) * cam.zoom + cam.centerY;
    const g = ctx.createRadialGradient(sx, sy, 20, sx, sy, r * cam.zoom);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(7,20,20,0)'); ctx.fillStyle = g; arc(ctx, sx, sy, r * cam.zoom, false);
  });
  for (let i = 0; i < 70; i += 1) {
    const sx = ((i * 197 - cam.x * (0.2 + (i % 3) * 0.12)) % 1024 + 1024) % 1024;
    const sy = ((i * 313 - cam.y * (0.2 + (i % 3) * 0.12)) % 640 + 640) % 640;
    ctx.fillStyle = i % 7 === 0 ? 'rgba(244,222,156,0.55)' : 'rgba(235,240,236,0.42)'; ctx.fillRect(sx, sy, 1.5, 1.5);
  }
}

function buildLayout(state, cam) {
  const circles = []; const boxes = [];
  for (const s of state.sites || []) {
    const p = w2s(s.x, s.y, cam);
    if (p.x < -140 || p.x > 1164 || p.y < -140 || p.y > 780) continue;
    const vr = Math.max(5.5, Number(s.visualRadius || 16) * cam.zoom);
    circles.push({ siteId: s.id, x: p.x, y: p.y, r: vr * (s.hasRings ? 1.75 : 1.12), rx: vr * (s.hasRings ? 2.55 : 1.12), ry: vr * (s.hasRings ? 1.18 : 1.12) });
  }
  if (state.ship) { const sp = w2s(state.ship.x, state.ship.y, cam); boxes.push({ x: sp.x - 44, y: sp.y - 42, w: 88, h: 80 }); }
  const layout = { circles, boxes, pen: (r, pad = 4, skip = null) => pen(r, layout, pad, skip) };
  return layout;
}

function clampRect(x, y, w, h) { return { x: Math.max(16, Math.min(730 - w, x)), y: Math.max(72, Math.min(535 - h, y)), w, h }; }

function pen(rect, layout, pad = 4, skipSiteId = null) {
  if (!layout) return 0;
  let score = rect.x < 16 || rect.x + rect.w > 730 || rect.y < 72 || rect.y + rect.h > 535 ? 5000 : 0;
  for (const b of layout.boxes || []) {
    score += Math.max(0, Math.min(rect.x + rect.w + pad, b.x + b.w) - Math.max(rect.x - pad, b.x)) * Math.max(0, Math.min(rect.y + rect.h + pad, b.y + b.h) - Math.max(rect.y - pad, b.y));
  }
  for (const c of layout.circles || []) {
    if (skipSiteId && c.siteId === skipSiteId) continue;
    const nx = Math.max(rect.x, Math.min(c.x, rect.x + rect.w)); const ny = Math.max(rect.y, Math.min(c.y, rect.y + rect.h));
    const d = Math.hypot((c.x - nx) / Math.max(1, c.rx || c.r), (c.y - ny) / Math.max(1, c.ry || c.r));
    if (d < 1.15) score += (1.15 - d) * 1800;
  }
  return score;
}

function pill(ctx, cx, cy, text, fg, bg, border, sz) {
  ctx.font = `800 ${sz}px sans-serif`; const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(cx - w * 0.5, cy - 10, w, 20, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, cy + 0.5);
}

function arc(ctx, x, y, r, stroke) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (stroke) ctx.stroke(); else ctx.fill(); }
function seg(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function w2s(wx, wy, cam) { return { x: (wx - cam.x) * cam.zoom + cam.centerX, y: (wy - cam.y) * cam.zoom + cam.centerY }; }
