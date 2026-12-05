// roverExpedition.js — Side-View Planetary Surface Rover Simulation & Subsurface Drill

import { getSurfaceBiome } from './surfaceBiomes.js';
import { evaluateHazardAtSite } from '../world/hazardsData.js';
import { MODULES_CATALOG, computeModuleBonuses } from '../mechanics/modulesCatalog.js';
import { clamp, logHazard, r1, recordFindDecision } from '../discoveries/findsLog.js';

export function startRoverExpedition(site, state) {
  if (!site) return null;
  const bon = computeModuleBonuses(state);
  const biome = getSurfaceBiome(site.biomeId);
  const hazard = evaluateHazardAtSite(site, 'surface', bon);
  const terrain = generateTerrain(site, biome, 96);
  const maxCharge = Math.round(100 + (bon.roverChargeCap || 0) + (state?.roverCellBonus || 0));
  return {
    siteId: site.id, siteName: site.name, ring: site.ring, biome, hazard, terrain, landerX: 110, landerY: sampleY(terrain, 110),
    rover: { x: 148, y: sampleY(terrain, 148), vx: 0, vy: 0, facing: 1, onGround: true, wheelPhase: 0, charge: maxCharge, maxCharge, drillSpeedBonus: bon.drillSpeed || 0, slopeTorqueBonus: bon.slopeTorque || 0, yieldBonus: bon.yieldMult || 0 },
    deposits: generateDeposits(site, biome, terrain), particles: [],
    collected: { mineralCount: 0, fuelTonnes: 0, coreCount: 0, totalScore: 0 },
    drillActive: false, scanPulse: 0, nearLander: true, stranded: false, elapsed: 0,
  };
}

export function computeRoverReturnCost(rs) {
  if (!rs?.rover) return { returnCostPct: 0, isShort: false };
  const { rover, biome, terrain } = rs;
  const lx = rs.landerX || 110;
  const rawCost = ((Math.abs(rover.x - lx) / 24) * (biome?.returnSlopeFactor || 1.15) + climbCost(terrain, rover.x, lx) * 0.22) * (1 - Math.min(0.42, rover.slopeTorqueBonus || 0));
  const returnCostPct = clamp(Math.round((rawCost / Math.max(1, rover.maxCharge)) * 1000) / 10, 0, 100);
  return { returnCostPct, isShort: (rover.charge / Math.max(1, rover.maxCharge)) * 100 < returnCostPct };
}

export function stepRoverExpedition(rs, input = {}, dt = 0.016) {
  if (!rs?.rover) return;
  const stepDt = clamp(Number(dt || 0.016), 0.001, 0.05);
  const { rover, biome, terrain, hazard } = rs;
  rs.elapsed += stepDt;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const wantDrill = Boolean(input.space || input.drill || input.mouseDown);
  const hasCharge = rover.charge > 0.05;

  if (dir !== 0 && hasCharge && !wantDrill) {
    rover.facing = dir;
    const slope = ((sampleY(terrain, Math.min(1024, rover.x + 8)) - sampleY(terrain, Math.max(0, rover.x - 8))) / 16) * dir;
    const uphill = slope < 0 ? Math.max(0.45, 1 + slope * (0.45 - rover.slopeTorqueBonus * 0.6)) : 1.06;
    rover.vx = dir * 148 * uphill;
    rover.wheelPhase += dir * stepDt * 9;
    rover.charge = Math.max(0, rover.charge - 3.6 * (1 + (hazard.chargeDrain || 0) * 0.025) * stepDt);
    pushParticle(rs.particles, 'dust', rover.x - dir * 14, rover.y);
  } else rover.vx *= Math.max(0, 1 - 10 * stepDt);

  if (input.up && rover.onGround && hasCharge) {
    rover.vy = -210 / Math.sqrt(Math.max(0.55, biome.gravity));
    rover.onGround = false;
    rover.charge = Math.max(0, rover.charge - 2.8);
    pushParticle(rs.particles, 'dust', rover.x, rover.y);
  }

  rs.drillActive = wantDrill && hasCharge && rover.onGround;
  if (rs.drillActive) {
    rs.scanPulse = (rs.scanPulse + stepDt * 2.8) % 1;
    rover.charge = Math.max(0, rover.charge - 5.2 * stepDt);
    stepDrilling(rs, stepDt);
  } else rs.scanPulse = Math.max(0, rs.scanPulse - stepDt * 1.5);

  rover.vy += 410 * (biome.gravity || 0.78) * stepDt;
  rover.x = clamp(rover.x + rover.vx * stepDt, 28, 996);
  rover.y += rover.vy * stepDt;
  const gy = sampleY(terrain, rover.x);
  if (rover.y >= gy) { rover.y = gy; rover.vy = 0; rover.onGround = true; }
  rs.nearLander = Math.abs(rover.x - rs.landerX) <= 44;
  if (rs.nearLander && rover.charge < rover.maxCharge) rover.charge = Math.min(rover.maxCharge, rover.charge + 18 * stepDt);
  rs.stranded = rover.charge <= 0.05 && !rs.nearLander;
  stepParticles(rs.particles, stepDt);
}

export function completeRoverExpedition(state) {
  if (!state?.roverState) return null;
  const rs = state.roverState;
  const site = (state.sites || []).find((s) => s.id === rs.siteId) || null;
  const col = rs.collected;
  if (state.ship) state.ship.fuel = Math.min(state.ship.maxFuel, r1(state.ship.fuel + col.fuelTonnes));
  state.haulCredits = (state.haulCredits || 0) + col.totalScore;
  const unlockedModule = col.coreCount > 0 ? unlockNextModule(state) : null;

  if (site) {
    site.landed = site.scanned = site.revealed = true;
    const tag = unlockedModule ? `+${col.fuelTonnes}t · +${col.totalScore} CR · MOD` : `+${col.fuelTonnes}t FUEL · +${col.totalScore} CR`;
    if (col.totalScore > 0 || col.fuelTonnes > 0 || col.mineralCount > 0 || col.coreCount > 0) {
      recordFindDecision(state.findsLog, site, { id: site.discoveryId, name: `${rs.biome?.name || 'Surface'} Core`, baseScore: 145, effectType: 'ROVER_CELL', nextMoveTag: tag }, 'LAND_ROVER', tag, state.day);
      state.lastDecisionFlash = { kind: 'rover', siteName: site.name, tag, timer: 4.0 };
    }
  }
  if (rs.hazard) logHazard(state, rs.hazard.hazardId);
  state.roverState = null;
  state.mode = 'ORBIT';
  return { collected: col, unlockedModule };
}

function generateTerrain(site, biome, count) {
  const pts = [], seed = ((site.biomeId || 1) * 97 + (site.ring || 1) * 53 + Math.round(site.angleDeg || 0)) || 7, rough = biome.ridgeRoughness || 0.4;
  for (let i = 0; i < count; i += 1) {
    const x = (i / (count - 1)) * 1024, pad = clamp((x - 155) / 85, 0, 1);
    const h = (Math.sin(i * 0.19 + seed * 0.3) * 34 + Math.cos(i * 0.47 + seed * 0.7) * 16) * rough + Math.sin(i * 0.08 + seed) * 22;
    pts.push({ x, y: r1(452 - h * pad) });
  }
  return pts;
}

function generateDeposits(site, biome, terrain) {
  const types = ['mineral', 'fuel', 'core', 'mineral', 'core', 'fuel'];
  return [225, 345, 470, 600, 730, 865].map((x, idx) => {
    const kind = types[idx];
    return {
      id: `${site.id}-dep-${idx}`, x, surfaceY: sampleY(terrain, x), depth: 22 + (idx % 3) * 12, kind,
      label: kind === 'fuel' ? 'Hydrazine Vein' : kind === 'core' ? 'Module Core' : biome.mineralName,
      progress: 0, extracted: false, value: Math.round((kind === 'core' ? 190 : kind === 'fuel' ? 95 : 135) * (biome.yieldBonus || 1)),
    };
  });
}

function stepDrilling(rs, dt) {
  const rate = (1.15 + rs.rover.drillSpeedBonus) * dt;
  for (const dep of rs.deposits) {
    if (dep.extracted || Math.abs(dep.x - rs.rover.x) > 36) continue;
    dep.progress = Math.min(1, dep.progress + rate);
    pushParticle(rs.particles, 'spark', dep.x, rs.rover.y);
    if (dep.progress >= 1) {
      dep.extracted = true;
      const mult = 1 + rs.rover.yieldBonus;
      const fuelAdd = dep.kind === 'fuel' ? 2.2 + rs.ring * 0.25 : dep.kind === 'core' ? 0.8 : 0.6;
      if (dep.kind === 'mineral') rs.collected.mineralCount += 1;
      else if (dep.kind === 'core') rs.collected.coreCount += 1;
      rs.collected.fuelTonnes = r1(rs.collected.fuelTonnes + fuelAdd * mult);
      rs.collected.totalScore += Math.round(dep.value * mult);
    }
    break;
  }
}

function sampleY(terrain, x) {
  const s = (clamp(x, 0, 1024) / 1024) * (terrain.length - 1);
  const i = Math.min(terrain.length - 2, Math.floor(s));
  return terrain[i].y + (terrain[i + 1].y - terrain[i].y) * (s - i);
}

function climbCost(terrain, fromX, toX) {
  let climb = 0, prev = sampleY(terrain, fromX);
  for (let i = 1; i <= 12; i += 1) { const y = sampleY(terrain, fromX + ((toX - fromX) * i) / 12); if (y < prev) climb += prev - y; prev = y; }
  return climb;
}

function pushParticle(pts, kind, x, y) {
  if (pts.length > 60) return;
  const sp = kind === 'spark';
  pts.push({ kind, x, y: y - (sp ? 4 : 2), vx: (Math.random() - 0.5) * (sp ? 84 : 32), vy: sp ? -35 - Math.random() * 48 : -14 - Math.random() * 20, life: sp ? 0.32 : 0.45, maxLife: sp ? 0.32 : 0.45 });
}

function stepParticles(pts, dt) {
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    const p = pts[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.life -= dt;
    if (p.life <= 0) pts.splice(i, 1);
  }
}

function unlockNextModule(state) {
  const unl = state.unlockedModuleIds || (state.unlockedModuleIds = []);
  const eq = state.equippedModuleIds || (state.equippedModuleIds = []);
  const next = MODULES_CATALOG.find((m) => !unl.includes(m.id));
  if (!next) return null;
  unl.push(next.id);
  if (!eq.includes(next.id)) eq.push(next.id);
  return next;
}
