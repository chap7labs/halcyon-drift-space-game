// effectsRenderer.js — RV ALIDADE Vessel, Amber Ion Thrust, Ivory Drift Vector & Scan Resonance

import { getDriftTelemetry } from '../player/shipPhysics.js';
import { clamp, dot, elli, lin, markBox, poly, rad, ring, seg, txt, w2s } from './drawPrimitives.js';

const { abs, atan2, cos, hypot, max, min, sin } = Math;

export function drawThrusterAndWakeParticles(c, st, cam) {
  const sh = st?.ship; if (!sh) return;
  const hist = sh.wakeHistory || [];
  if (hist.length >= 1) {
    const pts = [...hist.map((p) => w2s(p.x, p.y, cam)), w2s(sh.x, sh.y, cam)];
    c.save(); c.lineCap = c.lineJoin = 'round'; traceSmooth(c, pts);
    for (const [col, w] of [['rgba(94,234,212,0.28)', 10], ['rgba(167,243,208,0.58)', 4.5], ['rgba(255,252,240,0.92)', 1.9]]) {
      c.strokeStyle = col; c.lineWidth = Math.max(w * 0.35, w * cam.zoom); c.stroke();
    }
    c.restore();
  }
  for (const p of sh.wakeParticles || []) {
    const sp = w2s(p.x, p.y, cam), a = clamp(p.life / max(0.01, p.maxLife), 0, 1), r = max(1.2, (p.size || 2.8) * cam.zoom * a * 1.45);
    dot(c, sp.x, sp.y, r * 1.65, `rgba(245,158,11,${0.62 * a})`); dot(c, sp.x, sp.y, r * 0.72, `rgba(255,254,235,${0.92 * a})`);
  }
}

export function reserveShipLayout(sh, cam, c, lay) {
  if (!sh || !lay?.boxes) return;
  const m = shipMeta(sh, cam, c), { sp, ax, ay, tw, nx, ny } = m;
  markBox(lay, sp.x - 42, sp.y - 40, 84, 80); markBox(lay, nx, ny, tw, 16);
  markBox(lay, min(sp.x, ax) - 8, min(sp.y, ay) - 8, abs(ax - sp.x) + 16, abs(ay - sp.y) + 16);
  const w0 = sh.wakeHistory?.at(-3) || sh.wakeHistory?.[0];
  if (w0) { const wp = w2s(w0.x, w0.y, cam); markBox(lay, wp.x - 14, wp.y - 14, 28, 28); }
  lay.boxes.push(lay.driftBox = driftBox(m, lay)); lay.ship = m;
}

export function drawAlidadeVessel(c, sh, cam, time = 0, st = null) {
  if (!sh) return;
  const lay = st?._coverLayout || null, m = lay?.ship || shipMeta(sh, cam, c), { sp, sc, vA, ax, ay, dr, tw, dw, nx, ny } = m;
  c.save();
  seg(c, sp.x, sp.y, ax, ay, '#ffffff', 2.8); c.fillStyle = '#ffffff';
  poly(c, [[ax + cos(vA) * 9, ay + sin(vA) * 9], [ax + cos(vA + 2.48) * 8.5, ay + sin(vA + 2.48) * 8.5], [ax + cos(vA - 2.48) * 8.5, ay + sin(vA - 2.48) * 8.5]], true);

  if (lay?.driftBox) { const i = lay.boxes.indexOf(lay.driftBox); if (i >= 0) lay.boxes.splice(i, 1); }
  const db = driftBox(m, lay);
  mapLabel(c, db.x, db.y, dw, 16, dr, '#ffffff', lay);

  c.translate(sp.x, sp.y); c.rotate(sh.angle || 0); c.scale(sc, sc);
  if (sh.thrusting) {
    const flk = 1 + sin(time * 42) * 0.18;
    for (const y of [-14, 14]) {
      for (const [tip, hw, col] of [[-72 * flk, 7.6, 'rgba(245,158,11,0.52)'], [-58 * flk, 5, '#f59e0b'], [-45 * flk, 3.1, '#fde68a'], [-33 * flk, 1.5, '#ffffff']]) {
        c.fillStyle = col; poly(c, [[-19, y - hw], [tip, y], [-19, y + hw]], true);
      }
      dot(c, -20, y, 2.8, '#ffffff');
    }
  }
  seg(c, -10, -14, -10, 14, '#e8c476', 3.2); seg(c, 8, -13, 8, 13);
  for (const s of [-1, 1]) {
    c.fillStyle = '#fff8e6'; c.strokeStyle = '#c99b49'; c.lineWidth = 1.4;
    poly(c, [[31, s * 11], [14, s * 18], [-28, s * 17], [-22, s * 11]], true, true);
    c.fillStyle = '#f3d98b'; c.fillRect(-20, s * 13.5 - 1.6, 29, 3.2);
  }
  elli(c, 0, 0, 16, 7.5, 0, 0, 6.28, '#0c1f1e', 1.8, true); elli(c, 0, 0, 16, 7.5, 0, 0, 6.28, '#f3d98b', 1.8);
  c.fillStyle = lin(c, -5, -13, 6, 0, [[0, '#fde68a'], [1, '#b48a40']]); c.strokeStyle = '#fff3d1'; c.lineWidth = 1.1;
  poly(c, [[-7, 0], [-2, -13], [7, -4], [5, 0]], true, true);
  ring(c, -1, -1, 12.5, '#fde68a', 1.5, -2.45, -0.44);
  dot(c, 3, 0, 11, rad(c, 3, 0, 1, 3, 0, 11, [[0, '#a7f3d0'], [0.5, '#14b8a6'], [1, 'rgba(20,184,166,0)']]));
  dot(c, 3, 0, 5.5, '#2dd4bf'); dot(c, 4.2, -1.2, 2, '#ecfeff');
  c.save(); c.translate(-11, 0); c.rotate(time * 1.6);
  ring(c, 0, 0, 5.5, '#fde68a', 1.5, -1.2, 1.2); ring(c, 0, 0, 3.8, 'rgba(94,234,212,0.85)', 1.2);
  c.restore(); c.restore();
  mapLabel(c, nx, ny, tw, 16, 'RV ALIDADE', '#fbf2dc', lay);
}

export function drawScanWaveAndAnswer(c, st, cam, time = 0) {
  c.save();
  for (const w of st.scanWaves || []) {
    const sp = w2s(w.x, w.y, cam), r = max(2, w.radius * cam.zoom);
    dot(c, sp.x, sp.y, r, rad(c, sp.x, sp.y, r * 0.62, sp.x, sp.y, r, [[0, tl(0)], [0.9, tl(0.18 * w.alpha)], [1, tl(0)]]));
    ring(c, sp.x, sp.y, r, tl(0.94 * w.alpha), 2.6); ring(c, sp.x, sp.y, r * 0.82, `rgba(167,243,208,${0.56 * w.alpha})`, 1.4);
  }
  const lk = (st.sites || []).find((s) => s.id === st.lockedSiteId);
  if (lk) {
    const lp = w2s(lk.x, lk.y, cam), r = max(18, (lk.visualRadius || 20) * cam.zoom) + 11 + sin(time * 4) * 2;
    for (let k = 0; k < 4; k += 1) {
      const a = k * 1.57 + 0.785;
      ring(c, lp.x, lp.y, r, '#5eead4', 2, a - 0.28, a + 0.28);
      dot(c, lp.x + cos(a) * (r + 6), lp.y + sin(a) * (r + 6), 2.1, '#fde68a');
    }
  }
  const ans = st.scanAnswer;
  if (ans && (ans.timer > 0 || st.pendingDecisionSiteId === ans.siteId)) {
    const ap = w2s(ans.x, ans.y, cam), site = (st.sites || []).find((s) => s.id === ans.siteId), vr = max(18, (site?.visualRadius || 22) * cam.zoom);
    const rx = site?.hasRings ? vr * 2.55 : vr * 1.25, ry = site?.hasRings ? vr * 1.18 : vr * 1.25;
    const l1 = `SCAN ANSWER · ${ans.archetypeName.toUpperCase()}`, l2 = `${ans.nextMoveTag} · R${ans.ring} ×${ans.ringMult.toFixed(1)}${ans.wonderName ? ' · WONDER' : ''}`;
    c.font = '800 11px sans-serif';
    const bw = max(c.measureText(l1).width, c.measureText(l2).width) + 20, bh = 38;
    const card = pickBox([[ap.x + rx + 18, ap.y - 19], [ap.x + rx * 0.45, ap.y + ry + 20], [ap.x - bw - rx * 0.4, ap.y - ry - 58], [998 - bw, 66], [998 - bw, 450]], bw, bh, 12, 3, 4, st._coverLayout);
    const ang = atan2(card.y + 19 - ap.y, card.x + bw * 0.5 - ap.x), lx0 = ap.x + cos(ang) * (vr + 13), ly0 = ap.y + sin(ang) * (vr + 13);
    seg(c, lx0, ly0, clamp(lx0, card.x, card.x + bw), clamp(ly0, card.y, card.y + bh), tl(0.72), 1.2); dot(c, lx0, ly0, 2.8, '#5eead4');
    c.fillStyle = 'rgba(6,17,17,0.86)'; c.fillRect(card.x, card.y, bw, bh); c.fillStyle = '#5eead4'; c.fillRect(card.x, card.y, 2.5, bh);
    c.textBaseline = 'middle'; txt(c, l1, card.x + 10, card.y + 12, '#5eead4', 11, 800); txt(c, l2, card.x + 10, card.y + 27, '#fde68a', 11, 800);
  }
  c.restore();
}

export function pickBox(cands, w, h, pad, mul, shiftW, lay) {
  let best = null, bestS = Infinity;
  for (const [cx, cy] of cands) {
    const x = clamp(cx, 18, 1006 - w), y = clamp(cy, 58, 502 - h), box = { x, y, w, h };
    const s = (lay?.pen ? lay.pen(box, pad) * mul : 0) + (abs(cx - x) + abs(cy - y)) * shiftW;
    if (s < bestS) { bestS = s; best = box; }
    if (s === 0) break;
  }
  return best;
}

const tl = (a) => `rgba(94,234,212,${a})`;

function shipMeta(sh, cam, c) {
  const sp = w2s(sh.x, sh.y, cam), sc = max(1.16, cam.zoom * 1.20), spd = hypot(sh.vx || 0, sh.vy || 0);
  const vA = spd > 2 ? atan2(sh.vy, sh.vx) : sh.angle, len = clamp(44 + spd * 0.72, 54, 92);
  const ax = sp.x + cos(vA) * len, ay = sp.y + sin(vA) * len, dr = getDriftTelemetry(sh).text;
  c.font = '800 10.5px sans-serif';
  const tw = c.measureText('RV ALIDADE').width + 8;
  return { sp, sc, vA, ax, ay, dr, tw, dw: c.measureText(dr).width + 10, nx: clamp(sp.x - 28 * sc, 18 + tw * 0.5, 1006 - tw * 0.5) - tw * 0.5, ny: clamp(sp.y - 30 * sc, 66, 492) - 8 };
}

function driftBox({ sp, vA, ax, ay, dw }, lay) {
  return pickBox([[ax + cos(vA) * (dw * 0.45 + 14) - dw * 0.5, ay + sin(vA) * 16 - 16], [ax + 14, ay - 22], [ax + 14, ay + 8], [ax - dw - 14, ay - 20], [sp.x - dw * 0.5, sp.y + 42], [sp.x - dw - 48, sp.y - 8]], dw, 16, 12, 2, 4, lay);
}

function mapLabel(c, x, y, w, h, label, fg, lay) {
  c.save(); c.shadowColor = 'rgba(4,12,12,0.96)'; c.shadowBlur = 5; c.textBaseline = 'middle';
  txt(c, label, x + w * 0.5, y + h * 0.5, fg, 10.5, 800, 'center'); c.restore(); markBox(lay, x, y, w, h);
}

function traceSmooth(c, pts) {
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i += 1) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) * 0.5, (pts[i].y + pts[i + 1].y) * 0.5);
  c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
}
