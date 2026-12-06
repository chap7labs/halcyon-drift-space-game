// planetPainter.js — Painterly Ringed Giants, Sector Bodies & Wonder Phenomena

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { clamp, dot, elli, lin, markBox, poly, rad, ring, seg, txt } from './drawPrimitives.js';

export function drawRingedGasGiant(c, x, y, r, style = 'ochre_giant', time = 0, tilt = -0.34) {
  const p = pal(style), rx = r * 2.42, ry = r * 0.62;
  c.save(); c.translate(x, y);
  dot(c, 0, 0, r * 1.95, rad(c, 0, 0, r * 0.65, 0, 0, r * 1.95, [[0, p[6]], [1, g0]]));
  c.save(); c.rotate(tilt); ringHalf(c, r, rx, ry, p, Math.PI, 6.28, 0.84); c.restore();

  c.save(); c.beginPath(); c.arc(0, 0, r, 0, 6.28); c.clip();
  c.fillStyle = lin(c, -r * 0.85, -r * 0.75, r * 0.9, r * 0.85, [[0, p[0]], [0.52, p[1]], [1, p[2]]]);
  c.fillRect(-r, -r, r * 2, r * 2);
  c.save(); c.rotate(tilt * 0.55);
  [-0.56, -0.3, -0.06, 0.22, 0.48].forEach((off, i) => {
    c.globalAlpha = i === 2 ? 0.52 : 0.36;
    elli(c, 0, off * r + Math.sin(time * 0.45 + i * 1.7) * r * 0.03, r * 1.15, (i === 2 ? 0.19 : 0.14) * r, 0, 0, 6.28, i % 2 ? p[5] : p[4], 1, true);
  });
  c.restore(); shadeSphere(c, r, p[3], 0.72); c.restore();

  c.save(); c.rotate(tilt); c.save();
  poly(c, [[r * 0.15, -r * 0.15], [rx * 1.05, -ry * 1.35], [rx * 1.05, -ry * 0.05]]); c.clip();
  const dk = 'rgba(4,12,12,0.8)'; ringHalf(c, r, rx, ry, [dk, dk, dk], Math.PI, 6.28, 1); c.restore();
  ringHalf(c, r, rx, ry, p, 0, Math.PI, 0.95); c.restore(); c.restore();
}

export function drawSectorPlanet(c, site, sx, sy, scale, time = 0, locked = false, hovered = false, layout = null, state = null) {
  if (!site) return;
  const r = Math.max(5.5, (site.visualRadius || 16) * scale), p = pal(site.paletteKey), rev = site.revealed !== false;
  c.save(); c.globalAlpha = rev ? 1 : 0.34;
  if (site.hasRings || site.bodyKind === 'gas_giant') drawRingedGasGiant(c, sx, sy, r, site.paletteKey, time, site.hasRings ? -0.34 : -0.22);
  else drawWorld(c, site, sx, sy, r, p, time);

  if (site.relayed) ring(c, sx, sy, r + 7, `rgba(94,234,212,${0.68 + Math.sin(time * 3.2) * 0.22})`, 2);
  else if (site.hauled) { c.fillStyle = '#f59e0b'; c.fillRect(sx + r + 1, sy - 5, 7, 7); }
  if (site.claimedByRival) {
    c.globalAlpha = 1; const dx = sx + r + 6, dy = sy - Math.min(10, r * 0.45);
    c.fillStyle = '#fb7185'; c.strokeStyle = '#fff1f2'; c.lineWidth = 1.4;
    poly(c, [[dx, dy - 6], [dx + 6, dy], [dx, dy + 6], [dx - 6, dy]], true, true);
  }

  const prio = locked || hovered || site.name === 'Vespera-IV' || site.id === state?.scanAnswer?.siteId;
  if (prio && rev && sx >= 18 && sx <= 1006 && sy >= 58 && sy <= 502) {
    const mult = RING_CONFIGS[clamp(site.ring || 1, 1, 8) - 1].yieldMultiplier;
    const lbl = `${site.name.toUpperCase()} · R${site.ring} ×${mult.toFixed(1)}`;
    c.font = '800 11px sans-serif';
    const w = c.measureText(lbl).width + 8, cx = clamp(sx - w * 0.5, 18, 1006 - w), rx = r * (site.hasRings ? 2.55 : 1.2);
    const bx = (x, y) => ({ x: clamp(x, 18, 1006 - w), y: clamp(y, 58, 486), w, h: 16 });
    const ch = [bx(cx, sy + r + (site.hasRings ? 16 : 10)), bx(cx, sy - r - (site.hasRings ? 28 : 22)), bx(sx - rx - w - 10, sy - 8), bx(sx + rx + 10, sy - 8)]
      .sort((a, b) => (layout?.pen ? layout.pen(a, 12, site.id) - layout.pen(b, 12, site.id) : 0))[0];
    c.save(); c.shadowColor = 'rgba(4,12,12,0.96)'; c.shadowBlur = 5; c.textBaseline = 'middle';
    txt(c, lbl, ch.x + w * 0.5, ch.y + 8, locked || hovered ? '#fbf2dc' : '#e6c36c', 11, 800, 'center');
    c.restore(); markBox(layout, ch.x, ch.y, w, 16);
  }
  c.restore();
}

export function drawWonderPhenomenon(c, wonder, cx, cy, r, time = 0) {
  c.save(); c.translate(cx, cy);
  ring(c, 0, 0, r * 0.94, '#d8b168', 2.2); ring(c, 0, 0, r * 0.54, 'rgba(94,234,212,0.56)', 1.4);
  c.save(); c.rotate(time * 0.28); elli(c, 0, 0, r * 0.82, r * 0.36, 0.4, 0, 6.28, '#e8c476', 1.6); c.restore();
  c.fillStyle = '#fbbf24'; poly(c, [[0, -r * 0.54], [r * 0.16, 0], [0, r * 0.46], [-r * 0.16, 0]], true);
  c.restore();
}

function drawWorld(c, site, sx, sy, r, p, time) {
  const sd = (Number(site.discoveryId || 0) * 1.37 + site.ring * 0.71) % 6.28;
  const band = site.paletteKey === 'amber_haze' || site.paletteKey === 'copper_dune';
  c.save();
  dot(c, sx, sy, r * 1.35, rad(c, sx, sy, r * 0.55, sx, sy, r * 1.35, [[0, p[6]], [1, g0]]));
  c.translate(sx, sy); c.beginPath(); c.arc(0, 0, r, 0, 6.28); c.clip();
  c.fillStyle = lin(c, -r * 0.8, -r * 0.75, r * 0.85, r * 0.85, [[0, p[0]], [0.54, p[1]], [1, p[2]]]);
  c.fillRect(-r, -r, r * 2, r * 2);
  c.save(); c.rotate((sd % 1.2) - 0.55);
  for (let i = 0; i < 4; i += 1) {
    c.globalAlpha = 0.4;
    if (band) elli(c, Math.sin(sd + i) * r * 0.15, (i * 0.34 - 0.5) * r + Math.sin(time * 0.5 + i + sd) * r * 0.04, r * 1.1, r * 0.16, 0, 0, 6.28, i % 2 ? p[5] : p[4], 1, true);
    else elli(c, Math.cos(sd + i * 1.6) * r * 0.42, Math.sin(sd + i * 1.6) * r * 0.36, r * (0.44 - i * 0.05), r * 0.28, i, 0, 6.28, i % 2 ? p[5] : p[4], 1, true);
  }
  c.restore(); c.globalAlpha = 1; shadeSphere(c, r, p[3], 0.82); c.restore();
}

function shadeSphere(c, r, rimCol, rimAlpha) {
  c.fillStyle = rad(c, -r * 0.42, -r * 0.36, r * 0.16, r * 0.24, r * 0.22, r * 1.26, [[0, 'rgba(255,242,212,0.16)'], [0.48, 'rgba(7,20,20,0.06)'], [0.78, 'rgba(7,20,20,0.68)'], [1, 'rgba(4,12,12,0.94)']]);
  c.fillRect(-r, -r, r * 2, r * 2);
  c.globalAlpha = rimAlpha; ring(c, 0, 0, r - 0.9, rimCol, Math.max(1.2, r * 0.085), 2.68, 5.65);
}

function ringHalf(c, r, rx, ry, p, a0, a1, al) {
  c.globalAlpha = al; const k = p.length - 3;
  [[1, 0.14, p[k]], [0.84, 0.11, p[k + 1]], [0.69, 0.13, p[k + 2]]].forEach(([sc, w, col]) => elli(c, 0, 0, rx * sc, ry * sc, 0, a0, a1, col, Math.max(2, r * w)));
}

const g0 = 'rgba(7,20,20,0)';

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
