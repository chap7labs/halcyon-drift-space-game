/**
 * relayOrHaul.js — Risk-Reward Decision & Homeward Return Cost Mechanics
 * Primary domain exports sit at the top; deterministic helpers sit below.
 */

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { getDiscoveryArchetype, getWonderById } from '../discoveries/discoveryCatalog.js';
import { recordFindDecision } from '../discoveries/findsLog.js';
import { computeModuleBonuses } from './modulesCatalog.js';

export function computeHomeCost(state, radiusOverride = null) {
  const ship = state?.ship || { x: 0, y: 0, cargoMass: 0, fuel: 0 };
  const radius = radiusOverride !== null ? Math.max(0, Number(radiusOverride)) : Math.hypot(ship.x || 0, ship.y || 0);
  const cargoMult = 1 + Math.max(0, Number(ship.cargoMass || 0)) * 0.045;
  const sAng = angleDeg(ship.x || 0, ship.y || 0);

  let alignedRelays = 0;
  for (const r of state?.relays || []) {
    const rAng = typeof r.angleDeg === 'number' ? r.angleDeg : angleDeg(r.x || 0, r.y || 0);
    if (angleDiff(sAng, rAng) <= 34) alignedRelays += 1;
  }

  const corridor = Math.min(0.6, alignedRelays * 0.24);
  const bon = computeModuleBonuses(state?.equippedModuleIds || state?.equippedModules || []);
  const modDisc = Math.min(0.45, Math.max(0, (bon.homeDiscount || 0) + (state?.homeDiscountBonus || 0)));
  const homeCost = Math.max(0, Math.round((radius / 38) * (0.65 + 0.35 * ringFactor(radius)) * cargoMult * (1 - corridor) * (1 - modDisc) * 10) / 10);
  const fuel = Math.max(0, Number(ship.fuel || 0));

  return { homeCost, deficit: Math.max(0, Math.round((homeCost - fuel) * 10) / 10), isShort: fuel < homeCost, corridorDiscountPct: Math.round(corridor * 100), alignedRelays };
}

export function getPendingDecisionPreview(state, site) {
  if (!site) return null;
  const archetype = getDiscoveryArchetype(site.discoveryId);
  const wonder = getWonderById(site.wonderId);
  const mult = (RING_CONFIGS.find((c) => c.ring === Number(site.ring)) || RING_CONFIGS[0]).yieldMultiplier;
  const scoreGain = Math.round(archetype.baseScore * mult);
  const cargoGain = 1 + Math.floor(site.ring / 3);
  const reveals = findOuterSites(state?.sites || [], site, 3).length || Math.min(3, Math.max(2, 9 - site.ring));

  return {
    siteId: site.id, siteName: site.name, ring: site.ring, archetype, wonder,
    relay: { title: 'ANCHOR RELAY [1]', effects: ['-24% HOME CORRIDOR COST', `REVEALS ${reveals} OUTER SITES`, `+${Math.round(archetype.baseScore * 1.1 + site.ring * 25)} LOG SCORE`] },
    haul: { title: 'HAUL INTACT [2]', multiplier: mult, scoreGain, cargoGain, effects: [`+${scoreGain} CR (${mult.toFixed(1)}x RING)`, `+${cargoGain}t CARGO MASS`, archetype.nextMoveTag] },
  };
}

export function anchorDiscoveryAsRelay(state, site) {
  if (!state || !site || site.decision) return null;
  const archetype = getDiscoveryArchetype(site.discoveryId);
  site.decision = 'relay'; site.relayed = site.scanned = site.revealed = true;
  state.relays = state.relays || []; state.relayLinks = state.relayLinks || [];
  const beacon = { id: `relay-${site.id}`, siteId: site.id, name: site.name, ring: site.ring, angleDeg: site.angleDeg, x: site.x, y: site.y };
  state.relays.push(beacon);

  const revealed = revealOuterSites(state, site, 3);
  for (const t of revealed) state.relayLinks.push({ fromId: site.id, toId: t.id, fromX: site.x, fromY: site.y, toX: t.x, toY: t.y, ring: t.ring });

  const tag = revealed.length ? `-24% HOME · +${revealed.length} R${Math.min(8, site.ring + 1)} SITES` : '-24% HOME · CORRIDOR LOCK';
  const entry = recordFindDecision(state.findsLog, site, archetype, 'RELAY_SIGNAL', tag, state.day);
  state.lastDecisionFlash = { kind: 'relay', siteName: site.name, tag, timer: 3.6 };
  state.pendingDecisionSiteId = null;
  return { beacon, revealedTargets: revealed, entry };
}

export function haulDiscoveryIntact(state, site) {
  if (!state || !site || site.decision) return null;
  const archetype = getDiscoveryArchetype(site.discoveryId);
  const mult = (RING_CONFIGS.find((c) => c.ring === Number(site.ring)) || RING_CONFIGS[0]).yieldMultiplier;
  const wonder = getWonderById(site.wonderId);

  site.decision = 'haul'; site.hauled = site.scanned = site.revealed = true;
  const scoreGain = Math.round(archetype.baseScore * mult);
  const cargoGain = 1 + Math.floor(site.ring / 3);
  state.haulCredits = (state.haulCredits || 0) + scoreGain;
  state.ship.cargoMass = Math.max(0, (state.ship.cargoMass || 0) + cargoGain);

  const bonusTag = applyArchetypeEffect(state, archetype, site);
  const wonderResult = advanceWonder(state, site, wonder);
  const tag = wonderResult?.completed ? `${archetype.nextMoveTag} · WONDER (+${wonder.bonusScore})` : bonusTag;

  const entry = recordFindDecision(state.findsLog, site, archetype, 'HAUL_SAMPLE', tag, state.day);
  state.lastDecisionFlash = { kind: 'haul', siteName: site.name, tag, timer: 3.6 };
  state.pendingDecisionSiteId = null;
  return { scoreGain, cargoGain, wonderResult, entry };
}

function ringFactor(r) {
  if (r <= RING_CONFIGS[0].orbitalRadius) return RING_CONFIGS[0].homeCostFactor;
  for (let i = 1; i < RING_CONFIGS.length; i += 1) {
    const a = RING_CONFIGS[i - 1]; const b = RING_CONFIGS[i];
    if (r <= b.orbitalRadius) return a.homeCostFactor + (b.homeCostFactor - a.homeCostFactor) * ((r - a.orbitalRadius) / (b.orbitalRadius - a.orbitalRadius));
  }
  const last = RING_CONFIGS[RING_CONFIGS.length - 1];
  return last.homeCostFactor + (r - last.orbitalRadius) * 0.0022;
}

function angleDeg(x, y) { return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360; }
function angleDiff(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }

function findOuterSites(sites, origin, limit) {
  return (sites || [])
    .filter((c) => c && c.id !== origin.id && !c.revealed && c.ring >= origin.ring + 1 && c.ring <= origin.ring + 2 && angleDiff(origin.angleDeg, c.angleDeg) <= 46)
    .sort((a, b) => ((a.ring - origin.ring) * 30 + angleDiff(origin.angleDeg, a.angleDeg)) - ((b.ring - origin.ring) * 30 + angleDiff(origin.angleDeg, b.angleDeg)))
    .slice(0, limit);
}

function revealOuterSites(state, origin, limit) {
  const sites = state.sites || [];
  let chosen = findOuterSites(sites, origin, limit);
  if (!chosen.length) chosen = sites.filter((s) => s && s.id !== origin.id && s.ring >= origin.ring && !s.revealed).sort((a, b) => angleDiff(origin.angleDeg, a.angleDeg) - angleDiff(origin.angleDeg, b.angleDeg)).slice(0, limit);
  for (const t of chosen) t.revealed = true;
  return chosen;
}

function applyArchetypeEffect(state, arch, site) {
  const v = Number(arch.effectValue || 0);
  const map = { HOME_COST_CUT: ['homeDiscountBonus', 0.35, v / 100], SLINGSHOT_CHART: ['slingshotBonus', 0.45, v / 100], SCAN_BOOST: ['scanBoostBonus', 0.65, v / 100], DRIFT_DAMP: ['driftDampBonus', 0.45, v / 100], ROVER_CELL: ['roverCellBonus', 50, v] };
  if (map[arch.effectType]) { const [k, cap, d] = map[arch.effectType]; state[k] = Math.min(cap, (state[k] || 0) + d); }
  else if (arch.effectType === 'FUEL_SURGE') state.ship.fuel = Math.round(Math.min(state.ship.maxFuel, state.ship.fuel + v) * 10) / 10;
  else if (arch.effectType === 'HULL_SEAL') state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + v);
  else if (arch.effectType === 'UNLOCK_LANE') { const r = Math.max(1, Math.min(8, v)); for (const s of (state.sites || []).filter((i) => i.ring === r && !i.revealed).slice(0, 4)) s.revealed = true; }
  else if (arch.effectType === 'WONDER_CLUE') { const t = (state.sites || []).find((s) => s.wonderId !== null && !s.revealed && s.ring >= site.ring); if (t) { t.revealed = true; return `REVEALED ${t.name.toUpperCase()}`; } }
  return arch.nextMoveTag;
}

function advanceWonder(state, site, wonder) {
  if (!wonder || site.wonderId == null) return null;
  state.wonderStages = state.wonderStages || {}; state.completedWonderIds = state.completedWonderIds || [];
  const k = String(wonder.id); state.wonderStages[k] = state.wonderStages[k] || [];
  if (!state.wonderStages[k].includes(site.ring)) state.wonderStages[k].push(site.ring);
  const stagesCompleted = state.wonderStages[k].length;
  const completed = stagesCompleted >= 3 && !state.completedWonderIds.includes(wonder.id);
  if (completed) { state.completedWonderIds.push(wonder.id); state.haulCredits = (state.haulCredits || 0) + wonder.bonusScore; }
  return { wonderId: wonder.id, stagesCompleted, completed };
}
