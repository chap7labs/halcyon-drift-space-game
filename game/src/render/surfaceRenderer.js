// surfaceRenderer.js — Side-View Planetary Surface, Ruin Monolith, Bioluminescent Crystals & Thermal Drill

import { drawRingedGasGiant } from './planetPainter.js';
import { clamp, dot, lin, poly, rad, ring, rr, seg, txt } from './drawPrimitives.js';

const { abs, atan2, cos, floor, max, min, round, sin } = Math;

export function renderSurfaceExpedition(c, rs, st, time = 0) {
  if (!rs) return;
  drawAlienHorizon(c, rs, time); drawCrystals(c, rs, time);
  drawDeposits(c, rs); drawThermalDrillBeam(c, rs, time); drawArticulatedRover(c, rs, time);
  const rv = rs.rover;
  if (rv && (abs(rv.vx || 0) > 8 || rs.drillActive)) {
    const dir = rv.facing >= 0 ? 1 : -1;
    for (let i = 0; i < 3; i += 1) {
      const px = rv.x - dir * (16 + i * 10) + sin(time * 24 + i * 2) * 4, py = rv.y - 4 - i * 3, rd = 14 - i * 2;
      dot(c, px, py, rd, rad(c, px, py, 1, px, py, rd, [[0, 'rgba(226,176,104,0.42)'], [1, 'rgba(216,177,104,0)']]));
    }
  }
  for (const p of rs.particles || []) {
    const a = max(0, p.life / max(0.01, p.maxLife));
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
  ridge(c, b.farRidgeColor || '#5c2618', 355, 42, 0.0085, 1.2);
  drawRuinArch(c, 412, ridgeY(392, 34, 0.014, 2.8, 412) + 28, time);
  ridge(c, b.midRidgeColor || '#7d3420', 392, 34, 0.014, 2.8);
  if (tr.length > 1) {
    c.save(); c.fillStyle = lin(c, 0, 410, 0, 640, [[0, b.groundColor || '#411c13'], [1, '#091212']]);
    poly(c, [[0, 640], ...tr.map((pt) => [pt.x, pt.y]), [1024, 640]], true); c.clip();
    for (const [d, f] of [[18, '216,138,62,.28'], [44, '164,82,36,.34'], [76, '226,160,82,.22'], [114, '84,40,22,.38']]) {
      const pts = tr.map((pt, i) => [pt.x, pt.y + d + sin(i * 0.25 + d) * 4]);
      c.fillStyle = `rgba(${f})`; poly(c, [[0, 640], ...pts, [1024, 640]], true);
      c.strokeStyle = d === 18 ? (b.strataGlow || '#ff9e4a') : 'rgba(244,200,132,0.22)'; c.lineWidth = d === 18 ? 1.4 : 1;
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    }
    c.restore(); c.strokeStyle = b.strataGlow || '#ff9e4a'; c.lineWidth = 2.4; c.beginPath();
    tr.forEach((pt, i) => (i ? c.lineTo(pt.x, pt.y) : c.moveTo(pt.x, pt.y))); c.stroke();
  }
  c.save(); c.translate(rs.landerX || 110, rs.landerY || 452);
  seg(c, -24, 0, -12, -26, '#d8b168', 3); seg(c, 24, 0, 12, -26);
  c.fillStyle = '#f4e4c1'; c.strokeStyle = '#9e7b3b'; c.lineWidth = 2;
  poly(c, [[-18, -22], [-11, -54], [11, -54], [18, -22]], true, true);
  seg(c, 0, -54, 0, -82, '#d8b168', 2); dot(c, 0, -84, 5.5, tl(0.55 + sin(time * 4.5) * 0.45));
  txt(c, 'LANDER · RETURN', 0, -98, '#fde68a', 10, 800, 'center'); c.restore();
}

export function drawArticulatedRover(c, rs, time = 0) {
  const rv = rs.rover; if (!rv) return;
  const dir = rv.facing >= 0 ? 1 : -1;
  c.save(); c.translate(rv.x, rv.y); c.rotate(slopeAt(rs.terrain, rv.x) * 0.72); c.scale(1.25, 1.25);
  c.fillStyle = lin(c, dir * 20, -18, dir * 82, -8, [[0, 'rgba(255,244,200,0.48)'], [1, 'rgba(255,244,200,0)']]);
  poly(c, [[dir * 21, -20], [dir * 82, -32], [dir * 82, 2], [dir * 21, -13]], true);
  rr(c, -22, -25, 44, 15, 4, '#fbf2dc', '#c49648', 1.8);
  c.fillStyle = '#d8b168'; c.fillRect(-16, -21, 18, 4); c.fillStyle = '#5eead4'; c.fillRect(dir > 0 ? 7 : -13, -21, 7, 4);
  dot(c, dir * 22, -16.5, 3, '#fffbeb'); seg(c, dir * -8, -25, dir * -8, -39, '#e8c476', 1.8); ring(c, dir * -6, -41, 6, '#e8c476', 1.8, -0.8, 0.9);
  for (let i = 0; i < 3; i += 1) { const p = (time * 1.15 + i * 0.33) % 1; ring(c, dir * -6, -41, 10 + p * 44, tl((1 - p) * 0.68), 1.4, -2.67, -0.47); }
  for (const wx of [-18, 0, 18]) { dot(c, wx, -6.5, 6.8, '#142020'); ring(c, wx, -6.5, 6.8, '#fde68a', 2.2); dot(c, wx, -6.5, 2.2, '#e8c476'); }
  c.restore();
}

export function drawThermalDrillBeam(c, rs, time = 0) {
  const rv = rs.rover, act = Boolean(rs.drillActive || rs.drilling); if (!rv) return;
  c.save();
  c.fillStyle = lin(c, rv.x, rv.y, rv.x, rv.y + 88, [[0, tl(act ? 0.42 : 0.18)], [1, tl(0)]]);
  poly(c, [[rv.x, rv.y - 6], [rv.x - 46, rv.y + 84], [rv.x + 46, rv.y + 84]], true);
  for (const rOff of [26, 46, 66]) ring(c, rv.x, rv.y, rOff, tl(act ? 0.45 : 0.2), 1.1, 0.88, 2.26);
  if (act) {
    const dep = (rs.deposits || []).find((d) => !d.extracted && abs(d.x - rv.x) <= 46);
    const iy = dep ? min(rv.y + 72, dep.surfaceY + dep.depth) : rv.y + 46, ix = rv.x + sin(time * 65) * 1.4;
    for (const [col, w] of [['rgba(245,158,11,0.52)', 11], ['#fbbf24', 5.5], ['#5eead4', 2.8], ['#fffef5', 1.6]]) seg(c, rv.x, rv.y - 8, ix, iy, col, w);
    dot(c, ix, iy, 26, rad(c, ix, iy, 2, ix, iy, 26, [[0, '#fff'], [0.35, 'rgba(253,230,138,0.92)'], [1, 'rgba(245,158,11,0)']]));
    for (let k = 0; k < 6; k += 1) { const a = time * 14 + k * 1.047, l = 10 + (k % 2) * 8; seg(c, ix, iy, ix + cos(a) * l, iy + sin(a) * l, '#fffef2', 1.8); }
  }
  c.restore();
}

const tl = (a) => `rgba(94,234,212,${a})`, dk = 'rgba(7,20,20,0)';

function drawRuinArch(c, ax, baseY, time) {
  c.save(); c.translate(ax, baseY);
  dot(c, 0, -56, 52, rad(c, 0, -56, 4, 0, -56, 52, [[0, tl(0.28)], [1, dk]]));
  c.fillStyle = '#241816'; c.strokeStyle = '#9e7b3b'; c.lineWidth = 1.6;
  for (const pts of [[[-34, 0], [-28, -96], [-12, -96], [-16, 0]], [[16, 0], [12, -96], [28, -96], [34, 0]], [[-38, -94], [-22, -112], [22, -112], [38, -94]]]) poly(c, pts, true, true);
  ring(c, 0, -64, 20, '#d8b168', 2.2); ring(c, 0, -64, 13, tl(0.65 + sin(time * 2.4) * 0.25), 1.6); dot(c, 0, -64, 4, '#a7f3d0');
  c.restore();
}

function drawCrystals(c, rs, time) {
  const tr = rs.terrain || []; if (tr.length < 2) return;
  c.save();
  for (const [cx, h, col] of [[258, 22, '#5eead4'], [542, 26, '#fde68a'], [684, 19, '#5eead4'], [932, 24, '#a7f3d0']]) {
    const gy = tr[clamp(floor((cx / 1024) * (tr.length - 1)), 0, tr.length - 1)]?.y || 452;
    dot(c, cx, gy - 8, 20, rad(c, cx, gy - 8, 2, cx, gy - 8, 20, [[0, tl(0.25 + sin(time * 2 + cx) * 0.08)], [1, dk]]));
    c.fillStyle = col; c.strokeStyle = 'rgba(255,254,240,0.7)'; c.lineWidth = 0.9;
    for (const [dx, topY, w] of [[-7, -h * 0.72, 4], [0, -h, 5], [7, -h * 0.64, 3.8]]) poly(c, [[cx + dx - w, gy + 2], [cx + dx, gy + topY], [cx + dx + w, gy + 2]], true, true);
  }
  c.restore();
}

function drawDeposits(c, rs) {
  const rv = rs.rover || { x: 148 }; let best = null, minD = 130;
  for (const d of rs.deposits || []) { const dist = abs(d.x - rv.x); if (!d.extracted && dist < minD) { minD = dist; best = d; } }
  c.save();
  for (const d of rs.deposits || []) {
    const col = d.kind === 'fuel' ? '#f59e0b' : d.kind === 'core' ? '#5eead4' : '#fde68a', dy = d.surfaceY + d.depth;
    c.globalAlpha = d.extracted ? 0.22 : 0.94;
    if (!d.extracted) {
      for (const [x1, y1, x2, y2] of [[-14, -8, -28, -14], [15, -6, 30, -12], [-8, 12, -20, 24], [10, 10, 22, 22]]) {
        seg(c, d.x, dy, d.x + x1, dy + y1, col, 2.4); seg(c, d.x + x1, dy + y1, d.x + x2, dy + y2, col, 1.8);
      }
      dot(c, d.x, dy, 18, rad(c, d.x, dy, 2, d.x, dy, 18, [[0, col], [1, dk]]));
    }
    c.fillStyle = col; poly(c, [[d.x, dy - 10], [d.x + 8, dy - 2], [d.x + 5, dy + 8], [d.x - 5, dy + 8], [d.x - 8, dy - 2]], true);
    dot(c, d.x, dy, 3, '#fffbeb');
    if (d === best) {
      c.globalAlpha = 1; const lbl = `${d.label.toUpperCase()}${d.progress > 0 ? ` ${round(d.progress * 100)}%` : ''}`;
      c.font = '800 10.5px sans-serif';
      const lw = c.measureText(lbl).width + 12, off = d.x > 160 ? -112 : 112;
      const lx = clamp(d.x + off, 16 + lw * 0.5, 1008 - lw * 0.5), ly = clamp(dy + 14, 80, 548);
      seg(c, d.x, dy, lx + (off < 0 ? lw * 0.45 : -lw * 0.45), ly, col, 1.1);
      rr(c, lx - lw * 0.5, ly - 9, lw, 18, 4, 'rgba(7,20,20,0.9)', col, 1.1);
      c.textBaseline = 'middle'; txt(c, lbl, lx, ly + 0.5, '#fbf2dc', 10.5, 800, 'center');
    }
  }
  c.restore();
}

function ridgeY(b, a, f, p, x) { return b - sin(x * f + p) * a - cos(x * f * 2.1) * a * 0.45; }
function ridge(c, col, b, a, f, p) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, 640);
  for (let x = 0; x <= 1024; x += 16) c.lineTo(x, ridgeY(b, a, f, p, x));
  c.lineTo(1024, 640); c.closePath(); c.fill();
}
function slopeAt(tr, x) {
  if (!tr || tr.length < 2) return 0;
  const i = clamp(floor((x / 1024) * (tr.length - 1)), 1, tr.length - 2);
  return atan2(tr[i + 1].y - tr[i - 1].y, max(1, tr[i + 1].x - tr[i - 1].x));
}
