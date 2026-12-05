// planetPainter.js — Painterly Ringed Giants, Sector Bodies & Wonder Phenomena

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { clamp, dot, elli, lin, markBox, poly, rad, ring, rr, seg, txt } from './drawPrimitives.js';

export function drawRingedGasGiant(c, x, y, r, style = 'ochre_giant', time = 0, tilt = -0.34) {
  const p = pal(style), rx = r * 2.42, ry = r * 0.62;
  c.save(); c.translate(x, y);
  dot(c, 0, 0, r * 1.95, rad(c, 0, 0, r * 0.65, 0, 0, r * 1.95, [[0, p[6]], [1, 'rgba(7,20,20,0)']]));
  c.save(); c.rotate(tilt); ringHalf(c, r, rx, ry, p, Math.PI, Math.PI * 2, 0.84); c.restore();

  c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
  c.fillStyle = lin(c, -r * 0.85, -r * 0.75, r * 0.9, r * 0.85, [[0, p[0]], [0.52, p[1]], [1, p[2]]]);
  c.fillRect(-r, -r, r * 2, r * 2);
  c.save(); c.rotate(tilt * 0.55);
  [-0.56, -0.3, -0.06, 0.22, 0.48].forEach((off, i) => {
    c.globalAlpha = i === 2 ? 0.52 : 0.36;
    elli(c, 0, off * r + Math.sin(time * 0.45 + i * 1.7) * r * 0.03, r * 1.15, (i === 2 ? 0.19 : 0.14) * r, 0, 0, Math.PI * 2, i % 2 === 0 ? p[4] : p[5], 1, true);
  });
  c.restore();
  c.fillStyle = rad(c, -r * 0.42, -r * 0.36, r * 0.22, r * 0.24, r * 0.2, r * 1.28, [[0, 'rgba(255,240,205,0.18)'], [0.5, 'rgba(7,20,20,0.08)'], [0.78, 'rgba(7,20,20,0.68)'], [1, 'rgba(4,12,12,0.94)']]);
  c.fillRect(-r, -r, r * 2, r * 2);
  c.globalAlpha = 0.72;
  ring(c, 0, 0, r - 1, p[3], Math.max(1.5, r * 0.08), Math.PI * 0.88, Math.PI * 1.78);
  c.restore();

  c.save(); c.rotate(tilt); c.save();
  poly(c, [[r * 0.15, -r * 0.15], [rx * 1.05, -ry * 1.35], [rx * 1.05, -ry * 0.05]]); c.clip();
  ringHalf(c, r, rx, ry, ['rgba(4,12,12,0.78)', 'rgba(4,12,12,0.82)', 'rgba(4,12,12,0.75)'], Math.PI, Math.PI * 2, 1); c.restore();
  ringHalf(c, r, rx, ry, p, 0, Math.PI, 0.95); c.restore(); c.restore();
}

export function drawSectorPlanet(c, site, sx, sy, scale, time = 0, locked = false, hovered = false, layout = null, state = null) {
  if (!site) return;
  const r = Math.max(5.5, (site.visualRadius || 16) * scale), p = pal(site.paletteKey), rev = site.revealed !== false;
  c.save(); c.globalAlpha = rev ? 1 : 0.34;
  if (site.hasRings || site.bodyKind === 'gas_giant') drawRingedGasGiant(c, sx, sy, r, site.paletteKey, time, site.hasRings ? -0.34 : -0.22);
  else dot(c, sx, sy, r, rad(c, sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r, [[0, p[0]], [0.58, p[1]], [1, '#071414']]));

  if (site.relayed) ring(c, sx, sy, r + 8, `rgba(94,234,212,${0.68 + Math.sin(time * 3.2) * 0.22})`, 2);
  else if (site.hauled) { c.fillStyle = '#f59e0b'; c.fillRect(sx + r + 1, sy - 5, 7, 7); }

  if (site.claimedByRival) {
    c.globalAlpha = 1;
    const dx = sx + r + 6, dy = sy - Math.min(10, r * 0.45);
    c.fillStyle = '#fb7185'; c.strokeStyle = '#fff1f2'; c.lineWidth = 1.4;
    poly(c, [[dx, dy - 6], [dx + 6, dy], [dx, dy + 6], [dx - 6, dy]], true, true);
  }

  const prio = locked || hovered || site.name === 'Vespera-IV' || site.id === state?.scanAnswer?.siteId;
  if (prio && rev && sx >= 18 && sx <= 730 && sy >= 72 && sy <= 535) {
    const mult = RING_CONFIGS[clamp(site.ring || 1, 1, 8) - 1].yieldMultiplier;
    const lbl = `${site.name.toUpperCase()} · R${site.ring} ×${mult.toFixed(1)}`;
    c.font = '700 11px sans-serif';
    const w = c.measureText(lbl).width + 14;
    const by = sy + r + (site.hasRings ? 16 : 10), ay = sy - r - (site.hasRings ? 34 : 28), cx = clamp(sx - w * 0.5, 16, 730 - w);
    const ch = [{ x: cx, y: clamp(by, 72, 517), w, h: 18 }, { x: cx, y: clamp(ay, 72, 517), w, h: 18 }]
      .sort((a, b) => (layout?.pen ? layout.pen(a, 4, site.id) - layout.pen(b, 4, site.id) : 0))[0];
    rr(c, ch.x, ch.y, w, 18, 4, locked ? 'rgba(12,31,30,0.94)' : 'rgba(7,20,20,0.88)', locked || hovered ? '#5eead4' : 'rgba(216,177,104,0.65)', locked || hovered ? 1.5 : 1);
    c.textBaseline = 'middle';
    txt(c, lbl, ch.x + w * 0.5, ch.y + 9.5, locked || hovered ? '#f4e4c1' : '#e6c36c', 11, 700, 'center');
    markBox(layout, ch.x, ch.y, w, 18);
  }
  c.restore();
}

export function drawWonderPhenomenon(c, wonder, cx, cy, r, time = 0) {
  c.save(); c.translate(cx, cy);
  dot(c, 0, 0, r * 1.18, rad(c, 0, 0, r * 0.08, 0, 0, r * 1.18, [[0, 'rgba(94,234,212,0.34)'], [0.42, 'rgba(245,158,11,0.28)'], [1, 'rgba(7,20,20,0)']]));
  const oR = r * 0.94;
  ring(c, 0, 0, oR, '#d8b168', 2.4); ring(c, 0, 0, oR * 0.92, 'rgba(244,222,156,0.45)', 1);
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * Math.PI * 2, m = i % 3 === 0, r0 = oR * (m ? 0.87 : 0.91);
    seg(c, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * oR, Math.sin(a) * oR, m ? '#fde68a' : 'rgba(216,177,104,0.6)', m ? 1.6 : 1);
  }
  [[0.82, 0.44, 0.28, '#e8c476'], [0.68, 0.56, -0.36, '#5eead4']].forEach(([f, ryF, spd, col], i) => {
    c.save(); c.rotate(time * spd + i * 0.85); elli(c, 0, 0, r * f, r * f * ryF, i * 0.4, 0, Math.PI * 2, col, 1.6); c.restore();
  });
  ring(c, 0, 0, r * 0.54 * (1 + Math.sin(time * 2.6) * 0.03), 'rgba(94,234,212,0.56)', 1.4);
  ring(c, 0, 0, r * 0.4 * (1 + Math.sin(time * 2.6 + 1.5) * 0.03), 'rgba(167,243,208,0.78)', 1.8);

  const tY = -r * 0.54, fY = r * 0.46;
  for (const [sg, c0, c1, c2] of [[-1, '#fffbeb', '#fbbf24', '#b45309'], [1, '#ecfeff', '#22d3ee', '#0f766e']]) {
    c.fillStyle = lin(c, sg * r * 0.17, tY, 0, fY, [[0, c0], [0.5, c1], [1, c2]]);
    poly(c, [[0, tY], [sg * r * 0.17, -r * 0.06], [sg * r * 0.11, r * 0.34], [0, fY]], true);
  }
  seg(c, 0, tY, 0, fY, 'rgba(255,254,242,0.9)', 1.4);
  dot(c, 0, -r * 0.06, r * 0.16, rad(c, 0, -r * 0.06, 1, 0, -r * 0.06, r * 0.16, [[0, '#ffffff'], [0.45, 'rgba(253,230,138,0.85)'], [1, 'rgba(94,234,212,0)']]));
  for (let s = 0; s < 6; s += 1) {
    const a = time * 0.72 + (s / 6) * Math.PI * 2, mx = Math.cos(a) * r * 0.72, my = Math.sin(a) * r * 0.56;
    dot(c, mx, my, 5.2, s % 2 === 0 ? 'rgba(253,230,138,0.34)' : 'rgba(94,234,212,0.34)');
    dot(c, mx, my, 2.6, s % 2 === 0 ? '#fef3c7' : '#a7f3d0');
  }
  c.restore();
}

function ringHalf(c, r, rx, ry, p, a0, a1, al) {
  c.globalAlpha = al;
  const k = p.length - 3;
  [[1.0, 0.14, p[k]], [0.84, 0.11, p[k + 1]], [0.69, 0.13, p[k + 2]]].forEach(([sc, w, col]) => elli(c, 0, 0, rx * sc, ry * sc, 0, a0, a1, col, Math.max(2, r * w)));
}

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
