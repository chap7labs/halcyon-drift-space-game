/**
 * shipPhysics.js — RV ALIDADE Newtonian Flight, Curved Transit Interpolation & Telemetry
 * Primary domain exports sit at the top; wake particle & vector helpers sit below.
 */

import { computeModuleBonuses } from '../mechanics/modulesCatalog.js';

export function createAlidadeShip() {
  return {
    name: 'RV ALIDADE', x: 340, y: 240, vx: 0, vy: 0, angle: 0.4,
    fuel: 42, maxFuel: 64, hull: 100, maxHull: 100, cargoMass: 0,
    speedUs: 0, driftDeg: 0, thrusting: false, transit: null, wakeParticles: [],
  };
}

export function stepShipPhysics(ship, input = {}, state = {}, dt = 0.016) {
  if (!ship) return;
  const stepDt = Math.max(0.001, Math.min(0.05, Number(dt || 0.016)));
  const bonuses = computeModuleBonuses(state.equippedModuleIds || state.equippedModules || []);
  ship.maxFuel = 64 + Number(bonuses.fuelCap || 0);
  ship.maxHull = 100 + Number(bonuses.hullMax || 0);

  if (ship.transit?.active && Array.isArray(ship.transit.points) && ship.transit.points.length >= 2) {
    stepTransitArc(ship, state, stepDt);
    updateWake(ship, stepDt, true);
    return;
  }

  if (input.left) ship.angle -= 2.9 * stepDt;
  if (input.right) ship.angle += 2.9 * stepDt;

  const cargoPen = 1 + Math.max(0, Number(ship.cargoMass || 0)) * 0.028;
  const thrustEff = 1 - Math.min(0.45, Number(bonuses.thrustEff || 0));
  const isThrusting = Boolean(input.up || input.rightClick) && ship.fuel > 0;
  ship.thrusting = isThrusting;

  if (isThrusting) {
    const accel = 185 / Math.sqrt(cargoPen);
    ship.vx += Math.cos(ship.angle) * accel * stepDt;
    ship.vy += Math.sin(ship.angle) * accel * stepDt;
    ship.fuel = Math.max(0, Math.round((ship.fuel - 1.45 * cargoPen * thrustEff * stepDt) * 100) / 100);
  }
  if (input.down) {
    const brake = Math.max(0, 1 - 3.6 * stepDt);
    ship.vx *= brake; ship.vy *= brake;
  }

  const driftDamp = Math.min(0.65, Number(bonuses.driftControl || 0) + Number(state.driftDampBonus || 0));
  applyMassiveBodyPull(ship, state.sites, driftDamp, stepDt);

  const drag = Math.max(0.92, 1 - (0.34 + driftDamp * 0.45) * stepDt);
  ship.vx *= drag; ship.vy *= drag;
  ship.x += ship.vx * stepDt; ship.y += ship.vy * stepDt;

  const r = Math.hypot(ship.x, ship.y);
  if (r > 1740) { const s = 1740 / r; ship.x *= s; ship.y *= s; ship.vx *= 0.6; ship.vy *= 0.6; }

  updateKinematics(ship);
  updateWake(ship, stepDt, isThrusting);
}

export function getDriftTelemetry(ship) {
  const driftDeg = Math.round(Number(ship?.driftDeg || 0));
  const speedUs = Math.round(Number(ship?.speedUs || 0));
  return { driftDeg, speedUs, text: `DRIFT ${driftDeg}° · ${speedUs} U/S` };
}

function stepTransitArc(ship, state, dt) {
  const tr = ship.transit;
  const prevX = ship.x; const prevY = ship.y;
  tr.progress = Math.min(1, tr.progress + dt / Math.max(0.4, tr.duration));
  const eased = tr.progress * tr.progress * (3 - 2 * tr.progress);
  const sample = samplePoly(tr.points, eased);

  ship.x = sample.x; ship.y = sample.y;
  ship.vx = (ship.x - prevX) / dt; ship.vy = (ship.y - prevY) / dt;
  ship.angle = Math.atan2(sample.ty, sample.tx);
  ship.thrusting = tr.progress < 0.85;
  updateKinematics(ship);

  if (tr.progress >= 1) {
    ship.vx *= 0.12; ship.vy *= 0.12; ship.thrusting = false;
    tr.active = false; state.arrivalSiteId = tr.targetSiteId;
  }
}

function applyMassiveBodyPull(ship, sites, driftDamp, dt) {
  if (!Array.isArray(sites)) return;
  const pullScale = 1 - driftDamp * 0.65;
  for (const b of sites) {
    if (!b || Number(b.mass || 0) < 2.2) continue;
    const dx = b.x - ship.x; const dy = b.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 28 || dist > 195) continue;
    const force = ((b.mass * 240) / (dist * dist * 0.14)) * pullScale;
    ship.vx += (dx / dist) * force * dt;
    ship.vy += (dy / dist) * force * dt;
  }
}

function updateKinematics(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  ship.speedUs = Math.round(speed);
  if (speed < 4) { ship.driftDeg = 0; return; }
  let diff = Math.abs(Math.atan2(ship.vy, ship.vx) - ship.angle) % (Math.PI * 2);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  ship.driftDeg = Math.round((diff * 180) / Math.PI);
}

function updateWake(ship, dt, emit) {
  if (!Array.isArray(ship.wakeParticles)) ship.wakeParticles = [];
  if (emit) {
    ship.wakeParticles.push({
      x: ship.x - Math.cos(ship.angle) * 14, y: ship.y - Math.sin(ship.angle) * 14,
      vx: -Math.cos(ship.angle) * 32 + ship.vx * 0.15, vy: -Math.sin(ship.angle) * 32 + ship.vy * 0.15,
      life: 0.55, maxLife: 0.55, size: ship.transit?.active ? 3.2 : 2.6,
    });
  }
  for (const p of ship.wakeParticles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  if (ship.wakeParticles.length > 64) ship.wakeParticles.splice(0, ship.wakeParticles.length - 64);
  ship.wakeParticles = ship.wakeParticles.filter((p) => p.life > 0);
}

function samplePoly(pts, t) {
  const s = Math.max(0, Math.min(1, t)) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(s));
  const f = s - i;
  const a = pts[i]; const b = pts[i + 1];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, tx: b.x - a.x, ty: b.y - a.y };
}
