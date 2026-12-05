/**
 * bridgeHud.js — Diegetic Brushed-Brass Bridge HUD, Surface Telemetry & Hit-Test Dispatch
 * Primary exports at top; card, banner & typography helpers sit below.
 */

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { computeHomeCost, getPendingDecisionPreview } from '../mechanics/relayOrHaul.js';
import { computeRoverReturnCost } from '../expedition/roverExpedition.js';

const OB = [
  ['relay', 14, 552, 204, 50], ['haul', 226, 552, 204, 50], ['scan', 438, 552, 112, 50],
  ['rover', 558, 552, 94, 50], ['slingshot', 660, 552, 144, 50], ['home', 812, 552, 94, 50], ['atlas', 914, 552, 96, 50],
];
const SB = ['return_orbit', 778, 554, 232, 50];

export function renderBridgeHud(ctx, state) {
  const ship = state.ship || { fuel: 0, hull: 100, cargoMass: 0, x: 0, y: 0 };
  const home = computeHomeCost(state);
  const ring = ringOf(ship);
  const cfg = RING_CONFIGS.find((c) => c.ring === ring) || RING_CONFIGS[0];

  ctx.save(); ctx.textBaseline = 'middle';
  box(ctx, 14, 12, 228, 46, 'rgba(7,20,20,0.9)', 'rgba(216,177,104,0.62)');
  txt(ctx, `RV ALIDADE · RING ${ring} (×${cfg.yieldMultiplier.toFixed(1)})`, 24, 27, '#f4de9c', 12);
  txt(ctx, `HULL ${Math.round(ship.hull)}% · CARGO ${Math.round(ship.cargoMass)}t · RELAYS ${(state.relays || []).length}`, 24, 44, '#9fd8cd', 10.5, 700);

  box(ctx, 250, 12, 504, 46, 'rgba(7,20,20,0.94)', home.isShort ? '#C83E3B' : '#1C8C6E', 2);
  const pTag = home.isShort ? `[SHORT ${home.deficit.toFixed(1)}t]` : `[SAFE +${(ship.fuel - home.homeCost).toFixed(1)}t]`;
  banner(ctx, 250, 12, 504, 46, `FUEL ${ship.fuel.toFixed(1)}t · HOME ${home.homeCost.toFixed(1)}t`, pTag, home.isShort ? '#C83E3B' : '#1C8C6E', `DAY ${Math.min(40, Math.round(state.day || 1))}/40`, 17);

  findsPanel(ctx, state);
  if (state.lastDecisionFlash?.timer > 0) {
    box(ctx, 250, 66, 504, 28, 'rgba(12,31,30,0.94)', '#f59e0b', 1.4);
    fitTxt(ctx, `${state.lastDecisionFlash.siteName.toUpperCase()} · ${state.lastDecisionFlash.tag}`, 502, 80.5, '#fde68a', 11, 800, 'center', 484);
  }

  const site = (state.sites || []).find((s) => s.id === (state.pendingDecisionSiteId || state.lockedSiteId || state.selectedSiteId)) || null;
  const prev = site && !site.decision ? getPendingDecisionPreview(state, site) : null;
  const rSub = prev ? `-24% HOME · +${prev.relay.effects[1].replace('REVEALS ', '').replace('OUTER ', '')}` : site ? `${site.name.toUpperCase()} DECIDED` : 'LOCK SITE';
  btn2(ctx, OB[0], '[1] ANCHOR RELAY', rSub, '#5eead4', Boolean(prev));
  btn2(ctx, OB[1], '[2] HAUL INTACT', prev ? `+${prev.haul.scoreGain} CR (×${prev.haul.multiplier.toFixed(1)}) · +${prev.haul.cargoGain}t` : site ? 'SCAN NEW SITE [SPACE]' : 'NO TARGET', '#fbbf24', Boolean(prev));
  btn1(ctx, OB[2], '[SPACE] SCAN', '#5eead4', true);
  btn1(ctx, OB[3], '[L] ROVER', '#f4de9c', Boolean(site));
  btn1(ctx, OB[4], (state.routeKind || 'slingshot') === 'slingshot' ? '[G] SLINGSHOT' : '[G] DIRECT BURN', (state.routeKind || 'slingshot') === 'slingshot' ? '#5eead4' : '#f59e0b', true);
  btn1(ctx, OB[5], '[B] HOME', home.isShort ? '#fb7185' : '#a7f3d0', true);
  btn1(ctx, OB[6], '[TAB] ATLAS', '#d8b168', true);

  box(ctx, 14, 610, 996, 22, 'rgba(6,17,17,0.92)', 'rgba(216,177,104,0.32)', 1);
  txt(ctx, '144 SITES · 96 FINDS · 48 SURFACES · 24 MODULES · 24 HAZARDS · 12 WONDERS', 512, 621.5, '#e6c36c', 11, 800, 'center');
  ctx.restore();
}

export function renderSurfaceHud(ctx, rs) {
  if (!rs?.rover) return;
  const rv = rs.rover;
  const pct = Math.max(0, Math.min(100, Math.round((rv.charge / Math.max(1, rv.maxCharge)) * 100)));
  const ret = computeRoverReturnCost(rs);
  const warn = ret.isShort && !rs.nearLander;
  const pTag = rs.nearLander ? '[CHARGING]' : warn ? '[SHORT]' : `[SAFE +${Math.max(0, pct - Math.round(ret.returnCostPct))}%]`;

  ctx.save(); ctx.textBaseline = 'middle';
  box(ctx, 14, 12, 295, 50, 'rgba(7,20,20,0.92)', 'rgba(216,177,104,0.65)');
  fitTxt(ctx, `${rs.siteName.toUpperCase()} · ${rs.biome?.name.toUpperCase() || 'SURFACE'}`, 24, 28, '#f4de9c', 11, 800, 'left', 275);
  fitTxt(ctx, `HAZARD: ${rs.hazard?.name || 'Clear'} (SEV ${rs.hazard?.severity || 1})`, 24, 46, '#fda4af', 11, 700, 'left', 275);

  box(ctx, 317, 12, 441, 50, 'rgba(7,20,20,0.94)', warn ? '#C83E3B' : '#1C8C6E', 2);
  banner(ctx, 317, 12, 441, 50, `ROVER CHARGE ${pct}% · RETURN TO LANDER ${Math.round(ret.returnCostPct)}%`, pTag, rs.nearLander ? '#0F766E' : warn ? '#C83E3B' : '#1C8C6E', '', 14);

  const col = rs.collected || { fuelTonnes: 0, mineralCount: 0, coreCount: 0, totalScore: 0 };
  box(ctx, 766, 12, 244, 50, 'rgba(7,20,20,0.92)', 'rgba(94,234,212,0.55)');
  fitTxt(ctx, `EXTRACTED +${col.fuelTonnes}t FUEL · +${col.totalScore} CR`, 778, 28, '#5eead4', 11, 800, 'left', 222);
  txt(ctx, `MINERALS ${col.mineralCount} · CORES ${col.coreCount}`, 778, 46, '#f4e4c1', 11, 700);

  box(ctx, 14, 554, 752, 50, 'rgba(7,20,20,0.9)', 'rgba(216,177,104,0.45)');
  txt(ctx, 'A / D DRIVE   ·   W HOP   ·   SPACE THERMAL DRILL   ·   RETURN TO LANDER TO RECHARGE', 390, 579, '#f4e4c1', 12, 800, 'center');
  btn1(ctx, SB, '[L] RETURN TO ORBIT', '#fbbf24', true);
  ctx.restore();
}

export function hitTestBridgeHud(x, y, state) {
  if (state?.mode === 'DISCOVERY_MODAL' || state?.mode === 'DEBRIEF_ATLAS') return null;
  if (state?.mode === 'SURFACE_ROVER') return inBox(x, y, SB) ? SB[0] : null;
  for (const b of OB) if (inBox(x, y, b)) return b[0];
  return null;
}

function banner(ctx, bx, by, bw, bh, leftStr, pillTag, pillCol, rightStr, basePx) {
  let px = basePx;
  while (px > 12) {
    ctx.font = `800 ${px}px sans-serif`;
    const tot = ctx.measureText(leftStr).width + ctx.measureText(pillTag).width + 30 + (rightStr ? ctx.measureText(rightStr).width + 20 : 0);
    if (tot <= bw - 20) break;
    px -= 0.5;
  }
  ctx.font = `800 ${px}px sans-serif`;
  const lw = ctx.measureText(leftStr).width; const pw = ctx.measureText(pillTag).width + 16;
  const rw = rightStr ? ctx.measureText(rightStr).width : 0;
  let cx = bx + (bw - (lw + 10 + pw + (rightStr ? rw + 18 : 0))) * 0.5; const cy = by + bh * 0.5;
  ctx.fillStyle = '#F7EFD8'; ctx.textAlign = 'left'; ctx.fillText(leftStr, cx, cy); cx += lw + 10;
  ctx.fillStyle = pillCol; ctx.beginPath(); ctx.roundRect(cx, cy - 13, pw, 26, 6); ctx.fill();
  ctx.fillStyle = '#F7EFD8'; ctx.textAlign = 'center'; ctx.fillText(pillTag, cx + pw * 0.5, cy + 0.5);
  if (rightStr) { ctx.textAlign = 'left'; ctx.fillText(` · ${rightStr}`, cx + pw + 4, cy); }
}

function findsPanel(ctx, state) {
  box(ctx, 766, 12, 244, 528, 'rgba(7,20,20,0.9)', 'rgba(216,177,104,0.58)', 1.4);
  txt(ctx, 'LOG OF FINDS', 780, 32, '#f4de9c', 13);
  const entries = state.findsLog?.entries || [];
  txt(ctx, `${entries.length} LOGGED`, 996, 32, '#5eead4', 11, 700, 'right');

  entries.slice(0, 4).forEach((e, i) => {
    const cy = 54 + i * 96; const acc = e.decision === 'RELAY_SIGNAL' ? '#5eead4' : e.decision === 'LAND_ROVER' ? '#fb923c' : '#fbbf24';
    box(ctx, 776, cy, 224, 86, 'rgba(12,31,30,0.94)', acc, 1.1);
    fitTxt(ctx, e.archetypeName, 786, cy + 16, '#f4e4c1', 11, 800, 'left', 204);
    fitTxt(ctx, `${e.siteName} · R${e.ring} · DAY ${e.day}`, 786, cy + 33, '#cbd5e1', 10, 700, 'left', 204);
    fitTxt(ctx, String(e.effectSummary || e.nextMoveTag || '').replace('OPENED RING ', '+3 R').replace(' LANE', ' SITES').replace('HOME COST', 'HOME').replace('SURFACE HAUL', '').trim(), 786, cy + 52, acc, 11, 800, 'left', 204);
    txt(ctx, `${e.decision.replace('_', ' ')} · +${e.score} PTS`, 786, cy + 71, '#94a3b8', 10, 700);
  });

  const haz = state.activeHazard;
  box(ctx, 776, 448, 224, 80, 'rgba(15,28,28,0.94)', 'rgba(216,177,104,0.35)', 1);
  fitTxt(ctx, `HAZARD: ${haz ? haz.name : 'Tidal Eddy Current'}`, 786, 466, '#fda4af', 10.5, 800, 'left', 204);
  txt(ctx, `MODULES: ${(state.equippedModuleIds || []).length}/24 EQUIPPED`, 786, 484, '#9fd8cd', 10, 700);
  txt(ctx, `CREDITS: ${Math.round(state.haulCredits || 0)} CR`, 786, 502, '#fde68a', 10, 700);
  txt(ctx, 'CLICK PLANET TO LOCK / BURN', 786, 518, '#cbd5e1', 10, 700);
}

function btn2(ctx, [, x, y, w, h], title, sub, acc, active) {
  box(ctx, x, y, w, h, active ? 'rgba(13,36,35,0.96)' : 'rgba(8,20,20,0.72)', active ? acc : 'rgba(148,163,184,0.35)', active ? 1.8 : 1);
  txt(ctx, title, x + 12, y + 17, active ? acc : '#94a3b8', 12);
  fitTxt(ctx, sub, x + 12, y + 36, active ? '#f4e4c1' : '#64748b', 10.5, 700, 'left', w - 22);
}

function btn1(ctx, [, x, y, w, h], label, acc, on) {
  box(ctx, x, y, w, h, on ? 'rgba(10,28,27,0.94)' : 'rgba(8,20,20,0.65)', acc, 1.3);
  fitTxt(ctx, label, x + w * 0.5, y + h * 0.5 + 0.5, on ? acc : '#64748b', 11, 800, 'center', w - 12);
}

function ringOf(ship) {
  const r = Math.hypot(ship.x || 0, ship.y || 0);
  let best = 1; let minD = Infinity;
  for (const c of RING_CONFIGS) { const d = Math.abs(c.orbitalRadius - r); if (d < minD) { minD = d; best = c.ring; } }
  return best;
}

function box(ctx, x, y, w, h, fill, stroke, lw = 1.2) {
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
}

function txt(ctx, s, x, y, col, sz = 12, w = 800, align = 'left') {
  ctx.font = `${w} ${sz}px sans-serif`; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(s, x, y);
}

function fitTxt(ctx, s, x, y, col, sz, w, align, maxW) {
  let size = sz; const text = String(s || '');
  while (size > 8.5) { ctx.font = `${w} ${size}px sans-serif`; if (ctx.measureText(text).width <= maxW) break; size -= 0.5; }
  ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(text, x, y);
}

function inBox(x, y, [, bx, by, bw, bh]) { return x >= bx && x <= bx + bw && y >= by && y <= by + bh; }
