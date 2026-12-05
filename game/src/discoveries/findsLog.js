/**
 * findsLog.js — Discovery Ledger, Catalog Coverage (144/96/48/24/24/12), & Expedition Rank
 * Primary domain exports sit at the top; ranking & set helpers sit below.
 */

export function createFindsLog() {
  return {
    entries: [], siteIds: [], archetypeIds: [], biomeIds: [], hazardIds: [],
    wonderProgress: {}, decisionsCount: { RELAY_SIGNAL: 0, HAUL_SAMPLE: 0, LAND_ROVER: 0 }, totalFindScore: 0,
  };
}

export function recordFindDecision(log, site, archetype, decision, effectSummary, day = 1) {
  const target = log || createFindsLog();
  const key = normalizeKey(decision);
  const base = Number((archetype && archetype.baseScore) || 100);
  const mult = key === 'LAND_ROVER' ? 1.45 : key === 'HAUL_SAMPLE' ? 1.25 : 1.1;
  const score = Math.round(base * mult + Math.max(1, Number((site && site.ring) || 1)) * 25);

  const entry = {
    seq: target.entries.length + 1, day: Number(day || 1),
    siteId: site ? site.id : null, siteName: site ? site.name : 'Unknown Site', ring: site ? site.ring : 1,
    archetypeId: archetype ? archetype.id : null, archetypeName: archetype ? archetype.name : 'Unclassified Find',
    effectType: archetype ? archetype.effectType : null, nextMoveTag: archetype ? archetype.nextMoveTag : '',
    decision: key, effectSummary: String(effectSummary || ''), score,
  };

  target.entries.unshift(entry);
  if (site?.id) pushUnique(target.siteIds, site.id);
  if (archetype?.id != null) pushUnique(target.archetypeIds, archetype.id);
  if (site?.biomeId != null) pushUnique(target.biomeIds, site.biomeId);
  if (site?.wonderId != null) {
    const k = String(site.wonderId);
    if (!target.wonderProgress[k]) target.wonderProgress[k] = [];
    pushUnique(target.wonderProgress[k], site.ring);
  }
  target.decisionsCount[key] = (target.decisionsCount[key] || 0) + 1;
  target.totalFindScore += score;
  return entry;
}

export function computeCatalogCoverage(state = {}) {
  const log = state.findsLog || state.log || {};
  const siteSet = new Set(toArr(log.siteIds));
  const biomeSet = new Set(toArr(log.biomeIds));
  for (const s of toArr(state.sites)) {
    if (s && (s.scanned || s.decision)) { siteSet.add(s.id); if (s.biomeId != null) biomeSet.add(s.biomeId); }
  }
  const archSet = new Set(toArr(log.archetypeIds));
  const modSet = new Set([...toArr(state.unlockedModuleIds), ...toArr(state.equippedModuleIds), ...toArr(state.equippedModules)]);
  const hazSet = new Set([...toArr(log.hazardIds), ...toArr(state.encounteredHazardIds)]);
  const wonders = countWonders(log.wonderProgress, state.completedWonderIds);

  return {
    sites: { discovered: siteSet.size, total: 144 }, archetypes: { discovered: archSet.size, total: 96 },
    biomes: { discovered: biomeSet.size, total: 48 }, modules: { discovered: modSet.size, total: 24 },
    hazards: { discovered: hazSet.size, total: 24 }, wonders: { discovered: wonders, total: 12 },
    totalsLabel: `${siteSet.size}/144 · ${archSet.size}/96 · ${biomeSet.size}/48 · ${modSet.size}/24 · ${hazSet.size}/24 · ${wonders}/12`,
  };
}

export function computeExpeditionRank(state = {}) {
  const coverage = computeCatalogCoverage(state);
  const log = state.findsLog || state.log || {};
  const haulValue = Number(state.haulCredits || state.returnedValue || 0);
  const maxRing = Number(state.maxRingReached || computeMaxRing(state.sites) || 1);
  const returnedHome = Boolean(state.returnedHome || state.safeReturn);
  const fuel = Math.max(0, Number(state.fuel || 0));

  const discoveryScore = Number(log.totalFindScore || 0);
  const ringReachScore = maxRing * 160;
  const wonderBonus = coverage.wonders.discovered * 450;
  const returnBonus = returnedHome ? 500 + Math.round(fuel * 4) : 0;
  const totalScore = Math.round(discoveryScore + haulValue + ringReachScore + wonderBonus + returnBonus);

  return {
    totalScore, tier: resolveTier(totalScore, coverage, maxRing, returnedHome),
    returnedHome, maxRingReached: maxRing, coverage,
    breakdown: { discoveryScore, haulValue: Math.round(haulValue), ringReachScore, wonderBonus, returnBonus },
  };
}

function resolveTier(score, cov, maxRing, home) {
  if (score >= 4200 || (cov.wonders.discovered >= 4 && maxRing >= 7 && home)) return 'GRAND ASTROLABE CARTOGRAPHER';
  if (score >= 2600 || (maxRing >= 5 && cov.sites.discovered >= 12)) return 'MASTER NAVIGATOR';
  if (score >= 1400 || maxRing >= 4) return 'DEEP REACH PIONEER';
  return 'SECTOR SURVEYOR';
}

function normalizeKey(d) {
  const raw = String(d || 'RELAY_SIGNAL').toUpperCase();
  return (raw.includes('LAND') || raw.includes('ROVER')) ? 'LAND_ROVER' : (raw.includes('HAUL') || raw.includes('SAMPLE')) ? 'HAUL_SAMPLE' : 'RELAY_SIGNAL';
}

function pushUnique(arr, v) { if (!arr.includes(v)) arr.push(v); }
function toArr(v) { return !v ? [] : v instanceof Set ? Array.from(v) : Array.isArray(v) ? v : []; }

function countWonders(prog = {}, ids = []) {
  const done = new Set(toArr(ids));
  for (const [id, rings] of Object.entries(prog || {})) if (Array.isArray(rings) && rings.length >= 3) done.add(Number(id));
  return done.size;
}

function computeMaxRing(sites) {
  let max = 1;
  for (const s of toArr(sites)) if (s && (s.scanned || s.decision || s.landed) && s.ring > max) max = s.ring;
  return max;
}
