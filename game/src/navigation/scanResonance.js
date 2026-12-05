// scanResonance.js — Resonant Sonar Ping Wave & Discovery Lock Resolution

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { getDiscoveryArchetype, getWonderById } from '../discoveries/discoveryCatalog.js';
import { computeModuleBonuses } from '../mechanics/modulesCatalog.js';
import { clamp } from '../discoveries/findsLog.js';

export function emitResonantScan(state) {
  if (!state?.ship) return null;
  const bon = computeModuleBonuses(state);
  const arcBoost = 1 + Math.max(0, (bon.scanRadius || 0) + (state.scanBoostBonus || 0));
  const wave = { x: state.ship.x, y: state.ship.y, radius: 18, maxRadius: Math.round(255 * arcBoost), alpha: 1, matchedIds: new Set(), resolvedLock: false };
  (state.scanWaves || (state.scanWaves = [])).push(wave);
  state.scanCooldown = 0.8;
  return wave;
}

export function stepScanWaves(state, dt) {
  if (!state) return;
  const stepDt = clamp(Number(dt || 0), 0, 0.1);
  if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - stepDt);
  if (state.scanAnswer?.timer > 0) state.scanAnswer.timer = Math.max(0, state.scanAnswer.timer - stepDt);
  if (state.lastDecisionFlash?.timer > 0) state.lastDecisionFlash.timer = Math.max(0, state.lastDecisionFlash.timer - stepDt);

  const waves = state.scanWaves || [], sites = state.sites || [];
  for (const w of waves) {
    w.radius += 340 * stepDt;
    w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
    let cand = null, minD = Infinity;
    for (const s of sites) {
      if (!s || w.matchedIds.has(s.id)) continue;
      const d = Math.hypot(s.x - w.x, s.y - w.y);
      if (d <= w.radius) { w.matchedIds.add(s.id); s.revealed = true; if (!s.decision && d < minD) { minD = d; cand = s; } }
    }
    if (!w.resolvedLock && cand && !state.pendingDecisionSiteId) { w.resolvedLock = true; resolveScanLock(state, cand); }
  }
  state.scanWaves = waves.filter((w) => w.radius < w.maxRadius);
}

export function resolveScanLock(state, site) {
  if (!state || !site) return null;
  site.scanned = site.revealed = true;
  state.lockedSiteId = state.selectedSiteId = site.id;
  state.pendingDecisionSiteId = site.decision ? null : site.id;
  state.maxRingReached = Math.max(state.maxRingReached || 1, site.ring);

  const arch = getDiscoveryArchetype(site.discoveryId);
  const wonder = getWonderById(site.wonderId);
  const cfg = RING_CONFIGS[clamp(Number(site.ring || 1), 1, 8) - 1];

  state.scanAnswer = {
    siteId: site.id, siteName: site.name, ring: site.ring, ringMult: cfg ? cfg.yieldMultiplier : 1.0,
    archetypeName: arch.name, nextMoveTag: arch.nextMoveTag, wonderName: wonder?.name || null,
    wonderStage: wonder ? resolveStage(wonder, site.ring) : null, x: site.x, y: site.y, timer: 4.5,
  };
  if (site.wonderId != null && !state.suppressAutoModal) state.openWonderModal = true;
  return state.scanAnswer;
}

function resolveStage(wonder, ring) {
  const idx = String(wonder.ringTier || '1-4-7').split('-').map(Number).indexOf(Number(ring));
  return idx >= 0 && wonder.stages[idx] ? wonder.stages[idx] : wonder.stages[0] || 'Stage Sighting';
}
