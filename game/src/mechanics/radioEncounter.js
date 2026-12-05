// radioEncounter.js — Guild Cutter Radio Hails, Fuel Barter & Rival Site Claims

import { r1, recordFindDecision } from '../discoveries/findsLog.js';

export const GUILD_CUTTERS = [
  'Guild Cutter Silt-Runner', 'Amber Sloop Verdigris', 'Survey Barge Oriel', 'Brass Brigantine Solis',
  'Chart Schooner Tallow', 'Keel-Skiff Marigold', 'Sounding Ketch Pyre', 'Lantern Cutter Beryl',
];

export function maybeTriggerRadioHail(state, site) {
  if (!state || state.activeHail || !site || (site.ring || 0) < 3) return null;
  const rivalTarget = pickRivalTarget(state.sites, site);
  const seed = Math.abs(Math.trunc((site.ring || 0) + (site.discoveryId || 0)));
  state.activeHail = {
    vesselName: GUILD_CUTTERS[seed % GUILD_CUTTERS.length], siteId: site.id,
    fuelOffer: 11.5, cargoCost: 2, creditForfeit: 260,
    rivalTargetId: rivalTarget?.id || null, rivalTargetName: rivalTarget?.name || 'Outer Reef',
  };
  return state.activeHail;
}

export function acceptRadioTrade(state) {
  const hail = state?.activeHail;
  if (!hail || !state.ship) return null;
  const cargo = Math.max(0, state.ship.cargoMass || 0);
  const fuelOffer = cargo >= 1 ? (hail.fuelOffer || 11.5) : 6.5;
  const actualDrop = cargo >= 1 ? Math.min(cargo, hail.cargoCost || 2) : 0;

  state.ship.fuel = Math.min(state.ship.maxFuel || 64, r1((state.ship.fuel || 0) + fuelOffer));
  state.ship.cargoMass = Math.max(0, r1(cargo - actualDrop));
  const creditLoss = trimCargoHold(state, actualDrop, hail.creditForfeit || 260, hail.cargoCost || 2);

  const site = (state.sites || []).find((s) => s.id === hail.siteId) || { id: hail.siteId || 'radio-hail', name: hail.vesselName, ring: 3 };
  const tag = `+${fuelOffer}t FUEL · -${actualDrop}t CARGO`;
  const entry = recordFindDecision(state.findsLog, site, { id: null, name: hail.vesselName, baseScore: 140, effectType: 'RADIO_TRADE', nextMoveTag: tag }, 'RADIO_TRADE', tag, state.day);

  state.activeHail = null;
  state.lastDecisionFlash = { kind: 'haul', siteName: hail.vesselName, tag, timer: 3.6 };
  return { traded: true, vesselName: hail.vesselName, fuelOffer, cargoDropped: actualDrop, creditLoss, entry };
}

export function refuseRadioHail(state) {
  const hail = state?.activeHail;
  if (!hail) return null;
  const target = (state.sites || []).find((s) => s.id === hail.rivalTargetId);
  if (target) { target.claimedByRival = true; target.revealed = true; }
  state.activeHail = null;
  state.lastDecisionFlash = { kind: 'warn', siteName: hail.vesselName, tag: `REFUSED · RIVAL CLAIMS ${hail.rivalTargetName.toUpperCase()}`, timer: 3.4 };
  return { refused: true, rivalTargetName: hail.rivalTargetName };
}

function pickRivalTarget(sites, origin) {
  const pool = (sites || []).filter((s) => s && s.id !== origin.id && !s.decision && !s.claimedByRival && (s.revealed || s.ring >= origin.ring));
  if (!pool.length) return (sites || []).find((s) => s && s.id !== origin.id && !s.decision) || null;
  return pool.slice().sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y))[0];
}

function trimCargoHold(state, drop, baseForfeit, baseCost) {
  if (drop <= 0) return 0;
  let rem = drop, removed = 0;
  while (rem > 0 && state.cargoHold?.length) {
    const item = state.cargoHold[state.cargoHold.length - 1];
    const mass = Math.max(0.5, item.mass || 1);
    if (mass <= rem) { removed += item.credits || 0; rem = Math.max(0, r1(rem - mass)); state.cargoHold.pop(); }
    else { const cut = Math.round((item.credits || 0) * (rem / mass)); item.mass = r1(mass - rem); item.credits = Math.max(0, (item.credits || 0) - cut); removed += cut; rem = 0; }
  }
  const loss = removed > 0 ? removed : Math.round(baseForfeit * (drop / Math.max(1, baseCost)));
  state.haulCredits = Math.max(0, Math.round((state.haulCredits || 0) - loss));
  return loss;
}
