// shipPhysics.js — RV ALIDADE Newtonian Flight, Curved Transit Interpolation & Telemetry

import { computeModuleBonuses } from '../mechanics/modulesCatalog.js';
import { clamp, r1 } from '../discoveries/findsLog.js';

export function createAlidadeShip() {
  return {
    name: 'RV ALIDADE', x: 340, y: 240, vx: 0, vy: 0, angle: 0.4,
    fuel: 42, maxFuel: 64, hull: 100, maxHull: 100, cargoMass: 0,
    speedUs: 0, driftDeg: 0, thrusting: false, transit: null, wakeParticles: [], wakeHistory: [],
  };
}

export function stepShipPhysics(ship, input = {}, state = {}, dt = 0.016) {
  if (!ship) return;
  const sDt = clamp(Number(dt || 0.016), 0.001, 0.05);
  const bon = computeModuleBonuses(state);
  ship.maxFuel = 64 + (bon.fuelCap || 0);
  ship.maxHull = 100 + (bon.hullMax || 0);

  if (ship.transit?.active && ship.transit.points?.length >= 2) {
    stepTransitArc(ship, state, sDt); updateWake(ship, sDt, true); recordWakeHistory(ship); return;
  }

  if (input.left) ship.angle -= 2.9 * sDt;
  if (input.right) ship.angle += 2.9 * sDt;
  const cPen = 1 + Math.max(0, ship.cargoMass || 0) * 0.028;
  const tEff = 1 - Math.min(0.45, bon.thrustEff || 0);
  const thr = Boolean(input.up || input.rightClick) && ship.fuel > 0;
  ship.thrusting = thr;

  if (thr) {
    const accel = 185 / Math.sqrt(cPen);
    ship.vx += Math.cos(ship.angle) * accel * sDt; ship.vy += Math.sin(ship.angle) * accel * sDt;
    ship.fuel = Math.max(0, Math.round((ship.fuel - 1.45 * cPen * tEff * sDt) * 100) / 100);
  }
  if (input.down) { const brk = Math.max(0, 1 - 3.6 * sDt); ship.vx *= brk; ship.vy *= brk; }

  const damp = Math.min(0.65, (bon.driftControl || 0) + (state.driftDampBonus || 0));
  applyMassiveBodyPull(ship, state.sites, damp, sDt);
  const drag = Math.max(0.92, 1 - (0.34 + damp * 0.45) * sDt);
  ship.vx *= drag; ship.vy *= drag; ship.x += ship.vx * sDt; ship.y += ship.vy * sDt;

  const r = Math.hypot(ship.x, ship.y);
  if (r > 1740) { const s = 1740 / r; ship.x *= s; ship.y *= s; ship.vx *= 0.6; ship.vy *= 0.6; }
  updateKinematics(ship); updateWake(ship, sDt, thr); recordWakeHistory(ship);
}

export function getDriftTelemetry(ship) {
  const driftDeg = Math.round(ship?.driftDeg || 0), speedUs = Math.round(ship?.speedUs || 0);
  return { driftDeg, speedUs, text: `DRIFT ${driftDeg}° · ${speedUs} U/S` };
}

function stepTransitArc(ship, state, dt) {
  const tr = ship.transit, px = ship.x, py = ship.y;
  tr.progress = Math.min(1, tr.progress + dt / Math.max(0.4, tr.duration));
  const e = tr.progress * tr.progress * (3 - 2 * tr.progress);
  const smp = samplePoly(tr.points, e);
  ship.x = smp.x; ship.y = smp.y; ship.vx = (ship.x - px) / dt; ship.vy = (ship.y - py) / dt;
  ship.angle = Math.atan2(smp.ty, smp.tx); ship.thrusting = tr.progress < 0.85;
  updateKinematics(ship);
  if (tr.progress >= 1) { ship.vx *= 0.12; ship.vy *= 0.12; ship.thrusting = false; tr.active = false; state.arrivalSiteId = tr.targetSiteId; }
}

function applyMassiveBodyPull(ship, sites, damp, dt) {
  if (!Array.isArray(sites)) return;
  const sc = 1 - damp * 0.65;
  for (const b of sites) {
    if (!b || (b.mass || 0) < 2.2) continue;
    const dx = b.x - ship.x, dy = b.y - ship.y, d = Math.hypot(dx, dy);
    if (d < 28 || d > 195) continue;
    const f = ((b.mass * 240) / (d * d * 0.14)) * sc;
    ship.vx += (dx / d) * f * dt; ship.vy += (dy / d) * f * dt;
  }
}

function updateKinematics(ship) {
  const sp = Math.hypot(ship.vx, ship.vy);
  ship.speedUs = Math.round(sp);
  if (sp < 4) { ship.driftDeg = 0; return; }
  let df = Math.abs(Math.atan2(ship.vy, ship.vx) - ship.angle) % (Math.PI * 2);
  if (df > Math.PI) df = Math.PI * 2 - df;
  ship.driftDeg = Math.round((df * 180) / Math.PI);
}

function updateWake(ship, dt, emit) {
  const wp = ship.wakeParticles || (ship.wakeParticles = []);
  if (emit) {
    for (let i = 0; i < 2; i += 1) {
      const a = ship.angle + (i - 0.5) * 0.28;
      wp.push({ x: ship.x - Math.cos(a) * 14, y: ship.y - Math.sin(a) * 14, vx: -Math.cos(a) * 38 + ship.vx * 0.14, vy: -Math.sin(a) * 38 + ship.vy * 0.14, life: 0.72, maxLife: 0.72, size: ship.transit?.active ? 3.5 : 2.9 });
    }
  }
  for (const p of wp) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  if (wp.length > 96) wp.splice(0, wp.length - 96);
  ship.wakeParticles = wp.filter((p) => p.life > 0);
}

function recordWakeHistory(ship) {
  const wh = ship.wakeHistory || (ship.wakeHistory = []);
  const last = wh[wh.length - 1];
  if (!last || Math.hypot(ship.x - last.x, ship.y - last.y) >= 7) {
    wh.push({ x: r1(ship.x), y: r1(ship.y), thrusting: Boolean(ship.thrusting || ship.transit?.active) });
    if (wh.length > 36) wh.splice(0, wh.length - 36);
  }
}

function samplePoly(pts, t) {
  const s = clamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s)), f = s - i;
  const a = pts[i], b = pts[i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, tx: b.x - a.x, ty: b.y - a.y };
}
