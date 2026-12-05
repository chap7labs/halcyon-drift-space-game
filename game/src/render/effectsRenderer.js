// effectsRenderer.js — RV ALIDADE Catamaran Vessel, Ion Wake, Drift Vector & Scan Resonance

import { getDriftTelemetry } from '../player/shipPhysics.js';
import { clamp, dot, elli, lin, markBox, poly, rad, ring, rr, seg, txt, w2s } from './drawPrimitives.js';

export function drawThrusterAndWakeParticles(c, st, cam) {
  const sh = st?.ship;
  if (!sh) return;
  const hist = sh.wakeHistory || [];
  if (hist.length >= 1) {
    const pts = [...hist.map((p) => w2s(p.x, p.y, cam)), w2s(sh.x, sh.y, cam)];
    c.save(); c.lineCap = c.lineJoin = 'round'; traceSmooth(c, pts);
    for (const [col, w] of [['rgba(94,234,212,0.34)', 11], ['rgba(45,212,191,0.72)', 5], ['rgba(255,245,204,0.94)', 2]]) {
      c.strokeStyle = col; c.lineWidth = Math.max(w * 0.35, w * cam.zoom); c.stroke();
    }
    c.restore();
  }
  const pts = sh.wakeParticles || [];
  if (!pts.length) return;
  c.save();
  for (const p of pts) {
    const sp = w2s(p.x, p.y, cam), a = clamp(p.life / Math.max(0.01, p.maxLife), 0, 1), r = Math.max(1.2, (p.size || 2.8) * cam.zoom * a * 1.45);
    dot(c, sp.x, sp.y, r * 1.6, `rgba(94,234,212,${0.68 * a})`); dot(c, sp.x, sp.y, r * 0.72, `rgba(255,242,190,${0.9 * a})`);
  }
  c.restore();
}

export function reserveShipLayout(sh, cam, c, lay) {
  if (!sh || !lay?.boxes) return;
  const m = shipMeta(sh, cam, c), { sp, ax, ay, tw, nx, ny } = m;
  markBox(lay, sp.x - 56, sp.y - 54, 112, 106);
  markBox(lay, nx, ny, tw, 17);
  markBox(lay, Math.min(sp.x, ax) - 8, Math.min(sp.y, ay) - 8, Math.abs(ax - sp.x) + 16, Math.abs(ay - sp.y) + 16);
  const w0 = sh.wakeHistory?.at(-3) || sh.wakeHistory?.[0];
  if (w0) { const wp = w2s(w0.x, w0.y, cam); markBox(lay, wp.x - 14, wp.y - 14, 28, 28); }
  lay.boxes.push(lay.driftBox = driftBox(m, lay));
  lay.ship = m;
}

export function drawAlidadeVessel(c, sh, cam, time = 0, st = null) {
  if (!sh) return;
  const lay = st?._coverLayout || null, m = lay?.ship || shipMeta(sh, cam, c), { sp, sc, vA, ax, ay, dr, tw, dw, nx, ny } = m;
  c.save();
  c.setLineDash([6, 4]); seg(c, sp.x, sp.y, ax, ay, lin(c, sp.x, sp.y, ax, ay, [[0, '#fde68a'], [1, '#5eead4']]), 2.6); c.setLineDash([]);
  c.fillStyle = '#fde68a';
  poly(c, [[ax + Math.cos(vA) * 8, ay + Math.sin(vA) * 8], [ax + Math.cos(vA + 2.45) * 8.5, ay + Math.sin(vA + 2.45) * 8.5], [ax + Math.cos(vA - 2.45) * 8.5, ay + Math.sin(vA - 2.45) * 8.5]], true);

  if (lay?.driftBox) { const i = lay.boxes.indexOf(lay.driftBox); if (i >= 0) lay.boxes.splice(i, 1); }
  const db = driftBox(m, lay);
  badge(c, db.x, db.y, dw, 20, dr, '#a7f3d0', '#5eead4', 10.5, lay);

  c.translate(sp.x, sp.y); c.rotate(sh.angle || 0); c.scale(sc, sc);
  if (sh.thrusting) {
    const flk = 1 + Math.sin(time * 42) * 0.18;
    for (const yOff of [-14, 14]) {
      for (const [tip, hw, col] of [[-64 * flk, 7.4, 'rgba(94,234,212,0.52)'], [-52 * flk, 4.8, '#2dd4bf'], [-40 * flk, 3.0, '#fbbf24'], [-31 * flk, 1.4, '#fffef2']]) {
        c.fillStyle = col; poly(c, [[-19, yOff - hw], [tip, yOff], [-19, yOff + hw]], true);
      }
      dot(c, -20, yOff, 2.6, '#fffef2');
    }
  }
  seg(c, -10, -14, -10, 14, '#e8c476', 3.2); seg(c, 8, -13, 8, 13);
  for (const s of [-1, 1]) {
    c.fillStyle = '#fff8e6'; c.strokeStyle = '#c99b49'; c.lineWidth = 1.4;
    poly(c, [[31, s * 11], [14, s * 18], [-28, s * 17], [-22, s * 11]], true, true);
    c.fillStyle = '#f3d98b'; c.fillRect(-20, s * 13.5 - 1.6, 29, 3.2);
  }
  elli(c, 0, 0, 16, 7.5, 0, 0, Math.PI * 2, '#0c1f1e', 1.8, true); elli(c, 0, 0, 16, 7.5, 0, 0, Math.PI * 2, '#f3d98b', 1.8);
  c.fillStyle = lin(c, -5, -13, 6, 0, [[0, '#fde68a'], [1, '#b48a40']]); c.strokeStyle = '#fff3d1'; c.lineWidth = 1.1;
  poly(c, [[-7, 0], [-2, -13], [7, -4], [5, 0]], true, true);
  ring(c, -1, -1, 12.5, '#fde68a', 1.5, -Math.PI * 0.78, -Math.PI * 0.14);
  dot(c, 3, 0, 11, rad(c, 3, 0, 1, 3, 0, 11, [[0, '#a7f3d0'], [0.5, '#14b8a6'], [1, 'rgba(20,184,166,0)']]));
  dot(c, 3, 0, 5.5, '#2dd4bf'); dot(c, 4.2, -1.2, 2.0, '#ecfeff');
  c.save(); c.translate(-11, 0); c.rotate(time * 1.6);
  ring(c, 0, 0, 5.5, '#fde68a', 1.5, -1.2, 1.2); ring(c, 0, 0, 3.8, 'rgba(94,234,212,0.85)', 1.2);
  c.restore(); c.restore();

  badge(c, nx, ny, tw, 17, 'RV ALIDADE', '#fbf2dc', null, 10.5, lay);
}

export function drawScanWaveAndAnswer(c, st, cam, time = 0) {
  c.save();
  for (const w of st.scanWaves || []) {
    const sp = w2s(w.x, w.y, cam), r = Math.max(2, w.radius * cam.zoom);
    dot(c, sp.x, sp.y, r, rad(c, sp.x, sp.y, r * 0.58, sp.x, sp.y, r, [[0, 'rgba(94,234,212,0)'], [0.9, `rgba(94,234,212,${0.16 * w.alpha})`], [1, 'rgba(94,234,212,0)']]));
    for (const [f, col, lw] of [[1, `rgba(94,234,212,${0.92 * w.alpha})`, 2.8], [0.84, `rgba(167,243,208,${0.62 * w.alpha})`, 1.6], [0.68, `rgba(253,230,138,${0.32 * w.alpha})`, 1.1]]) ring(c, sp.x, sp.y, r * f, col, lw);
  }
  const lk = (st.sites || []).find((s) => s.id === st.lockedSiteId);
  if (lk) {
    const lp = w2s(lk.x, lk.y, cam), r = Math.max(18, (lk.visualRadius || 20) * cam.zoom) + 12 + Math.sin(time * 4) * 2;
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      ring(c, lp.x, lp.y, r, '#5eead4', 2.2, a - 0.28, a + 0.28);
      dot(c, lp.x + Math.cos(a) * (r + 6), lp.y + Math.sin(a) * (r + 6), 2.2, '#fde68a');
    }
  }
  const ans = st.scanAnswer;
  if (ans && (ans.timer > 0 || st.pendingDecisionSiteId === ans.siteId)) {
    const ap = w2s(ans.x, ans.y, cam), site = (st.sites || []).find((s) => s.id === ans.siteId), vr = Math.max(18, (site?.visualRadius || 22) * cam.zoom);
    const rx = site?.hasRings ? vr * 2.55 : vr * 1.25, ry = site?.hasRings ? vr * 1.18 : vr * 1.25;
    const l1 = `SCAN ANSWER · ${ans.archetypeName.toUpperCase()}`, l2 = `${ans.nextMoveTag} · R${ans.ring} ×${ans.ringMult.toFixed(1)}${ans.wonderName ? ' · WONDER' : ''}`;
    c.font = '800 11px sans-serif';
    const bw = Math.max(c.measureText(l1).width, c.measureText(l2).width) + 22, bh = 42;
    const card = pickBox([[726 - bw, ap.y + ry + 18], [726 - bw, ap.y - ry - bh - 18], [ap.x + rx * 0.45, ap.y + ry + 24], [ap.x - bw - rx * 0.25, ap.y - ry - bh - 26], [16, 76], [726 - bw, 76], [726 - bw, 480 - bh], [340, 480 - bh]], bw, bh, 10, 3, 4, st._coverLayout);
    const ang = Math.atan2(card.y + bh * 0.5 - ap.y, card.x + bw * 0.5 - ap.x), lx0 = ap.x + Math.cos(ang) * (vr + 14), ly0 = ap.y + Math.sin(ang) * (vr + 14);
    seg(c, lx0, ly0, clamp(lx0, card.x, card.x + bw), clamp(ly0, card.y, card.y + bh), 'rgba(94,234,212,0.75)', 1.5);
    dot(c, lx0, ly0, 3, '#5eead4');
    rr(c, card.x, card.y, bw, bh, 7, 'rgba(8,25,24,0.96)', '#5eead4', 1.6);
    c.textBaseline = 'middle'; txt(c, l1, card.x + 11, card.y + 14, '#5eead4', 11, 800); txt(c, l2, card.x + 11, card.y + 29, '#fde68a', 11, 800);
  }
  c.restore();
}

export function pickBox(cands, w, h, pad, mul, shiftW, lay) {
  let best = null, bestS = Infinity;
  for (const [cx, cy] of cands) {
    const x = clamp(cx, 16, 730 - w), y = clamp(cy, 74, 532 - h), box = { x, y, w, h };
    const s = (lay?.pen ? lay.pen(box, pad) * mul : 0) + (Math.abs(cx - x) + Math.abs(cy - y)) * shiftW;
    if (s < bestS) { bestS = s; best = box; }
    if (s === 0) break;
  }
  return best;
}

function shipMeta(sh, cam, c) {
  const sp = w2s(sh.x, sh.y, cam), sc = Math.max(1.7, cam.zoom * 1.76), spd = Math.hypot(sh.vx || 0, sh.vy || 0);
  const vA = spd > 2 ? Math.atan2(sh.vy, sh.vx) : sh.angle, len = clamp(40 + spd * 0.74, 52, 90);
  const ax = sp.x + Math.cos(vA) * len, ay = sp.y + Math.sin(vA) * len, dr = getDriftTelemetry(sh).text;
  c.font = '800 10.5px sans-serif';
  const tw = c.measureText('RV ALIDADE').width + 10;
  c.font = '800 11px sans-serif';
  return {
    sp, sc, vA, ax, ay, dr, tw, dw: c.measureText(dr).width + 14,
    nx: clamp(sp.x - 28 * sc, 16 + tw * 0.5, 730 - tw * 0.5) - tw * 0.5, ny: clamp(sp.y - 30 * sc, 82, 526) - 8.5,
  };
}

function driftBox({ sp, vA, ax, ay, dw }, lay) {
  return pickBox([
    [ax + Math.cos(vA) * (dw * 0.48 + 16) - dw * 0.5, ay + Math.sin(vA) * 18 - 20],
    [ax + 12, ay - 22], [ax + 12, ay + 6], [ax - dw - 12, ay - 22], [sp.x - dw * 0.5, sp.y + 44], [sp.x - dw * 0.5, sp.y - 68],
  ], dw, 20, 6, 2, 4, lay);
}

function badge(c, x, y, w, h, label, fg, br, sz, lay) {
  rr(c, x, y, w, h, br ? 5 : 4, br ? 'rgba(7,20,20,0.95)' : 'rgba(7,20,20,0.88)', br, 1.5);
  c.textBaseline = 'middle'; txt(c, label, x + w * 0.5, y + h * 0.5 + 0.5, fg, sz, 800, 'center');
  markBox(lay, x, y, w, h);
}

function traceSmooth(c, pts) {
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i += 1) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) * 0.5, (pts[i].y + pts[i + 1].y) * 0.5);
  c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}
