// orbitalRouter.js — Dual-Trajectory Orbital Planner & Home-Line Boundary Solver

import { computeHomeCost } from '../mechanics/relayOrHaul.js';
import { evaluateHazardAtSite } from '../world/hazardsData.js';
import { computeModuleBonuses } from '../mechanics/modulesCatalog.js';
import { clamp, logHazard, r1 } from '../discoveries/findsLog.js';

export function computeHomeLineRadius(state) {
  const fuel = Math.max(0, Number(state?.ship?.fuel || 0));
  if (fuel <= 0.1) return 40;
  let lo = 40, hi = 1950;
  for (let i = 0; i < 22; i += 1) {
    const mid = (lo + hi) * 0.5;
    if (computeHomeCost(state, mid).homeCost <= fuel) lo = mid; else hi = mid;
  }
  return r1(lo);
}

export function computeDualTrajectories(ship, target, state) {
  if (!ship || !target) return null;
  const sx = ship.x || 0, sy = ship.y || 0, tx = target.x || 0, ty = target.y || 0;
  const dist = Math.hypot(tx - sx, ty - sy);
  const bon = computeModuleBonuses(state);
  const cM = 1 + Math.max(0, ship.cargoMass || 0) * 0.032;
  const tS = 1 - Math.min(0.45, bon.thrustEff || 0);
  const sS = 1 - Math.min(0.55, state?.slingshotBonus || 0);

  const dFuel = Math.max(0.4, r1((dist / 36) * cM * tS));
  const dDays = Math.max(1, Math.round(dist / 170));
  const assist = findAssist(state?.sites, sx, sy, tx, ty, target.id);
  const ctrl = controlPt(sx, sy, tx, ty, assist);
  const sPts = sampleBezier(sx, sy, ctrl.cx, ctrl.cy, tx, ty, 24);
  const aLen = polyLen(sPts);
  const rawS = assist ? Math.max(0, (aLen / 280) * cM * sS - assist.mass * 0.18) : Math.max(0.5, dFuel * 0.34 * sS);
  return {
    targetSiteId: target.id,
    direct: { kind: 'direct', label: 'DIRECT BURN', points: sampleLine(sx, sy, tx, ty, 16), distance: Math.round(dist), fuelCost: dFuel, daysCost: dDays },
    slingshot: { kind: 'slingshot', label: 'GRAVITY SLINGSHOT', assistBody: assist, controlPoint: ctrl, points: sPts, distance: Math.round(aLen), fuelCost: clamp(r1(rawS), 0, 2.0), daysCost: Math.max(dDays + 2, Math.round(aLen / 115)) },
  };
}

export function executeCourseBurn(state, target, routeKind = 'direct') {
  if (!state?.ship || !target) return null;
  const routes = computeDualTrajectories(state.ship, target, state);
  const ch = routeKind === 'slingshot' ? routes.slingshot : routes.direct;
  const bon = computeModuleBonuses(state);
  const hz = evaluateHazardAtSite(target, 'space', bon);
  const spent = Math.min(state.ship.fuel, r1(ch.fuelCost + hz.fuelPenalty * (routeKind === 'slingshot' ? 0.25 : 0.45)));
  state.ship.fuel = Math.max(0, r1(state.ship.fuel - spent));
  state.ship.hull = Math.max(12, state.ship.hull - Math.round(hz.hullDamage * 0.35));
  state.day = (state.day || 1) + ch.daysCost;
  state.selectedSiteId = target.id;
  state.maxRingReached = Math.max(state.maxRingReached || 1, target.ring);
  state.activeHazard = hz;
  logHazard(state, hz.hazardId);
  state.ship.transit = {
    active: true, routeKind: ch.kind, targetSiteId: target.id, targetName: target.name,
    points: ch.points, progress: 0, duration: clamp(ch.distance / 280, 0.75, 2.4), assistBodyName: ch.assistBody?.name || null,
  };
  return { route: ch, hazard: hz, fuelSpent: spent };
}

function findAssist(sites, sx, sy, tx, ty, targetId) {
  if (!Array.isArray(sites)) return null;
  const mx = (sx + tx) * 0.5, my = (sy + ty) * 0.5, maxD = Math.max(240, Math.hypot(tx - sx, ty - sy) * 1.15);
  let best = null, bestS = Infinity;
  for (const b of sites) {
    if (!b || b.id === targetId || (b.mass || 0) < 2.2) continue;
    if (Math.min(Math.hypot(b.x - sx, b.y - sy), Math.hypot(b.x - tx, b.y - ty)) < (b.visualRadius || 24) + 32) continue;
    const d = Math.hypot(b.x - mx, b.y - my);
    if (d <= maxD && d / Math.sqrt(b.mass) < bestS) { bestS = d / Math.sqrt(b.mass); best = b; }
  }
  return best;
}

function controlPt(sx, sy, tx, ty, assist) {
  const mx = (sx + tx) * 0.5, my = (sy + ty) * 0.5, dx = tx - sx, dy = ty - sy;
  const len = Math.max(1, Math.hypot(dx, dy)), nx = -dy / len, ny = dx / len;
  if (!assist) { const bow = clamp(len * 0.64, 118, 215); return { cx: mx + nx * bow, cy: my + ny * bow }; }
  const sign = (assist.x - sx) * ny - (assist.y - sy) * nx >= 0 ? 1 : -1;
  const off = (assist.visualRadius || 28) + 74;
  return { cx: assist.x + nx * sign * off + (assist.x - mx) * 0.25, cy: assist.y + ny * sign * off + (assist.y - my) * 0.25 };
}

function sampleLine(sx, sy, tx, ty, n) { const pts = []; for (let i = 0; i <= n; i += 1) pts.push({ x: sx + ((tx - sx) * i) / n, y: sy + ((ty - sy) * i) / n }); return pts; }
function sampleBezier(sx, sy, cx, cy, tx, ty, n) { const pts = []; for (let i = 0; i <= n; i += 1) { const t = i / n, v = 1 - t; pts.push({ x: v * v * sx + 2 * v * t * cx + t * t * tx, y: v * v * sy + 2 * v * t * cy + t * t * ty }); } return pts; }
function polyLen(pts) { let tot = 0; for (let i = 1; i < pts.length; i += 1) tot += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return tot; }
