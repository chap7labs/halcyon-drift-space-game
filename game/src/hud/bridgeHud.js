// bridgeHud.js — Top Telemetry Strip, Radio Hail & 4-Column Command Dock

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { getWonderById } from '../discoveries/discoveryCatalog.js';
import { computeHomeCost, getJettisonPreview, getPendingDecisionPreview } from '../mechanics/relayOrHaul.js';
import { computeRoverReturnCost } from '../expedition/roverExpedition.js';
import { decColor, fmtTag } from '../discoveries/findsLog.js';
import { clamp, fitTxt, inBox, rr, seg, txt } from '../render/drawPrimitives.js';

export function renderBridgeHud(c, st) {
  const L = computeBridgeLayout(), sh = st.ship || { fuel: 0, hull: 100, cargoMass: 0, x: 0, y: 0 };
  const hm = computeHomeCost(st), ring = ringOf(sh), mult = (RING_CONFIGS[clamp(ring, 1, 8) - 1] || RING_CONFIGS[0]).yieldMultiplier;
  const site = (st.sites || []).find((s) => s.id === (st.pendingDecisionSiteId || st.lockedSiteId || st.selectedSiteId)) || null;
  const sl = (st.routeKind || 'slingshot') === 'slingshot', fl = st.lastDecisionFlash;

  c.save(); c.textBaseline = 'middle';
  strip(c, 0, 52, 52);
  fit(c, `RV ALIDADE · RING ${ring} (×${fx(mult)})`, 16, 17, G, 12, 228);
  fit(c, `HULL ${round(sh.hull)}% · CARGO ${round(sh.cargoMass)}t · RELAYS ${(st.relays || []).length}`, 16, 37, '#9fd8cd', 10, 228);
  banner(c, 250, 4, 444, 24, `FUEL ${fx(sh.fuel)}t · HOME ${fx(hm.homeCost)}t`, hm.isShort ? `[SHORT ${fx(hm.deficit)}t]` : `[SAFE +${fx(sh.fuel - hm.homeCost)}t]`, hm.isShort ? '#c83e3b' : '#1c8c6e', `DAY ${min(40, round(st.day || 1))}/40`);
  fit(c, 'ANCHOR CUTS HOME COST · HAUL ADDS BURN MASS · [X] JETTISON TO LIGHTEN', 472, 38, '#e6c36c', 9.5, 440, 'center');

  const top = { scan: ['[SPACE] SCAN', T, 1], rover: ['[L] ROVER', G, site], slingshot: [sl ? '[G] SLING' : '[G] DIRECT', sl ? T : '#f59e0b', 1], home: ['[B] HOME', hm.isShort ? '#fb7185' : '#34d399', 1], atlas: ['[TAB] ATLAS', B, 1] };
  for (const [id, x, y, w, h] of L.topActions) {
    const [lbl, col, on] = top[id];
    rr(c, x, y, w, h, 4, DK, on ? col : GR, 1);
    fit(c, lbl, x + w * 0.5, y + h * 0.5 + 0.5, on ? col : '#64748b', 9.5, w - 6, 'center');
  }

  if (st.activeHail) hailPanel(c, st.activeHail, L);
  if (fl?.timer > 0) { barBox(c, 262, 58, 500, 24, 'rgba(9,24,23,0.9)', '#f59e0b', 3); fit(c, `${up(fl.siteName)} · ${fl.tag}`, 512, 70, '#fde68a', 11, 480, 'center'); }

  strip(c, 510, 130, 510);
  for (const vx of [252, 504, 762]) seg(c, vx, 518, vx, 630, gd(0.32), 1);
  drawDockCols(c, st, sh, site, sl, L);
  c.restore();
}

export function renderSurfaceHud(c, rs) {
  if (!rs?.rover) return;
  const L = computeBridgeLayout(), rv = rs.rover, pct = clamp(round((rv.charge / max(1, rv.maxCharge)) * 100), 0, 100);
  const ret = computeRoverReturnCost(rs), warn = ret.isShort && !rs.nearLander, col = rs.collected || { fuelTonnes: 0, mineralCount: 0, coreCount: 0, totalScore: 0 };
  c.save(); c.textBaseline = 'middle';
  strip(c, 0, 56, 56);
  fit(c, `${up(rs.siteName)} · ${up(rs.biome?.name || 'SURFACE')}`, 16, 18, G, 11.5, 280);
  fit(c, `HAZARD: ${rs.hazard?.name || 'Clear'} (SEV ${rs.hazard?.severity || 1})`, 16, 38, '#fda4af', 10.5, 280);
  fit(c, `EXTRACTED +${col.fuelTonnes}t FUEL · +${col.totalScore} CR`, 1008, 18, T, 11.5, 260, 'right');
  fit(c, `MINERALS ${col.mineralCount} · CORES ${col.coreCount}`, 1008, 38, IV, 10.5, 260, 'right');
  banner(c, 306, 8, 424, 40, `ROVER CHARGE ${pct}% · RETURN ${round(ret.returnCostPct)}%`, rs.nearLander ? '[CHARGING]' : warn ? '[SHORT]' : `[SAFE +${max(0, pct - round(ret.returnCostPct))}%]`, rs.nearLander ? '#0F766E' : warn ? '#C83E3B' : '#1C8C6E', '', 13.5);
  strip(c, 582, 58, 582);
  txt(c, 'A / D DRIVE   ·   W HOP   ·   SPACE THERMAL DRILL   ·   RETURN TO LANDER TO RECHARGE', 392, 611, IV, 11.5, 800, 'center');
  const [, rx, ry, rw, rh] = L.surfaceReturnBtn;
  rr(c, rx, ry, rw, rh, 5, 'rgba(12,31,30,0.95)', A, 1.3);
  fit(c, '[L] RETURN TO ORBIT', rx + rw * 0.5, ry + rh * 0.5 + 0.5, A, 11, rw - 12, 'center');
  c.restore();
}

export function hitTestBridgeHud(x, y, st, w = 1024, h = 640) {
  if (st?.mode === 'DISCOVERY_MODAL' || st?.mode === 'DEBRIEF_ATLAS') return null;
  const L = computeBridgeLayout(w, h);
  if (st?.mode === 'SURFACE_ROVER') return inBox(x, y, L.surfaceReturnBtn.slice(1)) ? 'return_orbit' : null;
  if (st?.activeHail) {
    if (inBox(x, y, L.hailTradeRow)) return 'hail_trade';
    if (inBox(x, y, L.hailRefuseRow)) return 'hail_refuse';
  }
  for (const b of [...L.topActions, ...L.choiceRows]) if (inBox(x, y, b.slice(1))) return b[0];
  return null;
}

export function computeBridgeLayout(w = 1024, h = 640) {
  const dy = h - 106;
  return {
    topActions: [['scan', w - 322, 10, 72, 32], ['rover', w - 247, 10, 56, 32], ['slingshot', w - 188, 10, 60, 32], ['home', w - 125, 10, 53, 32], ['atlas', w - 69, 10, 57, 32]],
    choiceRows: [['relay', 514, dy, 240, 28], ['haul', 514, dy + 32, 240, 28], ['jettison', 514, dy + 64, 240, 28]],
    hailCard: [16, 422, 326, 78], hailTradeRow: [24, 446, 312, 22], hailRefuseRow: [24, 472, 312, 22],
    surfaceReturnBtn: ['return_orbit', w - 236, h - 49, 220, 38],
  };
}

const { abs, hypot, max, min, round } = Math, gd = (a) => `rgba(216,177,104,${a})`;
const B = '#d8b168', G = '#f4de9c', T = '#5eead4', A = '#fbbf24', IV = '#f4e4c1', DK = 'rgba(10,25,24,0.88)', GR = 'rgba(148,163,184,0.32)', up = (s) => String(s || '').toUpperCase(), fx = (v) => v.toFixed(1);
function fit(c, s, x, y, col, sz, mw, al = 'left') { fitTxt(c, s, x, y, col, sz, 800, al, mw); }
function strip(c, y, h, ry) { c.fillStyle = 'rgba(6,16,16,0.92)'; c.fillRect(0, y, 1024, h); seg(c, 0, ry, 1024, ry, gd(0.52), 1); }
function barBox(c, x, y, w, h, bg, acc, lw) { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = acc; c.fillRect(x, y, lw, h); }

function drawDockCols(c, st, sh, site, sl, L) {
  const w = (site?.wonderId != null ? getWonderById(site.wonderId) : null) || getWonderById(0), stg = st.wonderStages?.[String(w.id)] || [], done = stg.length;
  const nextR = String(w.ringTier || '1-4-7').split('-').map(Number).find((r) => !stg.includes(r)) || min(8, (st.maxRingReached || 4) + 1);
  const mult = (RING_CONFIGS[clamp(nextR, 1, 8) - 1] || RING_CONFIGS[0]).yieldMultiplier;
  txt(c, 'WONDER TRAIL', 16, 523, B, 10, 800);
  fit(c, `${up(w.name.replace(/^The\s+/i, ''))} · STAGE ${min(3, done || 1)}/3`, 16, 543, IV, 11.5, 228);
  fit(c, done >= 3 ? `COMPLETED · +${w.bonusScore} CR` : `${max(1, 3 - done)} MORE OPENS RING ${nextR} ×${fx(mult)}`, 16, 563, T, 10.5, 228);
  for (let i = 0; i < 3; i += 1) rr(c, 16 + i * 76, 581, 70, 7, 3, i < done ? A : i < Math.max(1, done) ? T : 'rgba(255,255,255,0.12)');
  fit(c, '144 SITES · 96 FINDS · 12 WONDERS', 16, 615, '#e6c36c', 9.5, 228);

  const { direct: dr, slingshot: sg } = st.activeTrajectories || {}, dist = site ? round(hypot(site.x - sh.x, site.y - sh.y)) : 0;
  txt(c, `THIS ROUTE · ${up(site?.name || 'TARGET')}`, 262, 523, B, 10, 800);
  fit(c, `DIRECT: ${dr ? `${dr.fuelCost}t · ${dr.daysCost}d` : '—'}`, 262, 544, sl ? '#94a3b8' : '#f59e0b', 11, 234);
  fit(c, `SLINGSHOT: ${sg ? `${sg.fuelCost}t · ${sg.daysCost}d` : '—'}`, 262, 564, sl ? T : '#94a3b8', 11, 234);
  fit(c, `HAZARD: ${st.activeHazard?.name || 'Clear'} · ${dist}u OFF`, 262, 591, '#fda4af', 10.5, 234);
  fit(c, `MODULES ${(st.equippedModuleIds || []).length}/24 · ${round(st.haulCredits || 0)} CR`, 262, 615, '#9fd8cd', 10, 234);

  const pv = site && !site.decision ? getPendingDecisionPreview(st, site) : null, jp = getJettisonPreview(st);
  txt(c, 'PAST THE LINE · THE CHOICE', 514, 523, B, 10, 800);
  [
    [L.choiceRows[0], '[1] ANCHOR RELAY', pv ? `-24% HOME · +${pv.relay.reveals}` : site ? 'DECIDED' : 'LOCK SITE', T, pv],
    [L.choiceRows[1], '[2] HAUL INTACT', pv ? `+${pv.haul.scoreGain} CR · +${pv.haul.cargoGain}t` : 'SCAN [SPACE]', A, pv],
    [L.choiceRows[2], '[X] JETTISON', jp ? `-${jp.massDrop}t → -${fx(jp.homeCostCut)}t` : 'NO CARGO', '#fb923c', jp],
  ].forEach(([[, x, y, w0, h], lbl, sub, col, on]) => {
    rr(c, x, y, w0, h, 4, on ? DK : 'rgba(8,20,20,0.65)', on ? col : GR, 1);
    fit(c, lbl, x + 7, y + 14.5, on ? col : '#64748b', 10, 112); fit(c, sub, x + w0 - 7, y + 14.5, on ? IV : '#64748b', 9.5, 108, 'right');
  });

  const entries = st.findsLog?.entries || [];
  txt(c, 'LOG OF FINDS', 772, 523, B, 10, 800); txt(c, `${entries.length} LOGGED`, 1012, 523, T, 10, 800, 'right');
  entries.slice(0, 5).forEach((e, i) => {
    const ry = 543 + i * 19, tg = fmtTag(e);
    fit(c, tg, 1012, ry, decColor(e.decision), 9.5, 118, 'right');
    fit(c, e.archetypeName, 772, ry, IV, 10, min(138, 230 - min(118, c.measureText(tg).width)));
    if (i < 4) seg(c, 772, ry + 9.5, 1012, ry + 9.5, gd(0.12), 1);
  });
}

function hailPanel(c, hail, L) {
  const [hx, hy, hw, hh] = L.hailCard;
  barBox(c, hx, hy, hw, hh, 'rgba(6,17,17,0.88)', A, 3);
  c.strokeStyle = gd(0.32); c.lineWidth = 1; c.strokeRect(hx, hy, hw, hh);
  fit(c, `RADIO HAIL · ${up(hail.vesselName)}`, hx + 10, hy + 13, '#fde68a', 10.5, hw - 18);
  for (const [r, br, fg, label] of [
    [L.hailTradeRow, T, '#a7f3d0', `[T] TRADE SPECIMEN → +${hail.fuelOffer}t FUEL · -${hail.cargoCost}t CARGO`],
    [L.hailRefuseRow, '#fb7185', '#fecdd3', `[F] REFUSE → RIVAL CLAIMS ${up(hail.rivalTargetName)}`],
  ]) { barBox(c, r[0], r[1], r[2], r[3], DK, br, 2.5); fit(c, label, r[0] + 9, r[1] + 11.5, fg, 9.5, r[2] - 14); }
}

function banner(c, bx, by, bw, bh, left, tag, pillCol, right, basePx = 14.5) {
  let px = basePx; const mw = (s) => c.measureText(s).width, FG = '#F7EFD8';
  while (px > 10.5) { c.font = `800 ${px}px sans-serif`; if (mw(left) + mw(tag) + 26 + (right ? mw(` · ${right}`) : 0) <= bw - 8) break; px -= 0.5; }
  c.font = `800 ${px}px sans-serif`;
  const lw = mw(left), pw = mw(tag) + 12, rw = right ? mw(` · ${right}`) : 0;
  let cx = bx + (bw - (lw + 6 + pw + rw)) * 0.5; const cy = by + bh * 0.5;
  txt(c, left, cx, cy, FG, px, 800); cx += lw + 6;
  rr(c, cx, cy - 10, pw, 20, 4, pillCol); txt(c, tag, cx + pw * 0.5, cy + 0.5, FG, px, 800, 'center');
  if (right) txt(c, ` · ${right}`, cx + pw + 2, cy, FG, px, 800);
}

function ringOf(ship) {
  const r = hypot(ship.x || 0, ship.y || 0);
  return RING_CONFIGS.reduce((a, b) => (abs(b.orbitalRadius - r) < abs(a.orbitalRadius - r) ? b : a)).ring;
}
