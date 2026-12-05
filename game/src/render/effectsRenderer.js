/**
 * effectsRenderer.js — RV ALIDADE Catamaran Vessel, Ion Wake, Drift Vector & Scan Resonance
 * Primary exports at top; collision & coordinate helpers sit below.
 */

import { getDriftTelemetry } from '../player/shipPhysics.js';

export function drawThrusterAndWakeParticles(ctx, state, cam) {
  const pts = state?.ship?.wakeParticles || [];
  if (!pts.length) return;
  ctx.save();
  for (const p of pts) {
    const sp = w2s(p.x, p.y, cam);
    const a = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
    const rad = Math.max(1.2, (p.size || 2.8) * cam.zoom * a * 1.45);
    dot(ctx, sp.x, sp.y, rad * 1.55, `rgba(94,234,212,${0.68 * a})`);
    dot(ctx, sp.x, sp.y, rad * 0.7, `rgba(255,242,190,${0.88 * a})`);
  }
  ctx.restore();
}

export function drawAlidadeVessel(ctx, ship, cam, time = 0, state = null) {
  if (!ship) return;
  const sp = w2s(ship.x, ship.y, cam);
  const sc = Math.max(1.24, cam.zoom * 1.28);
  const layout = state?._coverLayout || null;

  ctx.save();
  const spd = Math.hypot(ship.vx || 0, ship.vy || 0);
  const vA = spd > 2 ? Math.atan2(ship.vy, ship.vx) : ship.angle;
  const len = Math.min(86, Math.max(48, 36 + spd * 0.74));
  const ax = sp.x + Math.cos(vA) * len; const ay = sp.y + Math.sin(vA) * len;

  const grad = ctx.createLinearGradient(sp.x, sp.y, ax, ay);
  grad.addColorStop(0, '#fde68a'); grad.addColorStop(1, '#5eead4');
  ctx.strokeStyle = grad; ctx.lineWidth = 2.6; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(ax, ay); ctx.stroke(); ctx.setLineDash([]);

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(ax + Math.cos(vA) * 8, ay + Math.sin(vA) * 8);
  ctx.lineTo(ax + Math.cos(vA + 2.45) * 8.5, ay + Math.sin(vA + 2.45) * 8.5);
  ctx.lineTo(ax + Math.cos(vA - 2.45) * 8.5, ay + Math.sin(vA - 2.45) * 8.5);
  ctx.closePath(); ctx.fill();

  const drift = getDriftTelemetry(ship);
  ctx.font = '800 11px sans-serif';
  const dw = ctx.measureText(drift.text).width + 14;
  const dx = Math.max(16, Math.min(730 - dw, ax + Math.cos(vA) * (dw * 0.48 + 16) - dw * 0.5));
  const dy = Math.max(74, Math.min(512, ay + Math.sin(vA) * 18 - 20));
  rr(ctx, dx, dy, dw, 20, 5, 'rgba(7,20,20,0.95)', '#5eead4', 1.5);
  ctx.fillStyle = '#a7f3d0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(drift.text, dx + dw * 0.5, dy + 10.5);
  if (layout?.boxes) layout.boxes.push({ x: dx, y: dy, w: dw, h: 20 });

  ctx.translate(sp.x, sp.y); ctx.rotate(ship.angle || 0); ctx.scale(sc, sc);
  if (ship.thrusting) {
    const flk = 1 + Math.sin(time * 42) * 0.18;
    for (const yOff of [-14, 14]) {
      flame(ctx, -18, yOff, -50 * flk, 5.5, 'rgba(94,234,212,0.72)');
      flame(ctx, -18, yOff, -39 * flk, 3.8, '#f59e0b');
      flame(ctx, -18, yOff, -29 * flk, 1.8, '#fffbeb');
    }
  }

  ctx.strokeStyle = '#e8c476'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-10, 14); ctx.moveTo(8, -13); ctx.lineTo(8, 13); ctx.stroke();

  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fbf2dc'; ctx.strokeStyle = '#b48a40'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(31, s * 11); ctx.lineTo(14, s * 18); ctx.lineTo(-28, s * 17); ctx.lineTo(-22, s * 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8c476'; ctx.fillRect(-20, s * 13.5 - 1.6, 29, 3.2);
  }

  ctx.fillStyle = '#0c1f1e'; ctx.strokeStyle = '#e8c476'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const dome = ctx.createRadialGradient(3, 0, 1, 3, 0, 11);
  dome.addColorStop(0, '#a7f3d0'); dome.addColorStop(0.5, '#14b8a6'); dome.addColorStop(1, 'rgba(20,184,166,0)');
  dot(ctx, 3, 0, 11, dome); dot(ctx, 3, 0, 5.5, '#2dd4bf'); dot(ctx, 4.2, -1.2, 2.0, '#ecfeff');
  ctx.rotate(time * 1.4); ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(-11, 0, 5, -1.1, 1.1); ctx.stroke();
  ctx.restore();

  ctx.save(); ctx.font = '800 10.5px sans-serif';
  const tw = ctx.measureText('RV ALIDADE').width + 10;
  const tx = Math.max(16 + tw * 0.5, Math.min(730 - tw * 0.5, sp.x - 32 * sc));
  const ty = Math.max(82, Math.min(526, sp.y - 34 * sc));
  rr(ctx, tx - tw * 0.5, ty - 8.5, tw, 17, 4, 'rgba(7,20,20,0.88)', null, 0);
  ctx.fillStyle = '#fbf2dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('RV ALIDADE', tx, ty + 0.5);
  if (layout?.boxes) layout.boxes.push({ x: tx - tw * 0.5, y: ty - 8.5, w: tw, h: 17 });
  ctx.restore();
}

export function drawScanWaveAndAnswer(ctx, state, cam, time = 0) {
  ctx.save();
  for (const w of state.scanWaves || []) {
    const sp = w2s(w.x, w.y, cam);
    ctx.strokeStyle = `rgba(94,234,212,${0.85 * w.alpha})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(sp.x, sp.y, w.radius * cam.zoom, 0, Math.PI * 2); ctx.stroke();
  }

  const locked = (state.sites || []).find((s) => s.id === state.lockedSiteId);
  if (locked) {
    const lp = w2s(locked.x, locked.y, cam);
    const rad = Math.max(18, (locked.visualRadius || 20) * cam.zoom) + 12 + Math.sin(time * 4) * 2;
    ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2;
    for (let k = 0; k < 4; k += 1) { const a = (k * Math.PI) / 2 + Math.PI / 4; ctx.beginPath(); ctx.arc(lp.x, lp.y, rad, a - 0.28, a + 0.28); ctx.stroke(); }
  }

  const ans = state.scanAnswer;
  if (ans && (ans.timer > 0 || state.pendingDecisionSiteId === ans.siteId)) {
    const ap = w2s(ans.x, ans.y, cam);
    const site = (state.sites || []).find((s) => s.id === ans.siteId);
    const vr = Math.max(18, (site?.visualRadius || 22) * cam.zoom);
    const l1 = `SCAN ANSWER · ${ans.archetypeName.toUpperCase()}`;
    const l2 = `${ans.nextMoveTag} · R${ans.ring} ×${ans.ringMult.toFixed(1)}${ans.wonderName ? ' · WONDER' : ''}`;
    ctx.font = '800 11px sans-serif';
    const bw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 22; const bh = 42;
    const card = pickAnswerBox(ap, vr, Boolean(site?.hasRings), bw, bh, state._coverLayout);

    const ang = Math.atan2(card.y + bh * 0.5 - ap.y, card.x + bw * 0.5 - ap.x);
    const lx0 = ap.x + Math.cos(ang) * (vr + 14); const ly0 = ap.y + Math.sin(ang) * (vr + 14);
    ctx.strokeStyle = 'rgba(94,234,212,0.75)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(lx0, ly0); ctx.lineTo(Math.max(card.x, Math.min(card.x + bw, lx0)), Math.max(card.y, Math.min(card.y + bh, ly0))); ctx.stroke();
    dot(ctx, lx0, ly0, 3, '#5eead4');

    rr(ctx, card.x, card.y, bw, bh, 7, 'rgba(8,25,24,0.96)', '#5eead4', 1.6);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5eead4'; ctx.fillText(l1, card.x + 11, card.y + 14);
    ctx.fillStyle = '#fde68a'; ctx.fillText(l2, card.x + 11, card.y + 29);
  }
  ctx.restore();
}

function flame(ctx, x0, y0, tipX, hw, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, y0 - hw); ctx.lineTo(tipX, y0); ctx.lineTo(x0, y0 + hw); ctx.closePath(); ctx.fill();
}

function dot(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

function rr(ctx, x, y, w, h, r, fill, stroke, lw) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function pickAnswerBox(ap, vr, hasRings, bw, bh, layout) {
  const rx = hasRings ? vr * 2.55 : vr * 1.25; const ry = hasRings ? vr * 1.18 : vr * 1.25;
  let best = null; let bestScore = Infinity;
  for (const [cx, cy] of [[726 - bw, ap.y + ry + 18], [726 - bw, ap.y - ry - bh - 18], [ap.x + rx * 0.45, ap.y + ry + 24], [ap.x - bw - rx * 0.25, ap.y - ry - bh - 26], [16, ap.y + ry + 24], [ap.x - bw * 0.5, ap.y + ry + 36]]) {
    const x = Math.max(16, Math.min(730 - bw, cx)); const y = Math.max(74, Math.min(532 - bh, cy));
    const box = { x, y, w: bw, h: bh };
    const score = (layout?.pen ? layout.pen(box, 8) * 3 : 0) + Math.abs(cx - x) * 4 + Math.abs(cy - y) * 4;
    if (score < bestScore) { bestScore = score; best = box; }
  }
  return best || { x: 16, y: 76, w: bw, h: bh };
}

function w2s(wx, wy, cam) { return { x: (wx - cam.x) * cam.zoom + cam.centerX, y: (wy - cam.y) * cam.zoom + cam.centerY }; }
