// atlasDebrief.js — Illuminated Cartographer's Parchment Atlas & 12-Wonder Gallery

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { WONDERS_CATALOG } from '../discoveries/discoveryCatalog.js';
import { COUNTS_LINE, computeExpeditionRank, fmtTag } from '../discoveries/findsLog.js';
import { dot, elli, fitTxt, inBox, poly, rad, ring, rr, seg, txt } from '../render/drawPrimitives.js';

export function renderDebriefAtlas(c, st, time = 0) {
  const L = computeDebriefLayout(1024, 640), rank = computeExpeditionRank({ ...st, fuel: st.ship?.fuel || 0 }), cov = rank.coverage;
  const seal = rank.totalScore >= 7000 || cov.wonders.discovered >= 4 ? 'S' : rank.totalScore >= 4500 ? 'A' : rank.totalScore >= 2500 ? 'B' : 'C';
  const INK = '#142322', BR = '#9a7230', TEAL = '#0f766e', OCH = '#b45309';

  c.save(); c.textBaseline = 'middle';
  c.fillStyle = rad(c, 512, 300, 60, 512, 320, 760, [[0, '#f3ead8'], [1, '#e4d7bc']]); c.fillRect(0, 0, 1024, 640);
  rr(c, 14, 12, 996, 616, 8, null, BR, 2); rr(c, 20, 18, 984, 604, 5, null, brA(0.45), 1);

  for (const [s, x, y, col, sz, al] of [
    ['THE AMBER ATLAS', 36, 40, INK, 26, 'left'],
    [`${rank.returnedHome ? 'RETURNED TO AMBER BEACON' : 'EXPEDITION IN PROGRESS'} · RING ${rank.maxRingReached} · DAY ${Math.round(st.day || 1)}/40`, 36, 65, rank.returnedHome ? TEAL : '#b91c1c', 11, 'left'],
    [`${rank.totalScore.toLocaleString()} PTS [${seal}]`, 988, 39, INK, 28, 'right'], [rank.tier, 988, 65, OCH, 11.5, 'right'],
  ]) txt(c, s, x, y, col, sz, 900, al);

  seg(c, 36, 79, 988, 79, brA(0.55), 1); txt(c, COUNTS_LINE, 512, 91, INK, 11, 800, 'center'); seg(c, 36, 103, 988, 103, brA(0.55), 1);
  dot(c, 236, 238, 114, '#0a2220'); ring(c, 236, 238, 114, BR, 2.4); ring(c, 236, 238, 118, brA(0.4), 1);
  miniAtlas(c, st, 236, 238, 106, time); drawAtlasLegend(c, 236, 368);

  seg(c, 36, 384, 438, 384, brA(0.45), 1); txt(c, 'EXPEDITION HIGHLIGHTS', 36, 400, OCH, 11.5, 900);
  pickHighlights(st.findsLog?.entries || []).forEach((e, i) => {
    const ry = 422 + i * 24;
    fitTxt(c, `• ${e.siteName}: ${e.archetypeName}`, 36, ry, INK, 10.5, 700, 'left', 252);
    fitTxt(c, fmtTag(e), 438, ry, e.decision === 'RELAY_SIGNAL' || e.decision === 'RADIO_TRADE' ? TEAL : OCH, 10.5, 800, 'right', 146);
  });

  for (const [bx, label, bg, fg] of [[L.restartBtn, '[R] NEW EXPEDITION', INK, '#f3ead8'], [L.resumeBtn, '[TAB / ESC] ORBIT', '#e8dcc2', INK]]) {
    rr(c, ...bx, 6, bg, BR, 1.6); txt(c, label, bx[0] + bx[2] * 0.5, bx[1] + 21.5, fg, 11.5, 800, 'center');
  }

  seg(c, 448, 112, 448, 608, brA(0.45), 1);
  txt(c, `12-WONDER ILLUSTRATED GALLERY (${cov.wonders.discovered}/12 OPENED)`, 462, 120, INK, 11.5, 900);
  WONDERS_CATALOG.slice(0, 12).forEach((w, idx) => {
    const tx = 462 + (idx % 4) * 133, ty = 136 + Math.floor(idx / 4) * 98;
    const stages = (st.wonderStages?.[String(w.id)] || st.findsLog?.wonderProgress?.[String(w.id)] || []).length;
    const open = (st.completedWonderIds || []).includes(w.id) || stages >= 3;
    rr(c, tx, ty, 126, 90, 6, open ? '#0e2927' : brA(0.09), open ? '#d8b168' : 'rgba(120,99,70,0.55)', open ? 1.6 : 1);
    drawWonderIcon(c, w.id, tx + 63, ty + 34, 22, open, stages > 0);
    fitTxt(c, w.name.replace(/^The\s+/i, '').toUpperCase(), tx + 63, ty + 67, open ? '#f4e4c1' : INK, 9.5, 800, 'center', 116, 7.5);
    fitTxt(c, open ? 'OPENED · +BONUS' : `STAGE ${stages}/3 · R${w.ringTier}`, tx + 63, ty + 80, open ? '#5eead4' : '#786346', 8.5, 800, 'center', 116, 7.5);
  });

  [['144 SITES', `${cov.sites.discovered}/144`, TEAL], ['96 FINDS', `${cov.archetypes.discovered}/96`, OCH], ['48 SURFACES', `${cov.biomes.discovered}/48`, TEAL],
   ['24 MODULES', `${cov.modules.discovered}/24`, '#1d4ed8'], ['24 HAZARDS', `${cov.hazards.discovered}/24`, '#be123c'], ['12 WONDERS', `${cov.wonders.discovered}/12`, OCH]]
    .forEach(([sub, cnt, col], idx) => {
      const tx = 462 + (idx % 3) * 177, ty = 446 + Math.floor(idx / 3) * 80;
      rr(c, tx, ty, 170, 72, 6, 'rgba(255,252,244,0.65)', brA(0.55), 1.2);
      c.fillStyle = col; c.fillRect(tx, ty, 4, 72); txt(c, sub, tx + 14, ty + 20, col, 11, 900); txt(c, cnt, tx + 14, ty + 48, INK, 22, 900);
    });
  c.restore();
}

export function hitTestDebriefAtlas(x, y, w = 1024, h = 640) {
  const L = computeDebriefLayout(w, h);
  return inBox(x, y, L.restartBtn) ? 'restart' : inBox(x, y, L.resumeBtn) ? 'resume' : null;
}

export function computeDebriefLayout(w = 1024, h = 640) {
  return { restartBtn: [36, h - 82, 220, 42], resumeBtn: [268, h - 82, 170, 42] };
}

const brA = (a) => `rgba(154,114,48,${a})`;

function drawWonderIcon(c, id, cx, cy, r, open, partial) {
  const p = open ? '#fbbf24' : partial ? '#0f766e' : '#786346', s = open ? '#5eead4' : '#786346', k = id % 6;
  c.save(); c.translate(cx, cy);
  if (open) dot(c, 0, 0, r * 0.95, rad(c, 0, 0, 2, 0, 0, r * 0.95, [[0, 'rgba(94,234,212,0.28)'], [1, 'rgba(14,41,39,0)']]));
  if (k < 2) { ring(c, 0, 0, r * 0.78, p, 1.5); elli(c, 0, 0, r * 0.78, r * (k ? 0.48 : 0.3), k ? -0.3 : 0.4, 0, 6.28, s, 1.2); dot(c, 0, 0, 3.5, p); }
  else if (k < 4) { seg(c, 0, -r * 0.85, 0, r * 0.65, p, 1.5); c.fillStyle = s; poly(c, [[0, k === 2 ? -r * 0.3 : r * 0.25], [r * 0.36, r * 0.58], [0, r * 0.86], [-r * 0.36, r * 0.58]], true); }
  else { ring(c, 0, 3, r * 0.72, p, 1.6, Math.PI, 6.28); seg(c, -r * 0.7, 3, -r * 0.7, r * 0.72, s, 1.5); seg(c, r * 0.7, 3, r * 0.7, r * 0.72, s, 1.5); }
  c.restore();
}

function pickHighlights(entries) {
  const out = [], seen = new Set();
  for (const e of entries) {
    const sum = e ? fmtTag(e) : '', k = `${e.siteId || e.siteName}:${e.decision}`;
    if (!sum || sum.includes('+0t FUEL · +0 CR') || seen.has(k)) continue;
    seen.add(k); out.push(e); if (out.length >= 5) break;
  }
  return out;
}

function miniAtlas(c, st, cx, cy, maxR, time) {
  const sc = maxR / 1620;
  for (const cfg of RING_CONFIGS) {
    const r = cfg.orbitalRadius * sc;
    ring(c, cx, cy, r, `rgba(216,177,104,${cfg.ring <= (st.maxRingReached || 4) ? 0.55 : 0.24})`, cfg.ring === 4 || cfg.ring === 8 ? 1.2 : 0.9);
    if (cfg.ring === 1 || cfg.ring === 4 || cfg.ring === 8) txt(c, `R${cfg.ring}`, cx + Math.cos(-0.62) * r + 4, cy + Math.sin(-0.62) * r - 4, '#f4de9c', 8.5, 800);
  }
  for (const r of st.relays || []) {
    seg(c, cx, cy, cx + r.x * sc, cy + r.y * sc, 'rgba(94,234,212,0.24)', 3.6);
    seg(c, cx, cy, cx + r.x * sc, cy + r.y * sc, 'rgba(94,234,212,0.78)', 1.3);
  }
  for (const s of st.sites || []) {
    const sx = cx + s.x * sc, sy = cy + s.y * sc, rv = s.relayed || s.hauled || s.landed ? 3 : (s.revealed || s.scanned) ? 1.8 : 1.3;
    if (s.wonderId != null) ring(c, sx, sy, rv + 2, 'rgba(165,243,252,0.85)', 1);
    dot(c, sx, sy, rv, s.relayed ? '#5eead4' : s.hauled ? '#fbbf24' : s.landed ? '#fb923c' : (s.revealed || s.scanned) ? 'rgba(244,228,193,0.75)' : 'rgba(148,163,184,0.28)');
  }
  if (st.ship) ring(c, cx + st.ship.x * sc, cy + st.ship.y * sc, 4.5 + Math.sin(time * 4) * 1.2, '#5eead4', 1.5);
  dot(c, cx, cy, 3.8, '#fde68a');
}

function drawAtlasLegend(c, cx, y) {
  const items = [['RELAY', '#0f766e', 0], ['HAUL', '#b45309', 0], ['SURFACE', '#c2410c', 0], ['WONDER', '#0369a1', 1]];
  c.font = '800 9px sans-serif';
  let tot = 0; for (const [lbl] of items) tot += 14 + c.measureText(lbl).width + 12;
  let x = cx - tot * 0.5 + 6;
  for (const [lbl, col, halo] of items) {
    if (halo) ring(c, x, y, 4.2, col, 1.3);
    dot(c, x, y, halo ? 2 : 3.2, col); txt(c, lbl, x + 7, y + 0.5, '#142322', 9, 800);
    x += 14 + c.measureText(lbl).width + 10;
  }
}
