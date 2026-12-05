/**
 * planetPainter.js — Painterly Ringed Giants, Sector Bodies & Wonder Phenomena
 * Primary exports at top; palette & shape helpers sit below.
 */

import { RING_CONFIGS } from '../world/sectorAtlas.js';

export function drawRingedGasGiant(ctx, x, y, r, style = 'ochre_giant', time = 0, tilt = -0.34) {
  const p = pal(style); const rx = r * 2.42; const ry = r * 0.62;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = rad(ctx, 0, 0, r * 0.65, 0, 0, r * 1.95, [[0, p[6]], [1, 'rgba(7,20,20,0)']]);
  dot(ctx, 0, 0, r * 1.95);

  ctx.save(); ctx.rotate(tilt); ringHalf(ctx, r, rx, ry, p, Math.PI, Math.PI * 2, 0.84); ctx.restore();

  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  const body = ctx.createLinearGradient(-r * 0.85, -r * 0.75, r * 0.9, r * 0.85);
  body.addColorStop(0, p[0]); body.addColorStop(0.52, p[1]); body.addColorStop(1, p[2]);
  ctx.fillStyle = body; ctx.fillRect(-r, -r, r * 2, r * 2);

  ctx.save(); ctx.rotate(tilt * 0.55);
  [-0.56, -0.3, -0.06, 0.22, 0.48].forEach((off, i) => {
    ctx.fillStyle = i % 2 === 0 ? p[4] : p[5]; ctx.globalAlpha = i === 2 ? 0.52 : 0.36;
    ctx.beginPath(); ctx.ellipse(0, off * r + Math.sin(time * 0.45 + i * 1.7) * r * 0.03, r * 1.15, (i === 2 ? 0.19 : 0.14) * r, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  ctx.fillStyle = rad(ctx, -r * 0.42, -r * 0.36, r * 0.22, r * 0.24, r * 0.2, r * 1.28, [[0, 'rgba(255,240,205,0.18)'], [0.5, 'rgba(7,20,20,0.08)'], [0.78, 'rgba(7,20,20,0.68)'], [1, 'rgba(4,12,12,0.94)']]);
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.strokeStyle = p[3]; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.globalAlpha = 0.72;
  ctx.beginPath(); ctx.arc(0, 0, r - 1, Math.PI * 0.88, Math.PI * 1.78); ctx.stroke();
  ctx.restore();

  ctx.save(); ctx.rotate(tilt);
  ctx.save(); ctx.beginPath(); ctx.moveTo(r * 0.15, -r * 0.15); ctx.lineTo(rx * 1.05, -ry * 1.35); ctx.lineTo(rx * 1.05, -ry * 0.05); ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(7,20,20,0.68)'; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.restore();
  ringHalf(ctx, r, rx, ry, p, 0, Math.PI, 0.95);
  ctx.restore(); ctx.restore();
}

export function drawSectorPlanet(ctx, site, sx, sy, scale, time = 0, isLocked = false, isHovered = false, layout = null) {
  if (!site) return;
  const r = Math.max(5.5, Number(site.visualRadius || 16) * scale);
  const p = pal(site.paletteKey); const rev = site.revealed !== false;

  ctx.save(); ctx.globalAlpha = rev ? 1 : 0.34;
  if (site.hasRings || site.bodyKind === 'gas_giant') drawRingedGasGiant(ctx, sx, sy, r, site.paletteKey, time, site.hasRings ? -0.34 : -0.22);
  else { ctx.fillStyle = rad(ctx, sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r, [[0, p[0]], [0.58, p[1]], [1, '#071414']]); dot(ctx, sx, sy, r); }

  if (site.relayed) { ctx.strokeStyle = `rgba(94,234,212,${0.68 + Math.sin(time * 3.2) * 0.22})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, r + 8, 0, Math.PI * 2); ctx.stroke(); }
  else if (site.hauled) { ctx.fillStyle = '#f59e0b'; ctx.fillRect(sx + r + 1, sy - 5, 7, 7); }

  const prio = isLocked || isHovered || site.name === 'Vespera-IV';
  if ((prio || r >= 20) && rev && sx >= 18 && sx <= 730 && sy >= 72 && sy <= 535) {
    const mult = (RING_CONFIGS.find((c) => c.ring === Number(site.ring)) || RING_CONFIGS[0]).yieldMultiplier;
    const label = `${site.name.toUpperCase()} · R${site.ring} ×${mult.toFixed(1)}`;
    ctx.font = '700 11px sans-serif';
    const w = ctx.measureText(label).width + 14; const h = 18;
    const belowY = sy + r + (site.hasRings ? 16 : 10); const aboveY = sy - r - (site.hasRings ? 34 : 28);
    const cx = Math.max(16, Math.min(730 - w, sx - w * 0.5));
    let chosen = null;
    for (const c of [{ x: cx, y: belowY, w, h }, { x: cx, y: aboveY, w, h }]) {
      if (c.x < 16 || c.x + w > 730 || c.y < 72 || c.y + h > 535) continue;
      if (layout?.pen && layout.pen(c, 4, site.id) > 0) continue;
      chosen = c; break;
    }
    if (!chosen && prio) chosen = { x: cx, y: Math.max(72, Math.min(535 - h, belowY + h <= 535 ? belowY : aboveY)), w, h };
    if (chosen) {
      ctx.fillStyle = isLocked ? 'rgba(12,31,30,0.94)' : 'rgba(7,20,20,0.88)';
      ctx.strokeStyle = isLocked || isHovered ? '#5eead4' : 'rgba(216,177,104,0.65)';
      ctx.lineWidth = isLocked || isHovered ? 1.5 : 1;
      ctx.beginPath(); ctx.roundRect(chosen.x, chosen.y, w, h, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isLocked || isHovered ? '#f4e4c1' : '#e6c36c';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, chosen.x + w * 0.5, chosen.y + 9.5);
      if (layout?.boxes) layout.boxes.push(chosen);
    }
  }
  ctx.restore();
}

export function drawWonderPhenomenon(ctx, wonder, cx, cy, r, time = 0) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.fillStyle = rad(ctx, 0, 0, r * 0.1, 0, 0, r * 1.15, [[0, 'rgba(245,158,11,0.48)'], [0.5, 'rgba(45,212,191,0.22)'], [1, 'rgba(7,20,20,0)']]);
  dot(ctx, 0, 0, r * 1.15);

  [0.92, 0.72, 0.5].forEach((f, i) => {
    ctx.save(); ctx.rotate(time * (i % 2 === 0 ? 0.28 : -0.36) + i * 0.8);
    ctx.strokeStyle = i === 1 ? '#5eead4' : '#d8b168'; ctx.lineWidth = i === 0 ? 2.2 : 1.4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * f, r * f * (0.48 + i * 0.14), i * 0.45, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  });

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + time * 0.4; const len = r * (0.34 + 0.14 * Math.sin(time * 2 + i));
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(244,222,156,0.72)' : 'rgba(94,234,212,0.68)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }

  ctx.fillStyle = rad(ctx, -r * 0.06, -r * 0.06, 2, 0, 0, r * 0.22, [[0, '#fff4d6'], [0.55, '#f59e0b'], [1, '#0c1f1e']]);
  dot(ctx, 0, 0, r * 0.22);
  for (let s = 0; s < 5; s += 1) {
    const a = time * 0.8 + (s / 5) * Math.PI * 2;
    ctx.fillStyle = s % 2 === 0 ? '#f4e4c1' : '#5eead4';
    dot(ctx, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.42, 3.2);
  }
  ctx.restore();
}

function ringHalf(ctx, r, rx, ry, p, startA, endA, alpha) {
  ctx.globalAlpha = alpha;
  [[1.0, 0.14, p[7]], [0.84, 0.11, p[8]], [0.69, 0.13, p[9]]].forEach(([sc, w, col]) => {
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, r * w);
    ctx.beginPath(); ctx.ellipse(0, 0, rx * sc, ry * sc, 0, startA, endA); ctx.stroke();
  });
}

function rad(ctx, x0, y0, r0, x1, y1, r1, stops) {
  const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
}

function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

function pal(key) {
  const m = {
    ochre_giant: ['f2b872', 'c96832', '361910', 'ffe7bd', 'f4e4c1', '8c3b1c', '226,135,67,.28', '216,177,104,.72', '244,228,193,.82', '181,82,40,.68'],
    jade_atoll: ['82f5d8', '2c8c7c', '0b2624', 'c4fff0', '9ef5df', '18544b', '94,234,212,.24', '94,234,212,.65', '220,250,240,.72', '45,140,124,.62'],
    ivory_shale: ['f6eedc', 'a89f8b', '272622', 'ffffff', 'faf5e8', '6c6659', '244,228,193,.2', '232,220,196,.68', '255,248,232,.8', '155,145,125,.58'],
    copper_dune: ['f5a967', 'b3552d', '2e1610', 'ffd8a8', 'f7c48d', '78341b', '217,119,6,.24', '217,130,72,.7', '247,212,170,.75', '145,68,36,.62'],
    obsidian_shard: ['b3b9c9', '484d5e', '10141a', 'dce4f5', '8e96ab', '242936', '157,183,216,.18', '157,183,216,.58', '220,228,245,.65', '84,92,114,.55'],
    amber_haze: ['ffd57a', 'c7832c', '301e0a', 'ffefc2', 'ffe6a6', '855114', '245,158,11,.26', '245,185,72,.72', '255,238,188,.78', '178,110,32,.64'],
  };
  return (m[key] || m.ochre_giant).map((v, i) => (i < 6 ? `#${v}` : `rgba(${v})`));
}
