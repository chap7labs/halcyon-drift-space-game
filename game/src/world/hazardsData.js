/**
 * hazardsData.js — 24 Space & Planetary Surface Hazards for the Amber Reach
 * Primary exports at top; compact curated specs and builder below.
 */

export const HAZARDS_CATALOG = buildHazardsCatalog();

export function evaluateHazardAtSite(site, mode = 'space', moduleBonuses = {}) {
  const domain = mode === 'surface' ? 'surface' : 'space';
  const pool = HAZARDS_CATALOG.filter((item) => item.domain === domain);
  const key = site ? (Number(site.ring || 1) * 7 + Number(site.biomeId || 0) * 3 + Math.round(site.angleDeg || 0)) : 0;
  const h = pool[Math.abs(key) % pool.length];

  const ringScale = 1 + Math.max(0, ((site && site.ring) || 1) - 1) * 0.08;
  const driftDamp = Math.min(0.6, Math.max(0, Number(moduleBonuses.driftControl || 0)));
  const thrustSave = Math.min(0.5, Math.max(0, Number(moduleBonuses.thrustEff || 0)));
  const hullShield = Math.min(0.55, Math.max(0, Number(moduleBonuses.hullMax || 0) / 100));
  const scanBoost = Math.max(0, Number(moduleBonuses.scanRadius || 0));
  const chargeResist = Math.min(0.5, Math.max(0, Number(moduleBonuses.roverChargeCap || 0) / 100));

  return {
    hazardId: h.id, code: h.code, name: h.name, domain: h.domain, severity: h.severity,
    fuelPenalty: Math.round(h.fuelPenalty * ringScale * (1 - thrustSave * 0.65) * 10) / 10,
    dragMod: Math.round(h.dragMod * (1 - driftDamp * 0.7) * 100) / 100,
    scanMod: Math.round(Math.min(1.1, h.scanMod + scanBoost * 0.12) * 100) / 100,
    hullDamage: Math.max(0, Math.round(h.hullDamage * ringScale * (1 - hullShield))),
    chargeDrain: Math.max(0, Math.round(h.chargeDrain * ringScale * (1 - chargeResist))),
    mitigated: driftDamp > 0 || thrustSave > 0 || hullShield > 0 || chargeResist > 0,
    summary: h.summary,
  };
}

function buildHazardsCatalog() {
  const DOMS = ['space', 'surface'];
  const table = `
SOLAR_SHEAR|Amber Corona Shear|0|3|4.5|0.18|-0.1|6|0|Gusts widen drift.
GRAV_EDDY|Tidal Eddy Current|0|2|3.0|0.24|0.0|2|0|Mass tugs flight arcs.
SILICA_SQUALL|Silica Dust Squall|0|3|2.5|0.15|-0.22|8|0|Grit clouds hull scans.
MAG_WHORL|Magnetospheric Whorl|0|4|5.0|0.28|-0.18|5|4|Flux scrambles compass.
SLAG_WAKE|Micrometeor Slag Wake|0|4|2.0|0.1|-0.05|14|0|Debris scours plating.
ECHO_MIRAGE|Refractive Signal Mirage|0|2|1.5|0.08|-0.3|0|0|Ghosts mask bearings.
BRASS_CYCLONE|Resonant Ring Cyclone|0|5|6.5|0.34|-0.15|12|5|Vortices reward slings.
ION_DRIFT|Static Amber Fog|0|2|2.2|0.12|-0.16|2|6|Haze bleeds cells.
PERIAPSIS_SNAP|Periapsis Gravity Snap|0|4|5.5|0.3|0.05|7|0|Well amplifies burns.
CHIME_FLARE|Harmonic Beacon Surge|0|3|2.8|0.14|-0.24|4|8|Static disrupts sweeps.
RIME_VEIL|Cryo-Plume Trail|0|3|3.8|0.2|-0.12|6|3|Jets frost thrusters.
VOID_CROSSWIND|Outer Rim Crosswind|0|5|7.0|0.32|-0.2|10|4|Shear taxes fuel.
SILT_SINK|Amber Silt Sinkhole|1|3|0|0.28|-0.05|3|9|Soft crust cuts grip.
SULFUR_VENT|Pyroclastic Sulfur Vent|1|4|0|0.12|-0.15|11|7|Geysers blister chassis.
SHALE_SLIDE|Vitreous Shale Slide|1|3|0|0.22|-0.08|9|5|Scree slides on slopes.
STATIC_DUST|Triboelectric Dust Veil|1|2|0|0.1|-0.22|2|12|Grit drains drive.
FROST_HEAVE|Nitrogen Frost Heave|1|3|0|0.25|-0.1|6|8|Ice cracks on climbs.
GALE_SCOUR|Katabatic Ridge Gale|1|4|0|0.32|-0.14|7|10|Headwinds fight climbs.
TAR_SEEP|Resin Tar Seep|1|2|0|0.35|0.0|1|11|Pitch clogs treads.
QUAKE_TREMOR|Tidal Crust Tremor|1|4|0|0.18|-0.12|12|6|Quakes rattle rigs.
BRINE_SPRAY|Corrosive Brine Mist|1|3|0|0.14|-0.18|8|9|Mist etches lenses.
GLASS_SHARD|Obsidian Razor Field|1|5|0|0.2|-0.06|15|7|Needles punish speed.
CHASM_FOG|Thermal Inversion Fog|1|2|0|0.12|-0.28|3|8|Haze hides slopes.
MAG_SINK|Lodestone Anomaly Bed|1|4|0|0.24|-0.2|5|14|Iron strata drain cells.`.trim();

  return table.split(/\r?\n/).map((line, id) => {
    const [code, name, domIdx, sev, fp, dm, sm, hd, cd, summary] = line.split('|');
    return {
      id, code, name, domain: DOMS[Number(domIdx)], severity: Number(sev),
      fuelPenalty: Number(fp), dragMod: Number(dm), scanMod: Number(sm),
      hullDamage: Number(hd), chargeDrain: Number(cd), summary,
    };
  });
}
