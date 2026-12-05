// bridgeHud.js — Diegetic Brushed-Brass Bridge HUD, Surface Telemetry & Hit-Test

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { computeHomeCost, getJettisonPreview, getPendingDecisionPreview } from '../mechanics/relayOrHaul.js';
import { computeRoverReturnCost } from '../expedition/roverExpedition.js';
import { COUNTS_LINE, decColor, fmtTag } from '../discoveries/findsLog.js';
import { clamp, fitTxt, inBox, rr, txt } from '../render/drawPrimitives.js';

export function renderBridgeHud(ctx, state) {
  const L = computeBridgeLayout(1024, 640);
  const sh = state.ship || { fuel: 0, hull: 100, cargoMass: 0, x: 0, y: 0 };
  const hm = computeHomeCost(state), ring = ringOf(sh);
  const mult = (RING_CONFIGS[clamp(ring, 1, 8) - 1] || RING_CONFIGS[0]).yieldMultiplier;

  ctx.save(); ctx.textBaseline = 'middle';
  box2(ctx, 14, 10, 226, 56, BR, `RV ALIDADE · RING ${ring} (×${mult.toFixed(1)})`, '#f4de9c', `HULL ${Math.round(sh.hull)}% · CARGO ${Math.round(sh.cargoMass)}t · RELAYS ${(state.relays || []).length}`, '#9fd8cd', 12, 10.5);

  const [bx, by, bw, bh] = L.banner, bCol = hm.isShort ? '#C83E3B' : '#1C8C6E';
  rr(ctx, bx, by, bw, bh, 8, BG, bCol, 2);
  const tag = hm.isShort ? `[SHORT ${hm.deficit.toFixed(1)}t]` : `[SAFE +${(sh.fuel - hm.homeCost).toFixed(1)}t]`;
  banner(ctx, bx, by + 3, bw, 30, `FUEL ${sh.fuel.toFixed(1)}t · HOME ${hm.homeCost.toFixed(1)}t`, tag, bCol, `DAY ${Math.min(40, Math.round(state.day || 1))}/40`, 17);
  fitTxt(ctx, 'ANCHOR CUTS HOME COST · HAUL ADDS BURN MASS · [X] JETTISON TO LIGHTEN', bx + bw * 0.5, by + 43, '#f4de9c', 10, 800, 'center', bw - 20);

  findsPanel(ctx, state, L);
  if (state.activeHail) hailPanel(ctx, state.activeHail, L);
  if (state.lastDecisionFlash?.timer > 0) {
    rr(ctx, bx, 72, bw, 26, 8, CARD, '#f59e0b', 1.4);
    fitTxt(ctx, `${state.lastDecisionFlash.siteName.toUpperCase()} · ${state.lastDecisionFlash.tag}`, bx + bw * 0.5, 85.5, '#fde68a', 11, 800, 'center', bw - 20);
  }

  const site = (state.sites || []).find((s) => s.id === (state.pendingDecisionSiteId || state.lockedSiteId || state.selectedSiteId)) || null;
  const pv = site && !site.decision ? getPendingDecisionPreview(state, site) : null;
  const jp = getJettisonPreview(state), bar = L.bottomBar, sl = (state.routeKind || 'slingshot') === 'slingshot';

  for (const [b, t, s, col, on] of [
    [bar[0], '[1] ANCHOR RELAY', pv ? `-24% HOME · +${pv.relay.reveals} SITES` : site ? `${site.name.toUpperCase()} DECIDED` : 'LOCK SITE', '#5eead4', Boolean(pv)],
    [bar[1], '[2] HAUL INTACT', pv ? `+${pv.haul.scoreGain} CR (×${pv.haul.multiplier.toFixed(1)}) · +${pv.haul.cargoGain}t` : site ? 'SCAN [SPACE]' : 'NO TARGET', '#fbbf24', Boolean(pv)],
    [bar[2], '[X] JETTISON', jp ? `-${jp.massDrop}t · -${jp.homeCostCut.toFixed(1)}t` : 'NO CARGO', '#fb923c', Boolean(jp)],
  ]) {
    rr(ctx, b[1], b[2], b[3], b[4], 8, on ? CARD : BG, on ? col : 'rgba(148,163,184,0.35)', on ? 1.8 : 1);
    fitTxt(ctx, t, b[1] + 10, b[2] + 17, on ? col : '#94a3b8', 11.5, 800, 'left', b[3] - 18);
    fitTxt(ctx, s, b[1] + 10, b[2] + 36, on ? '#f4e4c1' : '#64748b', 10, 700, 'left', b[3] - 18);
  }

  for (const [b, lbl, col, on] of [
    [bar[3], '[SPACE] SCAN', '#5eead4', true], [bar[4], '[L] ROVER', '#f4de9c', Boolean(site)],
    [bar[5], sl ? '[G] SLINGSHOT' : '[G] DIRECT', sl ? '#5eead4' : '#f59e0b', true],
    [bar[6], '[B] HOME', hm.isShort ? '#fb7185' : '#a7f3d0', true], [bar[7], '[TAB] ATLAS', '#d8b168', true],
  ]) btn1(ctx, b, lbl, col, on);

  rr(ctx, ...L.footer, 8, BG, 'rgba(216,177,104,0.32)', 1);
  txt(ctx, COUNTS_LINE, 512, L.footer[1] + 11.5, '#e6c36c', 11, 800, 'center');
  ctx.restore();
}

export function renderSurfaceHud(ctx, rs) {
  if (!rs?.rover) return;
  const L = computeBridgeLayout(1024, 640), rv = rs.rover;
  const pct = clamp(Math.round((rv.charge / Math.max(1, rv.maxCharge)) * 100), 0, 100);
  const ret = computeRoverReturnCost(rs), warn = ret.isShort && !rs.nearLander;
  const pTag = rs.nearLander ? '[CHARGING]' : warn ? '[SHORT]' : `[SAFE +${Math.max(0, pct - Math.round(ret.returnCostPct))}%]`;
  const col = rs.collected || { fuelTonnes: 0, mineralCount: 0, coreCount: 0, totalScore: 0 };

  ctx.save(); ctx.textBaseline = 'middle';
  box2(ctx, 14, 12, 295, 50, BR, `${rs.siteName.toUpperCase()} · ${rs.biome?.name.toUpperCase() || 'SURFACE'}`, '#f4de9c', `HAZARD: ${rs.hazard?.name || 'Clear'} (SEV ${rs.hazard?.severity || 1})`, '#fda4af', 11, 11);

  rr(ctx, 317, 12, 441, 50, 8, BG, warn ? '#C83E3B' : '#1C8C6E', 2);
  banner(ctx, 317, 12, 441, 50, `ROVER CHARGE ${pct}% · RETURN TO LANDER ${Math.round(ret.returnCostPct)}%`, pTag, rs.nearLander ? '#0F766E' : warn ? '#C83E3B' : '#1C8C6E', '', 14);

  box2(ctx, 766, 12, 244, 50, 'rgba(94,234,212,0.55)', `EXTRACTED +${col.fuelTonnes}t FUEL · +${col.totalScore} CR`, '#5eead4', `MINERALS ${col.mineralCount} · CORES ${col.coreCount}`, '#f4e4c1', 11, 11);

  rr(ctx, 14, 554, 752, 50, 8, BG, BR);
  txt(ctx, 'A / D DRIVE   ·   W HOP   ·   SPACE THERMAL DRILL   ·   RETURN TO LANDER TO RECHARGE', 390, 579, '#f4e4c1', 12, 800, 'center');
  btn1(ctx, L.surfaceReturnBtn, '[L] RETURN TO ORBIT', '#fbbf24', true);
  ctx.restore();
}

export function hitTestBridgeHud(x, y, state, w = 1024, h = 640) {
  if (state?.mode === 'DISCOVERY_MODAL' || state?.mode === 'DEBRIEF_ATLAS') return null;
  const L = computeBridgeLayout(w, h);
  if (state?.mode === 'SURFACE_ROVER') return inBox(x, y, L.surfaceReturnBtn.slice(1)) ? 'return_orbit' : null;
  if (state?.activeHail) {
    if (inBox(x, y, L.hailTradeRow)) return 'hail_trade';
    if (inBox(x, y, L.hailRefuseRow)) return 'hail_refuse';
  }
  for (const b of L.bottomBar) if (inBox(x, y, b.slice(1))) return b[0];
  return null;
}

export function computeBridgeLayout(w = 1024, h = 640) {
  const by = h - 88;
  return {
    banner: [248, 10, w - 516, 56], rightPanel: [w - 258, 10, 244, h - 110],
    hailCard: [14, 432, 306, 108], hailTradeRow: [22, 461, 290, 32], hailRefuseRow: [22, 499, 290, 32],
    bottomBar: [
      ['relay', 14, by, 170, 50], ['haul', 190, by, 170, 50], ['jettison', 366, by, 146, 50], ['scan', 518, by, 104, 50],
      ['rover', 628, by, 88, 50], ['slingshot', 722, by, 118, 50], ['home', 846, by, 78, 50], ['atlas', 930, by, 80, 50],
    ],
    surfaceReturnBtn: ['return_orbit', w - 246, h - 86, 232, 50], footer: [14, h - 30, w - 28, 22],
  };
}

const BG = 'rgba(7,20,20,0.92)';
const BR = 'rgba(216,177,104,0.6)';
const CARD = 'rgba(12,31,30,0.94)';

function banner(ctx, bx, by, bw, bh, leftStr, pillTag, pillCol, rightStr, basePx) {
  let px = basePx;
  const mw = (s) => ctx.measureText(s).width;
  while (px > 12) {
    ctx.font = `800 ${px}px sans-serif`;
    if (mw(leftStr) + mw(pillTag) + 30 + (rightStr ? mw(rightStr) + 24 : 0) <= bw - 20) break;
    px -= 0.5;
  }
  ctx.font = `800 ${px}px sans-serif`;
  const lw = mw(leftStr), pw = mw(pillTag) + 14, rw = rightStr ? mw(` · ${rightStr}`) : 0;
  let cx = bx + (bw - (lw + 8 + pw + rw)) * 0.5;
  const cy = by + bh * 0.5;
  txt(ctx, leftStr, cx, cy, '#F7EFD8', px, 800); cx += lw + 8;
  rr(ctx, cx, cy - 11, pw, 22, 5, pillCol);
  txt(ctx, pillTag, cx + pw * 0.5, cy + 0.5, '#F7EFD8', px, 800, 'center');
  if (rightStr) txt(ctx, ` · ${rightStr}`, cx + pw + 2, cy, '#F7EFD8', px, 800);
}

function findsPanel(ctx, state, L) {
  const [rx, ry, rw, rh] = L.rightPanel, entries = state.findsLog?.entries || [];
  rr(ctx, rx, ry, rw, rh, 8, BG, BR, 1.4);
  txt(ctx, 'LOG OF FINDS', rx + 14, 28, '#f4de9c', 13);
  txt(ctx, `${entries.length} LOGGED`, rx + rw - 14, 28, '#5eead4', 11, 700, 'right');

  entries.slice(0, 5).forEach((e, i) => {
    const cy = 48 + i * 76, acc = decColor(e.decision);
    rr(ctx, rx + 10, cy, 224, 74, 8, CARD, acc, 1.1);
    fitTxt(ctx, e.archetypeName, rx + 19, cy + 15, '#f4e4c1', 11, 800, 'left', 206);
    fitTxt(ctx, `${e.siteName} · R${e.ring} · DAY ${e.day}`, rx + 19, cy + 34, '#cbd5e1', 10, 700, 'left', 206);
    fitTxt(ctx, fmtTag(e), rx + 19, cy + 56, acc, 10.5, 800, 'left', 142);
    txt(ctx, `+${e.score} PTS`, rx + 224, cy + 56, '#94a3b8', 9.5, 700, 'right');
  });

  rr(ctx, rx + 10, 434, 224, 96, 8, CARD, 'rgba(216,177,104,0.35)', 1);
  [
    [`HAZARD: ${state.activeHazard?.name || 'Tidal Eddy Current'}`, '#fda4af', 10.5, 800],
    [`MODULES: ${(state.equippedModuleIds || []).length}/24 EQUIPPED`, '#9fd8cd', 10, 700],
    [`CREDITS: ${Math.round(state.haulCredits || 0)} CR`, '#fde68a', 10, 700],
    ['CLICK PLANET TO LOCK / BURN', '#cbd5e1', 10, 700],
  ].forEach(([s, c, sz, w], i) => fitTxt(ctx, s, rx + 19, 454 + i * 20, c, sz, w, 'left', 206));
}

function hailPanel(ctx, hail, L) {
  const [hx, hy, hw, hh] = L.hailCard;
  rr(ctx, hx, hy, hw, hh, 8, BG, '#fbbf24', 1.6);
  fitTxt(ctx, `RADIO HAIL · ${hail.vesselName.toUpperCase()}`, hx + 12, hy + 16, '#fde68a', 11, 800, 'left', hw - 24);
  for (const [r, bg, br, fg, label] of [
    [L.hailTradeRow, CARD, '#5eead4', '#a7f3d0', `[T] TRADE SPECIMEN → +${hail.fuelOffer}t FUEL · -${hail.cargoCost}t CARGO`],
    [L.hailRefuseRow, 'rgba(34,16,20,0.95)', '#fb7185', '#fecdd3', `[F] REFUSE → RIVAL CLAIMS ${hail.rivalTargetName.toUpperCase()}`],
  ]) {
    rr(ctx, ...r, 6, bg, br, 1.2);
    fitTxt(ctx, label, r[0] + 10, r[1] + 16, fg, 10, 800, 'left', r[2] - 20);
  }
}

function box2(ctx, x, y, w, h, br, t1, c1, t2, c2, s1, s2) {
  rr(ctx, x, y, w, h, 8, BG, br);
  fitTxt(ctx, t1, x + 10, y + h * 0.34, c1, s1, 800, 'left', w - 20);
  fitTxt(ctx, t2, x + 10, y + h * 0.7, c2, s2, 700, 'left', w - 20);
}

function btn1(ctx, [, x, y, w, h], label, acc, on) {
  rr(ctx, x, y, w, h, 8, on ? CARD : BG, acc, 1.3);
  fitTxt(ctx, label, x + w * 0.5, y + h * 0.5 + 0.5, on ? acc : '#64748b', 11, 800, 'center', w - 10);
}

function ringOf(ship) {
  const r = Math.hypot(ship.x || 0, ship.y || 0);
  return RING_CONFIGS.reduce((a, b) => (Math.abs(b.orbitalRadius - r) < Math.abs(a.orbitalRadius - r) ? b : a)).ring;
}
