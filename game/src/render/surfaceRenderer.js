// surfaceRenderer.js — Side-View Planetary Surface Expedition, Lander, Rover & Thermal Drill

import { drawRingedGasGiant } from './planetPainter.js';
import { clamp, dot, lin, poly, rad, ring, rr, seg, txt } from './drawPrimitives.js';

export function renderSurfaceExpedition(c, rs, st, time = 0) {
  if (!rs) return;
  drawAlienHorizon(c, rs, time); drawDeposits(c, rs); drawThermalDrillBeam(c, rs, time); drawArticulatedRover(c, rs);
  const rv = rs.rover;
  if (rv && (Math.abs(rv.vx || 0) > 8 || rs.drillActive)) {
    const dir = rv.facing >= 0 ? 1 : -1;
    for (let i = 0; i < 3; i += 1) {
      const px = rv.x - dir * (16 + i * 10) + Math.sin(time * 24 + i * 2) * 4, py = rv.y - 4 - i * 3;
      dot(c, px, py, 14 - i * 2, rad(c, px, py, 1, px, py, 14 - i * 2, [[0, 'rgba(226,176,104,0.42)'], [1, 'rgba(216,177,104,0)']]));
    }
  }
  for (const p of rs.particles || []) {
    const a = Math.max(0, p.life / Math.max(0.01, p.maxLife));
    if (p.kind === 'spark') { dot(c, p.x, p.y, 2.2, `rgba(255,250,220,${a})`); seg(c, p.x, p.y, p.x - (p.vx || 0) * 0.04, p.y - (p.vy || 0) * 0.04, `rgba(251,191,36,${a * 0.85})`, 1.6); }
    else dot(c, p.x, p.y, 4.8 * (1.2 - a * 0.35), `rgba(216,177,104,${a * 0.55})`);
  }
}

export function drawAlienHorizon(c, rs, time = 0) {
  const b = rs.biome || {}, tr = rs.terrain || [];
  c.fillStyle = lin(c, 0, 0, 0, 480, [[0, b.skyTop || '#1f1210'], [1, b.skyHorizon || '#a64d28']]); c.fillRect(0, 0, 1024, 640);
  c.fillStyle = 'rgba(244,228,193,0.45)';
  for (let i = 0; i < 28; i += 1) c.fillRect((i * 193) % 1024, (i * 67) % 180, 1.5, 1.5);
  drawRingedGasGiant(c, 790, 168, 72, 'ochre_giant', time * 0.4, -0.28);
  ridge(c, b.farRidgeColor || '#5c2618', 355, 42, 0.0085, 1.2); ridge(c, b.midRidgeColor || '#7d3420', 392, 34, 0.014, 2.8);

  if (tr.length > 1) {
    c.save(); c.fillStyle = lin(c, 0, 410, 0, 640, [[0, b.groundColor || '#411c13'], [1, '#091212']]);
    poly(c, [[0, 640], ...tr.map((pt) => [pt.x, pt.y]), [1024, 640]], true);
    c.clip(); drawStrataBands(c, tr, b.strataGlow || '#ff9e4a'); c.restore();
    c.strokeStyle = b.strataGlow || '#ff9e4a'; c.lineWidth = 2.4; c.beginPath();
    tr.forEach((pt, i) => (i === 0 ? c.moveTo(pt.x, pt.y) : c.lineTo(pt.x, pt.y))); c.stroke();
  }

  c.save(); c.translate(rs.landerX || 110, rs.landerY || 452);
  seg(c, -24, 0, -12, -26, '#d8b168', 3); seg(c, 24, 0, 12, -26);
  c.fillStyle = '#f4e4c1'; c.strokeStyle = '#9e7b3b'; c.lineWidth = 2;
  poly(c, [[-18, -22], [-11, -54], [11, -54], [18, -22]], true, true);
  seg(c, 0, -54, 0, -82, '#d8b168', 2);
  dot(c, 0, -84, 5.5, `rgba(94,234,212,${0.55 + Math.sin(time * 4.5) * 0.45})`);
  txt(c, 'LANDER · RETURN', 0, -98, '#fde68a', 10, 800, 'center'); c.restore();
}

export function drawArticulatedRover(c, rs) {
  const rv = rs.rover;
  if (!rv) return;
  const dir = rv.facing >= 0 ? 1 : -1;
  c.save(); c.translate(rv.x, rv.y); c.rotate(slopeAt(rs.terrain, rv.x) * 0.72); c.scale(1.25, 1.25);
  c.fillStyle = lin(c, dir * 20, -18, dir * 82, -8, [[0, 'rgba(255,244,200,0.48)'], [1, 'rgba(255,244,200,0)']]);
  poly(c, [[dir * 21, -20], [dir * 82, -32], [dir * 82, 2], [dir * 21, -13]], true);
  rr(c, -22, -25, 44, 15, 4, '#fbf2dc', '#c49648', 1.8);
  c.fillStyle = '#d8b168'; c.fillRect(-16, -21, 18, 4); c.fillStyle = '#5eead4'; c.fillRect(dir > 0 ? 7 : -13, -21, 7, 4);
  dot(c, dir * 22, -16.5, 3, '#fffbeb');
  seg(c, dir * -8, -25, dir * -8, -39, '#e8c476', 1.8); ring(c, dir * -6, -41, 6, '#e8c476', 1.8, -0.8, 0.9);
  for (const wx of [-18, 0, 18]) { dot(c, wx, -6.5, 6.8, '#142020'); ring(c, wx, -6.5, 6.8, '#fde68a', 2.2); dot(c, wx, -6.5, 2.2, '#e8c476'); }
  c.restore();
}

export function drawThermalDrillBeam(c, rs, time = 0) {
  const rv = rs.rover, act = Boolean(rs.drillActive || rs.drilling);
  if (!rv) return;
  c.save();
  c.fillStyle = lin(c, rv.x, rv.y, rv.x, rv.y + 88, [[0, `rgba(94,234,212,${act ? 0.42 : 0.18})`], [1, 'rgba(94,234,212,0)']]);
  poly(c, [[rv.x, rv.y - 6], [rv.x - 46, rv.y + 84], [rv.x + 46, rv.y + 84]], true);
  for (const rOff of [26, 46, 66]) ring(c, rv.x, rv.y, rOff, `rgba(94,234,212,${act ? 0.45 : 0.2})`, 1.1, Math.PI * 0.28, Math.PI * 0.72);

  if (act) {
    const dep = (rs.deposits || []).find((d) => !d.extracted && Math.abs(d.x - rv.x) <= 46);
    const iy = dep ? Math.min(rv.y + 72, dep.surfaceY + dep.depth) : rv.y + 46, ix = rv.x + Math.sin(time * 65) * 1.4;
    for (const [col, w] of [['rgba(245,158,11,0.52)', 11], ['#fbbf24', 5.5], ['#5eead4', 2.8], ['#fffef5', 1.6]]) seg(c, rv.x, rv.y - 8, ix, iy, col, w);
    dot(c, ix, iy, 26, rad(c, ix, iy, 2, ix, iy, 26, [[0, '#ffffff'], [0.35, 'rgba(253,230,138,0.92)'], [0.7, 'rgba(245,158,11,0.4)'], [1, 'rgba(245,158,11,0)']]));
    for (let k = 0; k < 6; k += 1) { const a = time * 14 + (k / 6) * Math.PI * 2, len = 10 + (k % 2) * 8; seg(c, ix, iy, ix + Math.cos(a) * len, iy + Math.sin(a) * len, '#fffef2', 1.8); }
  }
  c.restore();
}

function drawStrataBands(c, tr, glowCol) {
  for (const [d, fill] of [[18, 'rgba(216,138,62,0.28)'], [44, 'rgba(164,82,36,0.34)'], [76, 'rgba(226,160,82,0.22)'], [114, 'rgba(84,40,22,0.38)']]) {
    const pts = tr.map((pt, i) => [pt.x, pt.y + d + Math.sin(i * 0.25 + d) * 4]);
    c.fillStyle = fill; poly(c, [[0, 640], ...pts, [1024, 640]], true);
    c.strokeStyle = d === 18 ? glowCol : 'rgba(244,200,132,0.22)'; c.lineWidth = d === 18 ? 1.4 : 1; c.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y))); c.stroke();
  }
}

function drawDeposits(c, rs) {
  const rv = rs.rover || { x: 148 }; let best = null, minD = 130;
  for (const d of rs.deposits || []) { const dist = Math.abs(d.x - rv.x); if (!d.extracted && dist < minD) { minD = dist; best = d; } }
  c.save();
  for (const d of rs.deposits || []) {
    const col = d.kind === 'fuel' ? '#f59e0b' : d.kind === 'core' ? '#5eead4' : '#fde68a', dy = d.surfaceY + d.depth;
    c.globalAlpha = d.extracted ? 0.22 : 0.94;
    if (!d.extracted) {
      for (const [x1, y1, x2, y2] of [[-14, -8, -28, -14], [15, -6, 30, -12], [-8, 12, -20, 24], [10, 10, 22, 22]]) {
        c.beginPath(); c.moveTo(d.x, dy); c.lineTo(d.x + x1, dy + y1); c.lineTo(d.x + x2, dy + y2);
        c.strokeStyle = col; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = 'rgba(255,254,235,0.75)'; c.lineWidth = 0.9; c.stroke();
      }
      dot(c, d.x, dy, 18, rad(c, d.x, dy, 2, d.x, dy, 18, [[0, col], [1, 'rgba(7,20,20,0)']]));
    }
    c.fillStyle = col; poly(c, [[d.x, dy - 10], [d.x + 8, dy - 2], [d.x + 5, dy + 8], [d.x - 5, dy + 8], [d.x - 8, dy - 2]], true);
    dot(c, d.x, dy, 3, '#fffbeb');
    if (d === best) {
      c.globalAlpha = 1;
      const lbl = `${d.label.toUpperCase()}${d.progress > 0 ? ` ${Math.round(d.progress * 100)}%` : ''}`;
      c.font = '800 10.5px sans-serif';
      const lw = c.measureText(lbl).width + 12, lx = clamp(d.x, 16 + lw * 0.5, 1008 - lw * 0.5), ly = Math.min(538, dy + 24);
      rr(c, lx - lw * 0.5, ly - 9, lw, 18, 4, 'rgba(7,20,20,0.88)', col, 1.1);
      c.textBaseline = 'middle'; txt(c, lbl, lx, ly + 0.5, '#fbf2dc', 10.5, 800, 'center');
    }
  }
  c.restore();
}

function ridge(c, col, baseY, amp, freq, phase) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, 640);
  for (let x = 0; x <= 1024; x += 16) c.lineTo(x, baseY - Math.sin(x * freq + phase) * amp - Math.cos(x * freq * 2.1) * amp * 0.45);
  c.lineTo(1024, 640); c.closePath(); c.fill();
}

function slopeAt(tr, x) {
  if (!tr || tr.length < 2) return 0;
  const i = clamp(Math.floor((x / 1024) * (tr.length - 1)), 1, tr.length - 2);
  return Math.atan2(tr[i + 1].y - tr[i - 1].y, Math.max(1, tr[i + 1].x - tr[i - 1].x));
}
