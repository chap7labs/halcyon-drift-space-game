/**
 * atlasDebrief.js — Cartographer's Atlas & Expedition Summary Debrief
 * Primary exports at top; miniature 8-ring & card helpers sit below.
 */

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { computeExpeditionRank } from '../discoveries/findsLog.js';

const RESTART = [46, 518, 230, 48];
const RESUME = [292, 518, 162, 48];

export function renderDebriefAtlas(ctx, state, time = 0) {
  const rank = computeExpeditionRank({ ...state, fuel: state.ship?.fuel || 0 });
  const cov = rank.coverage;

  ctx.save(); ctx.textBaseline = 'middle';
  const bg = ctx.createRadialGradient(512, 300, 40, 512, 320, 740);
  bg.addColorStop(0, '#0f2725'); bg.addColorStop(1, '#061111');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1024, 640);

  txt(ctx, 'AMBER REACH · CARTOGRAPHER DEBRIEF & SECTOR ATLAS', 42, 34, '#5eead4', 12);
  card(ctx, 32, 54, 438, 532, 'rgba(9,25,24,0.94)', '#d8b168');
  txt(ctx, rank.tier, 52, 82, '#fbbf24', 13);
  txt(ctx, `${rank.totalScore.toLocaleString()} PTS`, 52, 130, '#f4e4c1', 42);
  txt(ctx, `${rank.returnedHome ? 'RETURNED TO AMBER BEACON' : 'EXPEDITION IN PROGRESS'} · RING ${rank.maxRingReached} · DAY ${Math.round(state.day || 1)}/40`, 52, 166, rank.returnedHome ? '#5eead4' : '#fda4af', 11, 700);

  const relays = state.findsLog?.decisionsCount?.RELAY_SIGNAL || (state.relays || []).length;
  const hauls = state.findsLog?.decisionsCount?.HAUL_SAMPLE || 0;
  bar(ctx, 52, 198, 396, 'RELAYS ANCHORED', relays, 12, '#5eead4');
  bar(ctx, 52, 248, 396, 'SPECIMENS HAULED', hauls, 12, '#fbbf24');
  bar(ctx, 52, 298, 396, 'WONDERS COMPLETED', cov.wonders.discovered, 12, '#f4de9c');

  txt(ctx, 'EXPEDITION HIGHLIGHTS', 52, 354, '#d8b168', 12);
  (state.findsLog?.entries || []).slice(0, 4).forEach((e, i) => {
    const ry = 382 + i * 30;
    const out = String(e.effectSummary || e.nextMoveTag || '').replace('OPENED RING ', '+3 R').replace(' LANE', ' SITES').replace('HOME COST', 'HOME').replace('SURFACE HAUL', '').trim();
    fitTxt(ctx, `• ${e.siteName}: ${e.archetypeName}`, 52, ry, '#f4e4c1', 11, 700, 'left', 238);
    fitTxt(ctx, out, 450, ry, e.decision === 'RELAY_SIGNAL' ? '#5eead4' : e.decision === 'LAND_ROVER' ? '#fb923c' : '#fbbf24', 11, 800, 'right', 150);
  });

  card(ctx, ...RESTART, 'rgba(13,38,36,0.96)', '#5eead4', 1.8);
  txt(ctx, '[R] NEW EXPEDITION', RESTART[0] + 115, RESTART[1] + 24.5, '#5eead4', 13, 800, 'center');
  card(ctx, ...RESUME, 'rgba(13,38,36,0.96)', '#fbbf24', 1.8);
  txt(ctx, '[TAB / ESC] ORBIT', RESUME[0] + 81, RESUME[1] + 24.5, '#fbbf24', 13, 800, 'center');

  card(ctx, 488, 54, 504, 532, 'rgba(9,25,24,0.94)', 'rgba(94,234,212,0.55)');
  miniAtlas(ctx, state, 740, 224, 146, time);

  [
    ['144 SITES', `${cov.sites.discovered}/144`, '#f4de9c'], ['96 FINDS', `${cov.archetypes.discovered}/96`, '#5eead4'],
    ['48 SURFACES', `${cov.biomes.discovered}/48`, '#fbbf24'], ['24 MODULES', `${cov.modules.discovered}/24`, '#93c5fd'],
    ['24 HAZARDS', `${cov.hazards.discovered}/24`, '#fda4af'], ['12 WONDERS', `${cov.wonders.discovered}/12`, '#fde68a'],
  ].forEach(([sub, cnt, col], idx) => {
    const tx = 508 + (idx % 3) * 158; const ty = 406 + Math.floor(idx / 3) * 84;
    card(ctx, tx, ty, 148, 72, 'rgba(13,35,34,0.96)', col, 1.5);
    txt(ctx, sub, tx + 12, ty + 20, col, 11.5, 900);
    txt(ctx, cnt, tx + 12, ty + 48, '#fbf2dc', 24, 900);
  });

  txt(ctx, '144 SITES · 96 FINDS · 48 SURFACES · 24 MODULES · 24 HAZARDS · 12 WONDERS', 512, 612, '#e6c36c', 11, 800, 'center');
  ctx.restore();
}

export function hitTestDebriefAtlas(x, y) {
  if (x >= RESTART[0] && x <= RESTART[0] + RESTART[2] && y >= RESTART[1] && y <= RESTART[1] + RESTART[3]) return 'restart';
  if (x >= RESUME[0] && x <= RESUME[0] + RESUME[2] && y >= RESUME[1] && y <= RESUME[1] + RESUME[3]) return 'resume';
  return null;
}

function miniAtlas(ctx, state, cx, cy, maxR, time) {
  const sc = maxR / 1620;
  for (const c of RING_CONFIGS) {
    ctx.strokeStyle = c.ring <= (state.maxRingReached || 4) ? 'rgba(216,177,104,0.45)' : 'rgba(216,177,104,0.18)';
    ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, c.orbitalRadius * sc, 0, Math.PI * 2); ctx.stroke();
  }
  for (const s of state.sites || []) {
    ctx.fillStyle = s.relayed ? '#5eead4' : s.hauled ? '#fbbf24' : s.revealed ? 'rgba(244,228,193,0.48)' : 'rgba(148,163,184,0.18)';
    ctx.beginPath(); ctx.arc(cx + s.x * sc, cy + s.y * sc, s.relayed || s.hauled ? 3.2 : 1.7, 0, Math.PI * 2); ctx.fill();
  }
  if (state.ship) {
    ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx + state.ship.x * sc, cy + state.ship.y * sc, 5 + Math.sin(time * 4) * 1.5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
}

function bar(ctx, x, y, w, label, val, maxVal, col) {
  txt(ctx, label, x, y, '#e2e8f0', 11); txt(ctx, String(val), x + w, y, col, 11, 800, 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.roundRect(x, y + 12, w, 12, 6); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y + 12, w * Math.max(0.06, Math.min(1, val / Math.max(1, maxVal))), 12, 6); ctx.fill();
}

function card(ctx, x, y, w, h, fill, stroke, lw = 1.4) {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}

function txt(ctx, str, x, y, col, sz, w = 800, align = 'left') {
  ctx.font = `${w} ${sz}px sans-serif`; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(str, x, y);
}

function fitTxt(ctx, str, x, y, col, sz, w, align, maxW) {
  let s = sz; const text = String(str || '');
  while (s > 8.5) { ctx.font = `${w} ${s}px sans-serif`; if (ctx.measureText(text).width <= maxW) break; s -= 0.5; }
  ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(text, x, y);
}
