// findsLog.js — Discovery Ledger, Coverage (144/96/48/24/24/12) & Expedition Rank

export function createFindsLog() {
  return {
    entries: [], siteIds: [], archetypeIds: [], biomeIds: [], hazardIds: [], wonderProgress: {},
    decisionsCount: { RELAY_SIGNAL: 0, HAUL_SAMPLE: 0, LAND_ROVER: 0, RADIO_TRADE: 0 }, totalFindScore: 0,
  };
}

export function recordFindDecision(log, site, archetype, decision, effectSummary, day = 1) {
  const target = log || createFindsLog(), key = normalizeKey(decision);
  if (key === 'LAND_ROVER' && (!effectSummary || effectSummary.includes('+0t FUEL · +0 CR'))) return null;

  const siteId = site ? site.id : null;
  if (siteId != null) {
    const idx = target.entries.findIndex((e) => e.siteId === siteId && e.decision === key);
    if (idx >= 0) {
      const ex = target.entries[idx];
      ex.effectSummary = String(effectSummary || ''); ex.day = Number(day || 1);
      target.entries.splice(idx, 1); target.entries.unshift(ex);
      return ex;
    }
  }

  const base = Number(archetype?.baseScore || 100), mult = key === 'LAND_ROVER' ? 1.45 : key === 'HAUL_SAMPLE' ? 1.25 : 1.1;
  const score = Math.round(base * mult + Math.max(1, site?.ring || 1) * 25);
  const entry = {
    seq: target.entries.length + 1, day: Number(day || 1),
    siteId, siteName: site?.name || 'Unknown Site', ring: site?.ring || 1,
    archetypeId: archetype?.id ?? null, archetypeName: archetype?.name || 'Unclassified Find',
    effectType: archetype?.effectType ?? null, nextMoveTag: archetype?.nextMoveTag || '',
    decision: key, effectSummary: String(effectSummary || ''), score,
  };

  target.entries.unshift(entry);
  if (site?.id) pushUnique(target.siteIds, site.id);
  if (archetype?.id != null) pushUnique(target.archetypeIds, archetype.id);
  if (site?.biomeId != null) pushUnique(target.biomeIds, site.biomeId);
  if (site?.wonderId != null) pushUnique(target.wonderProgress[String(site.wonderId)] || (target.wonderProgress[String(site.wonderId)] = []), site.ring);
  target.decisionsCount[key] = (target.decisionsCount[key] || 0) + 1;
  target.totalFindScore += score;
  return entry;
}

export function computeCatalogCoverage(state = {}) {
  const log = state.findsLog || state.log || {};
  const siteSet = new Set(toArr(log.siteIds)), biomeSet = new Set(toArr(log.biomeIds));
  for (const s of toArr(state.sites)) if (s && (s.scanned || s.decision)) { siteSet.add(s.id); if (s.biomeId != null) biomeSet.add(s.biomeId); }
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
  const coverage = computeCatalogCoverage(state), log = state.findsLog || state.log || {};
  const haulValue = Number(state.haulCredits || state.returnedValue || 0);
  const maxRing = Number(state.maxRingReached || computeMaxRing(state.sites) || 1);
  const returnedHome = Boolean(state.returnedHome || state.safeReturn);
  const fuel = Math.max(0, Number(state.fuel || 0));
  const discoveryScore = Number(log.totalFindScore || 0), ringReachScore = maxRing * 160;
  const wonderBonus = coverage.wonders.discovered * 450, returnBonus = returnedHome ? 500 + Math.round(fuel * 4) : 0;
  const totalScore = Math.round(discoveryScore + haulValue + ringReachScore + wonderBonus + returnBonus);
  return {
    totalScore, tier: resolveTier(totalScore, coverage, maxRing, returnedHome), returnedHome, maxRingReached: maxRing, coverage,
    breakdown: { discoveryScore, haulValue: Math.round(haulValue), ringReachScore, wonderBonus, returnBonus },
  };
}

export const COUNTS_LINE = '144 SITES · 96 FINDS · 48 SURFACES · 24 MODULES · 24 HAZARDS · 12 WONDERS';
export function fmtTag(e) { return String(e?.effectSummary || e?.nextMoveTag || '').replace('OPENED RING ', '+3 R').replace(' LANE', ' SITES').replace('HOME COST', 'HOME').replace('SURFACE HAUL', '').trim(); }
export function decColor(d) { return d === 'RELAY_SIGNAL' ? '#5eead4' : d === 'LAND_ROVER' ? '#fb923c' : d === 'RADIO_TRADE' ? '#a7f3d0' : '#fbbf24'; }
export function r1(n) { return Math.round(n * 10) / 10; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function logHazard(st, hId) {
  if (hId == null) return;
  pushUnique(st.encounteredHazardIds || (st.encounteredHazardIds = []), hId);
  if (st.findsLog?.hazardIds) pushUnique(st.findsLog.hazardIds, hId);
}

function resolveTier(score, cov, maxRing, home) {
  if (score >= 7000 || (cov.wonders.discovered >= 4 && maxRing >= 7 && home)) return 'GRAND ASTROLABE CARTOGRAPHER';
  if (score >= 4800 || (cov.wonders.discovered >= 2 && maxRing >= 5)) return 'DEEP REACH CARTOGRAPHER';
  if (score >= 2600 || (maxRing >= 5 && cov.sites.discovered >= 12)) return 'MASTER NAVIGATOR';
  if (score >= 1400 || maxRing >= 4) return 'DEEP REACH PIONEER';
  return 'SECTOR SURVEYOR';
}

function normalizeKey(d) {
  const raw = String(d || 'RELAY_SIGNAL').toUpperCase();
  if (raw.includes('RADIO') || raw.includes('TRADE')) return 'RADIO_TRADE';
  return raw.includes('LAND') || raw.includes('ROVER') ? 'LAND_ROVER' : raw.includes('HAUL') || raw.includes('SAMPLE') ? 'HAUL_SAMPLE' : 'RELAY_SIGNAL';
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
