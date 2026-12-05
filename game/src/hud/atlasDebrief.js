// atlasDebrief.js — Cartographer's Atlas & Expedition Summary Debrief

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { COUNTS_LINE, computeExpeditionRank, decColor, fmtTag } from '../discoveries/findsLog.js';
import { clamp, dot, fitTxt, inBox, rad, ring, rr, seg, txt } from '../render/drawPrimitives.js';

export function renderDebriefAtlas(ctx, state, time = 0) {
  const L = computeDebriefLayout(1024, 640);
  const rank = computeExpeditionRank({ ...state, fuel: state.ship?.fuel || 0 });
  const cov = rank.coverage;

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rad(ctx, 512, 300, 40, 512, 320, 740, [[0, '#0f2725'], [1, '#061111']]);
  ctx.fillRect(0, 0, 1024, 640);
  txt(ctx, 'AMBER REACH · CARTOGRAPHER DEBRIEF & SECTOR ATLAS', 42, 34, '#5eead4', 12);
  rr(ctx, ...L.leftCard, 10, 'rgba(9,25,24,0.94)', '#d8b168', 1.4);
  txt(ctx, rank.tier, 52, 80, '#fbbf24', 13);
  txt(ctx, `${rank.totalScore.toLocaleString()} PTS`, 52, 124, '#f4e4c1', 42);
  txt(ctx, `${rank.returnedHome ? 'RETURNED TO AMBER BEACON' : 'EXPEDITION IN PROGRESS'} · RING ${rank.maxRingReached} · DAY ${Math.round(state.day || 1)}/40`, 52, 160, rank.returnedHome ? '#5eead4' : '#fda4af', 11, 700);

  const dc = state.findsLog?.decisionsCount || {};
  bar(ctx, 52, 190, 396, 'RELAYS ANCHORED', dc.RELAY_SIGNAL || (state.relays || []).length, 12, '#5eead4');
  bar(ctx, 52, 238, 396, 'SPECIMENS HAULED', dc.HAUL_SAMPLE || 0, 12, '#fbbf24');
  bar(ctx, 52, 286, 396, 'WONDERS COMPLETED', cov.wonders.discovered, 12, '#f4de9c');

  txt(ctx, 'EXPEDITION HIGHLIGHTS', 52, 342, '#d8b168', 12);
  pickHighlights(state.findsLog?.entries || []).forEach((e, i) => {
    const ry = 370 + i * 27;
    fitTxt(ctx, `• ${e.siteName}: ${e.archetypeName}`, 52, ry, '#f4e4c1', 11, 700, 'left', 240);
    fitTxt(ctx, fmtTag(e), 450, ry, decColor(e.decision), 11, 800, 'right', 150);
  });

  for (const [bx, label, col] of [[L.restartBtn, '[R] NEW EXPEDITION', '#5eead4'], [L.resumeBtn, '[TAB / ESC] ORBIT', '#fbbf24']]) {
    rr(ctx, ...bx, 10, 'rgba(13,38,36,0.96)', col, 1.8);
    txt(ctx, label, bx[0] + bx[2] * 0.5, bx[1] + 24.5, col, 13, 800, 'center');
  }

  rr(ctx, ...L.rightCard, 10, 'rgba(9,25,24,0.94)', 'rgba(94,234,212,0.55)', 1.4);
  miniAtlas(ctx, state, 740, 206, 134, time);
  drawAtlasLegend(ctx, 740, 368);

  [
    ['144 SITES', `${cov.sites.discovered}/144`, '#f4de9c'], ['96 FINDS', `${cov.archetypes.discovered}/96`, '#5eead4'],
    ['48 SURFACES', `${cov.biomes.discovered}/48`, '#fbbf24'], ['24 MODULES', `${cov.modules.discovered}/24`, '#93c5fd'],
    ['24 HAZARDS', `${cov.hazards.discovered}/24`, '#fda4af'], ['12 WONDERS', `${cov.wonders.discovered}/12`, '#fde68a'],
  ].forEach(([sub, cnt, col], idx) => {
    const tx = 508 + (idx % 3) * 158, ty = 406 + Math.floor(idx / 3) * 84;
    rr(ctx, tx, ty, 148, 72, 10, 'rgba(13,35,34,0.96)', col, 1.5);
    txt(ctx, sub, tx + 12, ty + 20, col, 11.5, 900);
    txt(ctx, cnt, tx + 12, ty + 48, '#fbf2dc', 24, 900);
  });
  txt(ctx, COUNTS_LINE, 512, 612, '#e6c36c', 11, 800, 'center');
  ctx.restore();
}

export function hitTestDebriefAtlas(x, y, w = 1024, h = 640) {
  const L = computeDebriefLayout(w, h);
  if (inBox(x, y, L.restartBtn)) return 'restart';
  if (inBox(x, y, L.resumeBtn)) return 'resume';
  return null;
}

export function computeDebriefLayout(w = 1024, h = 640) {
  const by = h - 122;
  return { leftCard: [32, 54, 438, h - 108], rightCard: [488, 54, w - 520, h - 108], restartBtn: [46, by, 230, 48], resumeBtn: [292, by, 162, 48] };
}

function pickHighlights(entries) {
  const out = [], seen = new Set();
  for (const e of entries) {
    const sum = e ? fmtTag(e) : '';
    if (!sum || sum.includes('+0t FUEL · +0 CR')) continue;
    const k = `${e.siteId || e.siteName}:${e.decision}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(e);
    if (out.length >= 5) break;
  }
  return out;
}

function miniAtlas(ctx, state, cx, cy, maxR, time) {
  const sc = maxR / 1620;
  for (const c of RING_CONFIGS) {
    const r = c.orbitalRadius * sc;
    ring(ctx, cx, cy, r, c.ring <= (state.maxRingReached || 4) ? 'rgba(216,177,104,0.5)' : 'rgba(216,177,104,0.22)', c.ring === 4 || c.ring === 8 ? 1.3 : 1);
    if (c.ring === 1 || c.ring === 4 || c.ring === 8) txt(ctx, `R${c.ring}`, cx + Math.cos(-0.62) * r + 4, cy + Math.sin(-0.62) * r - 4, '#f4de9c', 9, 800);
  }
  for (const [col, lw] of [['rgba(94,234,212,0.24)', 4], ['rgba(94,234,212,0.75)', 1.4]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    for (const r of state.relays || []) seg(ctx, cx, cy, cx + r.x * sc, cy + r.y * sc);
  }
  for (const s of state.sites || []) {
    const sx = cx + s.x * sc, sy = cy + s.y * sc;
    const col = s.relayed ? '#5eead4' : s.hauled ? '#fbbf24' : s.landed ? '#fb923c' : (s.revealed || s.scanned) ? 'rgba(244,228,193,0.72)' : 'rgba(148,163,184,0.28)';
    const radV = s.relayed || s.hauled || s.landed ? 3.2 : (s.revealed || s.scanned) ? 2.0 : 1.5;
    if (s.wonderId != null) ring(ctx, sx, sy, radV + 2.2, 'rgba(165,243,252,0.85)', 1.1);
    dot(ctx, sx, sy, radV, col);
  }
  if (state.ship) ring(ctx, cx + state.ship.x * sc, cy + state.ship.y * sc, 5 + Math.sin(time * 4) * 1.5, '#5eead4', 1.6);
  dot(ctx, cx, cy, 4.2, '#fde68a');
}

function drawAtlasLegend(ctx, cx, y) {
  const items = [['RELAY', '#5eead4', false], ['HAUL', '#fbbf24', false], ['SURFACE', '#fb923c', false], ['WONDER', '#a5f3fc', true], ['CHARTED', 'rgba(244,228,193,0.8)', false]];
  ctx.font = '800 9.5px sans-serif';
  let tot = 0;
  for (const [lbl] of items) tot += 16 + ctx.measureText(lbl).width + 14;
  let x = cx - tot * 0.5 + 8;
  for (const [lbl, col, halo] of items) {
    if (halo) ring(ctx, x, y, 4.5, col, 1.3);
    dot(ctx, x, y, halo ? 2.2 : 3.4, col);
    txt(ctx, lbl, x + 7, y + 0.5, '#e2e8f0', 9.5, 800);
    x += 16 + ctx.measureText(lbl).width + 12;
  }
}

function bar(ctx, x, y, w, label, val, maxVal, col) {
  txt(ctx, label, x, y, '#e2e8f0', 11);
  txt(ctx, String(val), x + w, y, col, 11, 800, 'right');
  rr(ctx, x, y + 12, w, 12, 6, 'rgba(255,255,255,0.08)');
  rr(ctx, x, y + 12, w * clamp(val / Math.max(1, maxVal), 0.06, 1), 12, 6, col);
}
