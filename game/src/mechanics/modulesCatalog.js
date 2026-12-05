// modulesCatalog.js — 24 Ship & Surface Rover Modules

export const MODULES_CATALOG = buildModulesCatalog();

export function computeModuleBonuses(equippedIds = []) {
  const bonuses = { thrustEff: 0, fuelCap: 0, homeDiscount: 0, scanRadius: 0, driftControl: 0, hullMax: 0, roverChargeCap: 0, drillSpeed: 0, slopeTorque: 0, yieldMult: 0 };
  const raw = Array.isArray(equippedIds) ? equippedIds : (equippedIds?.equippedModuleIds || equippedIds?.equippedModules || equippedIds || []);
  const active = new Set(Array.isArray(raw) ? raw : Array.from(raw));
  for (const mod of MODULES_CATALOG) {
    if (active.has(mod.id) && Object.prototype.hasOwnProperty.call(bonuses, mod.statKey)) {
      bonuses[mod.statKey] = Math.round((bonuses[mod.statKey] + mod.statValue) * 1000) / 1000;
    }
  }
  return bonuses;
}

function buildModulesCatalog() {
  const table = `
ship-thruster-brass|Brass Bell Injector|ship|thruster|thrustEff|0.14|+14% THRUST EFF
ship-thruster-vesper|Vespera Cryo-Nozzle|ship|thruster|thrustEff|0.22|+22% THRUST EFF
ship-tank-bladder|Amber Reserve Bladder|ship|tank|fuelCap|24|+24t FUEL CAP
ship-tank-cryo|Dewar Cryo-Tank|ship|tank|fuelCap|38|+38t FUEL CAP
ship-nav-astrolabe|Vernier Return Sight|ship|nav|homeDiscount|0.16|-16% HOME COST
ship-nav-halcyon|Halcyon Ephemeris Lock|ship|nav|homeDiscount|0.26|-26% HOME COST
ship-scan-dish|Orichalcum Sweep Dish|ship|scanner|scanRadius|0.28|+28% SCAN ARC
ship-scan-interfero|Choir Interferometer|ship|scanner|scanRadius|0.42|+42% SCAN ARC
ship-gyro-flywheel|Gilded Trim Flywheel|ship|gyro|driftControl|0.2|DRIFT -20%
ship-gyro-mercury|Mercury Damper Torus|ship|gyro|driftControl|0.32|DRIFT -32%
ship-hull-ceramic|Kiln Ceramic Shroud|ship|hull|hullMax|25|+25 HULL MAX
ship-hull-crown|Crown Titanium Ribs|ship|hull|hullMax|40|+40 HULL MAX
rover-cell-sulfur|Sulfur Brine Pack|rover|cell|roverChargeCap|22|+22 ROVER CELL
rover-cell-isotope|Amber Isotope Cell|rover|cell|roverChargeCap|36|+36 ROVER CELL
rover-drill-diamond|Beryl Core Auger|rover|drill|drillSpeed|0.24|+24% DRILL SPEED
rover-drill-sonic|Resonant Sonic Bore|rover|drill|drillSpeed|0.38|+38% DRILL SPEED
rover-tread-cleat|Caldera Cleat Treads|rover|traction|slopeTorque|0.22|+22% CLIMB TORQUE
rover-tread-artic|Six-Link Cliff Bogie|rover|traction|slopeTorque|0.35|+35% CLIMB TORQUE
rover-cargo-sieve|Silt Centrifuge Bin|rover|cargo|yieldMult|0.2|+20% SAMPLE YIELD
rover-cargo-vault|Pressurized Ore Rack|rover|cargo|yieldMult|0.34|+34% SAMPLE YIELD
rover-gyro-skid|Low-G Ballast Skid|rover|traction|driftControl|0.16|SLIDE -16%
rover-scan-gpr|Strata Echo Probe|rover|scanner|scanRadius|0.22|+22% CORE DETECT
rover-hull-cage|Basalt Roll Cage|rover|hull|hullMax|20|+20 CHASSIS ARMOR
rover-cell-regen|Slope Regen Alternator|rover|cell|roverChargeCap|28|+28 REGEN CELL`.trim();

  return table.split(/\r?\n/).map((line) => {
    const [id, name, platform, slot, statKey, statValue, tag] = line.split('|');
    return { id, name, platform, slot, statKey, statValue: Number(statValue), tag };
  });
}
