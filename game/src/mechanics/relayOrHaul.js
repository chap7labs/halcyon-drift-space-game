// relayOrHaul.js — Risk-Reward Decision & Homeward Return Cost Mechanics

import { RING_CONFIGS } from '../world/sectorAtlas.js';
import { getDiscoveryArchetype, getWonderById } from '../discoveries/discoveryCatalog.js';
import { clamp, r1, recordFindDecision } from '../discoveries/findsLog.js';
import { computeModuleBonuses } from './modulesCatalog.js';

export function computeHomeCost(state, radiusOverride = null) {
  const sh = state?.ship || { x: 0, y: 0, cargoMass: 0, fuel: 0 };
  const radius = radiusOverride !== null ? pos(radiusOverride) : Math.hypot(sh.x || 0, sh.y || 0);
  const cargoMult = 1 + pos(sh.cargoMass) * 0.045, sAng = angleDeg(sh.x || 0, sh.y || 0);
  let alignedRelays = 0;
  for (const r of state?.relays || []) {
    const rAng = typeof r.angleDeg === 'number' ? r.angleDeg : angleDeg(r.x || 0, r.y || 0);
    if (angleDiff(sAng, rAng) <= 34) alignedRelays += 1;
  }
  const corridor = Math.min(0.6, alignedRelays * 0.24);
  const bon = computeModuleBonuses(state);
  const modDisc = clamp((bon.homeDiscount || 0) + (state?.homeDiscountBonus || 0), 0, 0.45);
  const homeCost = Math.max(0, r1((radius / 38) * (0.65 + 0.35 * ringFactor(radius)) * cargoMult * (1 - corridor) * (1 - modDisc)));
  const fuel = pos(sh.fuel);
  return { homeCost, deficit: Math.max(0, r1(homeCost - fuel)), isShort: fuel < homeCost, corridorDiscountPct: Math.round(corridor * 100), alignedRelays };
}

export function getJettisonPreview(state) {
  const cargo = pos(state?.ship?.cargoMass);
  if (cargo <= 0) return null;
  const hold = state?.cargoHold?.length ? state.cargoHold : null;
  const top = hold ? hold.slice().sort((a, b) => (b.mass || 0) - (a.mass || 0))[0] : { siteId: null, siteName: 'Cargo Ballast', mass: Math.min(2, cargo), credits: 140 };
  const massDrop = Math.min(cargo, Math.max(0.5, top.mass || 1));
  const before = computeHomeCost(state);
  const after = computeHomeCost({ ...state, ship: { ...state.ship, cargoMass: Math.max(0, r1(cargo - massDrop)) } });
  return { siteId: top.siteId ?? null, siteName: top.siteName || 'Cargo Ballast', massDrop, homeCostCut: Math.max(0, r1(before.homeCost - after.homeCost)), creditsForfeit: Math.max(0, Math.round(top.credits || 0)) };
}

export function jettisonHeaviestCargo(state) {
  const pv = getJettisonPreview(state);
  if (!pv || !state?.ship) return null;
  state.ship.cargoMass = Math.max(0, r1((state.ship.cargoMass || 0) - pv.massDrop));
  state.haulCredits = Math.max(0, Math.round((state.haulCredits || 0) - pv.creditsForfeit));
  if (state.cargoHold?.length) {
    let idx = 0;
    for (let i = 1; i < state.cargoHold.length; i += 1) if ((state.cargoHold[i].mass || 0) > (state.cargoHold[idx].mass || 0)) idx = i;
    state.cargoHold.splice(idx, 1);
  }
  state.lastDecisionFlash = { kind: 'warn', siteName: pv.siteName, tag: `JETTISONED -${pv.massDrop}t · HOME -${pv.homeCostCut.toFixed(1)}t`, timer: 3.4 };
  return pv;
}

export function getPendingDecisionPreview(state, site) {
  if (!site) return null;
  const { arch, wonder, mult, scoreGain, cargoGain } = siteYield(site);
  const reveals = findOuterSites(state?.sites || [], site, 3).length || clamp(9 - site.ring, 2, 3);
  return {
    siteId: site.id, siteName: site.name, ring: site.ring, archetype: arch, wonder,
    relay: { title: 'ANCHOR RELAY [1]', reveals, effects: ['-24% HOME CORRIDOR COST', `REVEALS ${reveals} OUTER SITES`, `+${Math.round(arch.baseScore * 1.1 + site.ring * 25)} LOG SCORE`] },
    haul: { title: 'HAUL INTACT [2]', multiplier: mult, scoreGain, cargoGain, effects: [`+${scoreGain} CR (${mult.toFixed(1)}x RING)`, `+${cargoGain}t CARGO MASS`, arch.nextMoveTag] },
  };
}

export function anchorDiscoveryAsRelay(state, site) {
  if (!state || !site || site.decision) return null;
  const arch = getDiscoveryArchetype(site.discoveryId);
  site.decision = 'relay'; site.relayed = site.scanned = site.revealed = true;
  const beacon = { id: `relay-${site.id}`, siteId: site.id, name: site.name, ring: site.ring, angleDeg: site.angleDeg, x: site.x, y: site.y };
  (state.relays || (state.relays = [])).push(beacon);
  const revealed = revealOuterSites(state, site, 3), links = state.relayLinks || (state.relayLinks = []);
  for (const t of revealed) links.push({ fromId: site.id, toId: t.id, fromX: site.x, fromY: site.y, toX: t.x, toY: t.y, ring: t.ring });
  const tag = revealed.length ? `-24% HOME · +${revealed.length} R${Math.min(8, site.ring + 1)} SITES` : '-24% HOME · CORRIDOR LOCK';
  const entry = recordFindDecision(state.findsLog, site, arch, 'RELAY_SIGNAL', tag, state.day);
  state.lastDecisionFlash = { kind: 'relay', siteName: site.name, tag, timer: 3.6 };
  state.pendingDecisionSiteId = null;
  return { beacon, revealedTargets: revealed, entry };
}

export function haulDiscoveryIntact(state, site) {
  if (!state || !site || site.decision) return null;
  const { arch, wonder, scoreGain, cargoGain } = siteYield(site);
  site.decision = 'haul'; site.hauled = site.scanned = site.revealed = true;
  state.haulCredits = (state.haulCredits || 0) + scoreGain;
  state.ship.cargoMass = Math.max(0, (state.ship.cargoMass || 0) + cargoGain);
  (state.cargoHold || (state.cargoHold = [])).push({ siteId: site.id, siteName: site.name, mass: cargoGain, credits: scoreGain });
  const bonusTag = applyArchetypeEffect(state, arch, site), wonderResult = advanceWonder(state, site, wonder);
  const tag = wonderResult?.completed ? `${arch.nextMoveTag} · WONDER (+${wonder.bonusScore})` : bonusTag;
  const entry = recordFindDecision(state.findsLog, site, arch, 'HAUL_SAMPLE', tag, state.day);
  state.lastDecisionFlash = { kind: 'haul', siteName: site.name, tag, timer: 3.6 };
  state.pendingDecisionSiteId = null;
  return { scoreGain, cargoGain, wonderResult, entry };
}

function pos(v) { return Math.max(0, Number(v || 0)); }
function angleDeg(x, y) { return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360; }
function angleDiff(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }

function siteYield(site) {
  const arch = getDiscoveryArchetype(site.discoveryId), wonder = getWonderById(site.wonderId);
  const mult = (RING_CONFIGS[clamp(site.ring || 1, 1, 8) - 1] || RING_CONFIGS[0]).yieldMultiplier;
  return { arch, wonder, mult, scoreGain: Math.round(arch.baseScore * mult), cargoGain: 1 + Math.floor(site.ring / 3) };
}

function ringFactor(r) {
  if (r <= RING_CONFIGS[0].orbitalRadius) return RING_CONFIGS[0].homeCostFactor;
  for (let i = 1; i < RING_CONFIGS.length; i += 1) {
    const a = RING_CONFIGS[i - 1], b = RING_CONFIGS[i];
    if (r <= b.orbitalRadius) return a.homeCostFactor + (b.homeCostFactor - a.homeCostFactor) * ((r - a.orbitalRadius) / (b.orbitalRadius - a.orbitalRadius));
  }
  const last = RING_CONFIGS[RING_CONFIGS.length - 1];
  return last.homeCostFactor + (r - last.orbitalRadius) * 0.0022;
}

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
  else if (arch.effectType === 'FUEL_SURGE') state.ship.fuel = r1(Math.min(state.ship.maxFuel, state.ship.fuel + v));
  else if (arch.effectType === 'HULL_SEAL') state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + v);
  else if (arch.effectType === 'UNLOCK_LANE') { const r = clamp(v, 1, 8); for (const s of (state.sites || []).filter((i) => i.ring === r && !i.revealed).slice(0, 4)) s.revealed = true; }
  else if (arch.effectType === 'WONDER_CLUE') { const t = (state.sites || []).find((s) => s.wonderId !== null && !s.revealed && s.ring >= site.ring); if (t) { t.revealed = true; return `REVEALED ${t.name.toUpperCase()}`; } }
  return arch.nextMoveTag;
}

function advanceWonder(state, site, wonder) {
  if (!wonder || site.wonderId == null) return null;
  const k = String(wonder.id), stages = (state.wonderStages || (state.wonderStages = {}))[k] || (state.wonderStages[k] = []), done = state.completedWonderIds || (state.completedWonderIds = []);
  if (!stages.includes(site.ring)) stages.push(site.ring);
  const completed = stages.length >= 3 && !done.includes(wonder.id);
  if (completed) { done.push(wonder.id); state.haulCredits = (state.haulCredits || 0) + wonder.bonusScore; }
  return { wonderId: wonder.id, stagesCompleted: stages.length, completed };
}
