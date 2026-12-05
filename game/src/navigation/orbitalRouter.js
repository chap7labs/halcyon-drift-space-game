/**
 * orbitalRouter.js — Dual-Trajectory Orbital Planner & Home-Line Boundary Solver
 * Primary domain exports sit at the top; trajectory geometry helpers sit below.
 */

import { computeHomeCost } from '../mechanics/relayOrHaul.js';
import { evaluateHazardAtSite } from '../world/hazardsData.js';
import { computeModuleBonuses } from '../mechanics/modulesCatalog.js';

export function computeHomeLineRadius(state) {
  const fuel = Math.max(0, Number(state?.ship?.fuel || 0));
  if (fuel <= 0.1) return 40;
  let lo = 40; let hi = 1950;
  for (let i = 0; i < 22; i += 1) {
    const mid = (lo + hi) * 0.5;
    if (computeHomeCost(state, mid).homeCost <= fuel) lo = mid; else hi = mid;
  }
  return Math.round(lo * 10) / 10;
}

export function computeDualTrajectories(ship, targetSite, state) {
  if (!ship || !targetSite) return null;
  const sx = Number(ship.x || 0); const sy = Number(ship.y || 0);
  const tx = Number(targetSite.x || 0); const ty = Number(targetSite.y || 0);
  const dist = Math.hypot(tx - sx, ty - sy);

  const bon = computeModuleBonuses(state?.equippedModuleIds || state?.equippedModules || []);
  const cargoMult = 1 + Math.max(0, Number(ship.cargoMass || 0)) * 0.032;
  const thrustSave = 1 - Math.min(0.45, Number(bon.thrustEff || 0));
  const slingSave = 1 - Math.min(0.55, Number(state?.slingshotBonus || 0));

  const directFuel = Math.max(0.4, Math.round((dist / 36) * cargoMult * thrustSave * 10) / 10);
  const directDays = Math.max(1, Math.round(dist / 170));
  const assistBody = findAssist(state?.sites, sx, sy, tx, ty, targetSite.id);
  const ctrl = controlPt(sx, sy, tx, ty, assistBody);
  const sPts = sampleBezier(sx, sy, ctrl.cx, ctrl.cy, tx, ty, 24);
  const arcLen = polyLen(sPts);

  const rawSling = assistBody ? Math.max(0, (arcLen / 280) * cargoMult * slingSave - assistBody.mass * 0.18) : Math.max(0.5, directFuel * 0.34 * slingSave);
  const slingshotFuel = Math.min(2.0, Math.max(0, Math.round(rawSling * 10) / 10));

  return {
    targetSiteId: targetSite.id,
    direct: { kind: 'direct', label: 'DIRECT BURN', points: sampleLine(sx, sy, tx, ty, 16), distance: Math.round(dist), fuelCost: directFuel, daysCost: directDays },
    slingshot: { kind: 'slingshot', label: 'GRAVITY SLINGSHOT', assistBody, controlPoint: ctrl, points: sPts, distance: Math.round(arcLen), fuelCost: slingshotFuel, daysCost: Math.max(directDays + 2, Math.round(arcLen / 115)) },
  };
}

export function executeCourseBurn(state, targetSite, routeKind = 'direct') {
  if (!state?.ship || !targetSite) return null;
  const routes = computeDualTrajectories(state.ship, targetSite, state);
  const chosen = routeKind === 'slingshot' ? routes.slingshot : routes.direct;
  const bon = computeModuleBonuses(state.equippedModuleIds || state.equippedModules || []);
  const hazard = evaluateHazardAtSite(targetSite, 'space', bon);

  const totalCost = Math.round((chosen.fuelCost + hazard.fuelPenalty * (routeKind === 'slingshot' ? 0.25 : 0.45)) * 10) / 10;
  const spent = Math.min(state.ship.fuel, totalCost);
  state.ship.fuel = Math.max(0, Math.round((state.ship.fuel - spent) * 10) / 10);
  state.ship.hull = Math.max(12, state.ship.hull - Math.round(hazard.hullDamage * 0.35));
  state.day = (state.day || 1) + chosen.daysCost;

  state.selectedSiteId = targetSite.id;
  state.maxRingReached = Math.max(state.maxRingReached || 1, targetSite.ring);
  state.activeHazard = hazard;
  state.encounteredHazardIds = state.encounteredHazardIds || [];
  if (!state.encounteredHazardIds.includes(hazard.hazardId)) state.encounteredHazardIds.push(hazard.hazardId);
  if (state.findsLog?.hazardIds && !state.findsLog.hazardIds.includes(hazard.hazardId)) state.findsLog.hazardIds.push(hazard.hazardId);

  state.ship.transit = {
    active: true, routeKind: chosen.kind, targetSiteId: targetSite.id, targetName: targetSite.name,
    points: chosen.points, progress: 0, duration: Math.max(0.75, Math.min(2.4, chosen.distance / 280)),
    assistBodyName: chosen.assistBody ? chosen.assistBody.name : null,
  };
  return { route: chosen, hazard, fuelSpent: spent };
}

function findAssist(sites, sx, sy, tx, ty, targetId) {
  if (!Array.isArray(sites)) return null;
  const mx = (sx + tx) * 0.5; const my = (sy + ty) * 0.5;
  const maxDist = Math.max(240, Math.hypot(tx - sx, ty - sy) * 1.15);
  let best = null; let bestScore = Infinity;
  for (const b of sites) {
    if (!b || b.id === targetId || (b.mass || 0) < 2.2) continue;
    if (Math.min(Math.hypot(b.x - sx, b.y - sy), Math.hypot(b.x - tx, b.y - ty)) < (b.visualRadius || 24) + 32) continue;
    const d = Math.hypot(b.x - mx, b.y - my);
    if (d <= maxDist && d / Math.sqrt(b.mass) < bestScore) { bestScore = d / Math.sqrt(b.mass); best = b; }
  }
  return best;
}

function controlPt(sx, sy, tx, ty, assist) {
  const mx = (sx + tx) * 0.5; const my = (sy + ty) * 0.5;
  const dx = tx - sx; const dy = ty - sy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len; const ny = dx / len;
  if (!assist) { const bow = Math.max(118, Math.min(215, len * 0.64)); return { cx: mx + nx * bow, cy: my + ny * bow }; }
  const sign = (assist.x - sx) * ny - (assist.y - sy) * nx >= 0 ? 1 : -1;
  const off = (assist.visualRadius || 28) + 74;
  return { cx: assist.x + nx * sign * off + (assist.x - mx) * 0.25, cy: assist.y + ny * sign * off + (assist.y - my) * 0.25 };
}

function sampleLine(sx, sy, tx, ty, n) {
  const pts = [];
  for (let i = 0; i <= n; i += 1) pts.push({ x: sx + ((tx - sx) * i) / n, y: sy + ((ty - sy) * i) / n });
  return pts;
}

function sampleBezier(sx, sy, cx, cy, tx, ty, n) {
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n; const inv = 1 - t;
    pts.push({ x: inv * inv * sx + 2 * inv * t * cx + t * t * tx, y: inv * inv * sy + 2 * inv * t * cy + t * t * ty });
  }
  return pts;
}

function polyLen(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return total;
}
