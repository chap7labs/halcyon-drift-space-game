/**
 * surfaceRenderer.js — Side-View Planetary Surface Expedition, Lander, Rover & Thermal Drill
 * Primary exports at top; terrain & strata helpers sit below.
 */

import { drawRingedGasGiant } from './planetPainter.js';

export function renderSurfaceExpedition(ctx, rs, state, time = 0) {
  if (!rs) return;
  drawAlienHorizon(ctx, rs, time);
  drawDeposits(ctx, rs);
  drawThermalDrillBeam(ctx, rs, time);
  drawArticulatedRover(ctx, rs);
  for (const p of rs.particles || []) {
    const a = Math.max(0, p.life / Math.max(0.01, p.maxLife));
    ctx.fillStyle = p.kind === 'spark' ? `rgba(251,191,36,${a})` : `rgba(216,177,104,${a * 0.7})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === 'spark' ? 2.5 : 3.2, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawAlienHorizon(ctx, rs, time = 0) {
  const b = rs.biome || {}; const terrain = rs.terrain || [];
  const sky = ctx.createLinearGradient(0, 0, 0, 480);
  sky.addColorStop(0, b.skyTop || '#1f1210'); sky.addColorStop(1, b.skyHorizon || '#a64d28');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = 'rgba(244,228,193,0.45)';
  for (let i = 0; i < 28; i += 1) ctx.fillRect((i * 193) % 1024, (i * 67) % 180, 1.5, 1.5);

  drawRingedGasGiant(ctx, 790, 168, 72, 'ochre_giant', time * 0.4, -0.28);
  ridge(ctx, b.farRidgeColor || '#5c2618', 355, 42, 0.0085, 1.2);
  ridge(ctx, b.midRidgeColor || '#7d3420', 392, 34, 0.014, 2.8);

  if (terrain.length > 1) {
    ctx.beginPath(); ctx.moveTo(0, 640);
    for (const pt of terrain) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(1024, 640); ctx.closePath();
    const g = ctx.createLinearGradient(0, 410, 0, 640);
    g.addColorStop(0, b.groundColor || '#411c13'); g.addColorStop(1, '#091212');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = b.strataGlow || '#ff9e4a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); terrain.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y))); ctx.stroke();
  }

  ctx.save(); ctx.translate(Number(rs.landerX || 110), Number(rs.landerY || 452));
  ctx.strokeStyle = '#d8b168'; ctx.lineWidth = 3; seg(ctx, -24, 0, -12, -26); seg(ctx, 24, 0, 12, -26);
  ctx.fillStyle = '#f4e4c1'; ctx.strokeStyle = '#9e7b3b'; ctx.lineWidth = 2;
  poly(ctx, [[-18, -22], [-11, -54], [11, -54], [18, -22]], true); ctx.stroke();
  ctx.strokeStyle = '#d8b168'; seg(ctx, 0, -54, 0, -82);
  ctx.fillStyle = `rgba(94,234,212,${0.55 + Math.sin(time * 4.5) * 0.45})`; ctx.beginPath(); ctx.arc(0, -84, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = '800 10px sans-serif'; ctx.fillStyle = '#fde68a'; ctx.textAlign = 'center'; ctx.fillText('LANDER · RETURN', 0, -98);
  ctx.restore();
}

export function drawArticulatedRover(ctx, rs) {
  const rv = rs.rover;
  if (!rv) return;
  const dir = rv.facing >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(rv.x, rv.y); ctx.rotate(slopeAt(rs.terrain, rv.x) * 0.72); ctx.scale(1.25, 1.25);

  const beam = ctx.createLinearGradient(dir * 20, -18, dir * 82, -8);
  beam.addColorStop(0, 'rgba(255,244,200,0.48)'); beam.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = beam; poly(ctx, [[dir * 21, -20], [dir * 82, -32], [dir * 82, 2], [dir * 21, -13]], true);

  ctx.fillStyle = '#fbf2dc'; ctx.strokeStyle = '#c49648'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(-22, -25, 44, 15, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d8b168'; ctx.fillRect(-16, -21, 18, 4);
  ctx.fillStyle = '#5eead4'; ctx.fillRect(dir > 0 ? 7 : -13, -21, 7, 4);
  ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.arc(dir * 22, -16.5, 3, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#e8c476'; ctx.lineWidth = 1.8; seg(ctx, dir * -8, -25, dir * -8, -39);
  ctx.beginPath(); ctx.arc(dir * -6, -41, 6, -0.8, 0.9); ctx.stroke();

  for (const wx of [-18, 0, 18]) {
    ctx.fillStyle = '#142020'; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(wx, -6.5, 6.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8c476'; ctx.beginPath(); ctx.arc(wx, -6.5, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawThermalDrillBeam(ctx, rs, time = 0) {
  const rv = rs.rover;
  const active = Boolean(rs.drillActive || rs.drilling);
  if (!rv) return;
  ctx.save();
  const cone = ctx.createLinearGradient(rv.x, rv.y, rv.x, rv.y + 88);
  cone.addColorStop(0, `rgba(94,234,212,${active ? 0.4 : 0.18})`); cone.addColorStop(1, 'rgba(94,234,212,0)');
  ctx.fillStyle = cone; poly(ctx, [[rv.x, rv.y - 6], [rv.x - 46, rv.y + 84], [rv.x + 46, rv.y + 84]], true);

  ctx.strokeStyle = `rgba(94,234,212,${active ? 0.45 : 0.2})`; ctx.lineWidth = 1.1;
  for (const rOff of [26, 46, 66]) { ctx.beginPath(); ctx.arc(rv.x, rv.y, rOff, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke(); }

  if (active) {
    const j = Math.sin(time * 65) * 1.4;
    for (const [col, w, len] of [['rgba(245,158,11,0.55)', 8, 44], ['#fbbf24', 4, 44], ['#fffbeb', 1.6, 42]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w; seg(ctx, rv.x, rv.y - 8, rv.x + j, rv.y + len);
    }
  }
  ctx.restore();
}

function drawDeposits(ctx, rs) {
  const rv = rs.rover || { x: 148 };
  let best = null; let minD = 130;
  for (const d of rs.deposits || []) { const dist = Math.abs(d.x - rv.x); if (!d.extracted && dist < minD) { minD = dist; best = d; } }

  ctx.save();
  for (const d of rs.deposits || []) {
    const col = d.kind === 'fuel' ? '#f59e0b' : d.kind === 'core' ? '#5eead4' : '#fde68a';
    const depY = d.surfaceY + d.depth;
    ctx.globalAlpha = d.extracted ? 0.22 : 0.94; ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(d.x, depY, 8.5, 0, Math.PI * 2); ctx.fill();
    if (d === best) {
      ctx.globalAlpha = 1;
      const label = `${d.label.toUpperCase()}${d.progress > 0 ? ` ${Math.round(d.progress * 100)}%` : ''}`;
      ctx.font = '800 10.5px sans-serif';
      const lw = ctx.measureText(label).width + 12;
      const lx = Math.max(16 + lw * 0.5, Math.min(1008 - lw * 0.5, d.x));
      const ly = Math.min(538, depY + 22);
      ctx.fillStyle = 'rgba(7,20,20,0.86)'; ctx.strokeStyle = col; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.roundRect(lx - lw * 0.5, ly - 9, lw, 18, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbf2dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, lx, ly + 0.5);
    }
  }
  ctx.restore();
}

function ridge(ctx, col, baseY, amp, freq, phase) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 640);
  for (let x = 0; x <= 1024; x += 16) ctx.lineTo(x, baseY - Math.sin(x * freq + phase) * amp - Math.cos(x * freq * 2.1) * amp * 0.45);
  ctx.lineTo(1024, 640); ctx.closePath(); ctx.fill();
}

function slopeAt(terrain, x) {
  if (!terrain || terrain.length < 2) return 0;
  const i = Math.max(1, Math.min(terrain.length - 2, Math.floor((x / 1024) * (terrain.length - 1))));
  return Math.atan2(terrain[i + 1].y - terrain[i - 1].y, Math.max(1, terrain[i + 1].x - terrain[i - 1].x));
}

function seg(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function poly(ctx, pts, fill) { ctx.beginPath(); pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.closePath(); if (fill) ctx.fill(); }
