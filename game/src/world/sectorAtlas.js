/**
 * sectorAtlas.js — Amber Reach 8-Ring Orbital Cartography (144 Sector Sites)
 * Primary exports at top; tabular ring specs and builders below.
 */

export const RING_CONFIGS = [
  { ring: 1, name: 'Inner Ember Shelf', orbitalRadius: 180, yieldMultiplier: 1.0, homeCostFactor: 0.45, accentColor: '#f3a953' },
  { ring: 2, name: 'Astrolabe Drift', orbitalRadius: 350, yieldMultiplier: 1.4, homeCostFactor: 0.72, accentColor: '#e6c36c' },
  { ring: 3, name: 'Sunken Brass Belt', orbitalRadius: 530, yieldMultiplier: 1.9, homeCostFactor: 1.0, accentColor: '#d99043' },
  { ring: 4, name: 'Amber Giant Reach', orbitalRadius: 720, yieldMultiplier: 2.5, homeCostFactor: 1.35, accentColor: '#e07a3c' },
  { ring: 5, name: 'Resonant Choir Orbit', orbitalRadius: 920, yieldMultiplier: 3.3, homeCostFactor: 1.75, accentColor: '#6ec5b8' },
  { ring: 6, name: 'Ochre Abyssal Rim', orbitalRadius: 1130, yieldMultiplier: 4.2, homeCostFactor: 2.25, accentColor: '#c97b63' },
  { ring: 7, name: 'Halcyon Spire Halo', orbitalRadius: 1350, yieldMultiplier: 5.1, homeCostFactor: 2.8, accentColor: '#9db7d8' },
  { ring: 8, name: 'Outer Crown Void', orbitalRadius: 1580, yieldMultiplier: 6.0, homeCostFactor: 3.4, accentColor: '#d7c89e' },
];

export const SECTOR_SITES = buildSectorSites();

export function buildAmberReachSector(seed = 7701) {
  let state = (seed >>> 0) || 1;
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return SECTOR_SITES.map((site) => {
    const rad = (site.angleDeg * Math.PI) / 180 + (nextRand() - 0.5) * 0.004;
    const hero = site.name === 'Vespera-IV';
    return {
      ...site,
      x: hero ? site.x : Math.round(Math.cos(rad) * site.orbitalRadius * 10) / 10,
      y: hero ? site.y : Math.round(Math.sin(rad) * site.orbitalRadius * 10) / 10,
      scanned: false, decision: null, relayed: false, hauled: false, landed: false, revealed: site.initialRevealed,
    };
  });
}

function buildSectorSites() {
  const KINDS = ['gas_giant', 'terrestrial', 'ice_spire', 'cinder_moon', 'beacon_hulk', 'nebula_reef'];
  const PALETTES = ['ochre_giant', 'jade_atoll', 'ivory_shale', 'copper_dune', 'obsidian_shard', 'amber_haze'];
  // Columns: name,angleDeg,kindIdx,ringsFlag,wonderIdOrNeg1,mass,visualRadius,palIdx,revealedFlag,radiusOffset
  const table = `
Ember Cairn,10,3,0,-1,1.1,14,3,1,-8|Caldera-9,30,1,0,0,1.6,18,3,1,6|Brimstone Shoal,50,5,0,-1,0.8,15,5,1,-4
Saffron Kiln,70,3,0,-1,1.2,14,0,1,10|Brass Sundial,90,4,0,2,1.0,15,5,1,-6|Cinder Vale,110,1,0,-1,1.5,17,3,1,4
Pumice Atoll,130,3,0,-1,1.1,13,2,1,8|Pyre Shoal,150,5,0,-1,0.9,16,5,1,-10|Hearthstone-II,170,1,0,5,1.7,18,3,1,2
Kiln Watch,190,4,0,-1,0.9,14,4,1,-5|Smelter Drift,210,3,0,-1,1.2,14,3,1,9|Ochre Latch,230,1,0,-1,1.5,17,0,1,-7
Aureate Well,250,0,1,8,2.4,24,0,1,12|Slag Lantern,270,3,0,-1,1.0,13,4,1,-4|Tallow Verge,290,5,0,-1,0.8,15,5,1,7
Copper Astrolabe,310,4,0,-1,1.1,15,3,1,-9|Mica Shelf,330,1,0,-1,1.4,16,2,1,5|Sunward Sill,350,3,0,-1,1.1,14,5,1,0
Aurelia Reef,12,5,0,-1,1.0,17,5,1,-12|Tidewell-VII,32,1,0,1,1.9,20,1,1,10|Sable Cairn,52,3,0,-1,1.3,15,4,1,-6
Gilded Vernier,72,4,0,-1,1.1,16,5,1,14|Beryl Vault,92,1,0,3,2.0,21,1,1,-8|Alabaster Quay,112,2,0,-1,1.4,16,2,1,6
Mariner Shoal,132,5,0,-1,0.9,18,5,1,-14|Cinnabar Reach,152,1,0,6,1.8,19,3,1,12|Vespera Minor,172,0,1,-1,3.1,29,0,1,-4
Brass Mooring,192,4,0,-1,1.0,15,3,1,8|Topaz Drift,212,5,0,-1,0.9,17,5,1,-10|Ochre Spindle,232,2,0,9,1.5,17,0,1,15
Silt Basin,252,1,0,-1,1.7,18,2,1,-8|Flint Narrows,272,3,0,-1,1.2,15,4,1,5|Loom Beacon,292,4,0,-1,1.1,15,5,0,-11
Jade Sounding,312,1,0,-1,1.9,20,1,1,9|Helix Anchorage,332,0,0,-1,2.8,26,3,0,-5|Lantern Fjord,352,2,0,-1,1.4,16,2,1,11
Chronicle Buoy,8,4,0,-1,1.2,16,3,1,-12|Ambergris Gate,22,1,0,2,2.1,21,5,1,8|Brass Shoal,34,3,0,-1,1.4,16,3,1,-10
Sunken Quadrant,48,4,0,-1,1.3,17,0,1,14|Verdigris Reef,60,5,0,-1,1.0,19,1,1,-6|Calcite Step,80,2,0,4,1.6,18,2,1,12
Orichalcum Node,102,1,0,-1,2.0,20,3,1,-15|Rivet Spire,124,3,0,-1,1.3,15,4,1,6|Tarnished Aureole,146,0,1,7,3.4,31,0,1,-9
Bellwether-III,168,1,0,-1,1.9,19,2,0,11|Gimble Weir,190,4,0,-1,1.1,16,5,1,-8|Saffron Eddy,212,5,0,-1,1.1,18,5,1,16
Shale Bastion,234,1,0,9,2.2,21,2,1,-12|Cinder Anchor,256,3,0,-1,1.4,16,4,0,7|Sextant Drift,278,4,0,-1,1.2,16,3,1,-14
Malachite Shelf,300,1,0,-1,2.0,20,1,0,10|Foundry Wake,322,5,0,-1,1.0,18,5,1,-5|Ochre Latch-IX,344,2,0,-1,1.5,17,0,0,13
Pelagic Gate,10,4,0,-1,1.3,17,5,1,-14|Gossamer Shoal,24,5,0,-1,1.2,20,5,1,12|Vespera-IV,38,0,1,0,5.2,56,0,1,0
Vespera Sheath,52,3,0,-1,1.5,17,3,1,-18|Corona Drift,64,1,0,3,2.3,22,0,1,16|Tidehook Relay,84,4,0,-1,1.2,16,1,1,-10
Sable Escarpment,105,1,0,-1,2.2,21,4,1,14|Ambergris Deep,126,0,1,7,4.1,38,0,0,-12|Quartz Lantern,148,2,0,-1,1.7,18,2,1,18
Basalt Crown,170,3,0,-1,1.6,17,4,0,-15|Halcyon Lock,192,1,0,8,2.4,22,1,1,9|Copper Lee,214,5,0,-1,1.1,19,3,0,-11
Orrery Bastion,236,4,0,-1,1.3,17,5,1,15|Siltglass Atoll,258,1,0,-1,2.1,21,2,0,-16|Pyre Meridians,280,0,0,10,3.8,34,3,1,12
Chalk Citadel,302,2,0,-1,1.6,18,2,0,-8|Emberline Buoy,324,4,0,-1,1.2,16,0,1,10|Beryl Eddies,346,5,0,-1,1.1,19,1,0,-14
Choir Threshold,10,5,0,-1,1.2,20,1,0,14|Tuning Spire,26,2,0,-1,1.8,19,2,1,-12|Harmonic Reach,40,1,0,1,2.5,23,1,1,16
Amber Choir-V,54,0,1,-1,4.3,39,0,1,-10|Resonance Reef,65,5,0,4,1.3,21,5,1,18|Silver Diapason,86,4,0,-1,1.4,17,2,0,-16
Cymatic Shelf,108,1,0,-1,2.4,22,1,0,12|Ochre Bell-V,130,3,0,-1,1.6,17,0,0,-14|Canticle Spire,152,2,0,5,1.9,20,2,0,20
Reed Horizon,174,5,0,-1,1.2,19,1,0,-18|Brass Chorale,196,4,0,-1,1.3,17,3,0,10|Tidebell Giant,218,0,1,-1,4.0,36,1,0,-12
Sable Organ,240,3,0,11,1.7,18,4,0,15|Vesper Echo,262,1,0,-1,2.3,22,0,0,-16|Beryl Cadence,284,2,0,-1,1.8,19,1,0,12
Aether Chimera,306,5,0,-1,1.2,20,5,0,-14|Quarry Chime,328,1,0,-1,2.2,21,3,0,18|Mute Beacon,350,4,0,-1,1.3,17,4,0,-10
Abyssal Marker,14,4,0,-1,1.4,17,4,0,-16|Ochre Trench,34,1,0,2,2.6,23,0,1,18|Silt Abyss,54,5,0,-1,1.3,21,5,0,-14
Gorgon Shoal,74,3,0,-1,1.7,18,4,0,12|Beryl Rift,94,1,0,6,2.5,23,1,0,-20|Cinder Abyssal,114,0,1,-1,4.5,42,3,0,16
Sable Pelagos,134,2,0,-1,1.9,20,4,0,-12|Redoubt-VI,154,4,0,7,1.5,18,3,1,14|Umber Crest,174,1,0,-1,2.4,22,0,0,-18
Mire Nebula,194,5,0,-1,1.3,21,5,0,16|Chalk Abyss,214,2,0,10,2.0,20,2,0,-15|Obsidian Drop,234,3,0,-1,1.8,18,4,0,20
Sunken Vault-VI,254,1,0,-1,2.6,24,3,0,-14|Vespera Deep,274,0,1,11,4.7,44,0,0,12|Dune Meridian,294,1,0,-1,2.3,22,3,0,-18
Nocturne Buoy,314,4,0,-1,1.4,17,4,0,14|Rime Reef,334,2,0,-1,1.9,19,2,0,-12|Cairn of Dusk,354,3,0,-1,1.6,17,4,0,10
Halcyon Gate,16,4,0,0,1.6,19,2,1,-20|Frost Astrolabe,36,2,0,-1,2.1,21,2,0,16|Pale Spire-VII,56,1,0,-1,2.7,24,2,0,-18
Gilded Aureole,76,0,1,3,4.9,45,5,0,20|Glacier Cairn,96,2,0,-1,2.0,20,2,0,-14|Aurelian Reach,116,5,0,5,1.4,22,5,0,18
Slate Citadel,136,1,0,-1,2.5,23,4,0,-16|Copper Crown-7,156,3,0,9,1.8,19,3,0,22|Zenith Sound,176,4,0,-1,1.5,18,2,0,-12
Crystalline Lee,196,2,0,-1,2.2,21,1,0,14|Sable Monolith,216,1,0,-1,2.8,25,4,0,-20|Vesper Aureole,236,0,1,11,4.8,44,0,0,16
Jade Diadem,256,5,0,-1,1.4,22,1,0,-18|Ivory Bastion,276,2,0,-1,2.1,20,2,0,12|Ochre Watch-VII,296,4,0,-1,1.5,18,0,0,-16
Pyre Spire,316,3,0,-1,1.9,19,3,0,18|Boreal Drift,336,5,0,-1,1.3,21,2,0,-14|Glass Meridian,356,1,0,-1,2.6,23,2,0,10
Crown Threshold,8,4,0,-1,1.7,19,4,0,-20|Void Choir-VIII,28,5,0,1,1.5,23,5,0,22|Umbral Giant,48,0,1,-1,5.5,49,4,0,-18
Cinder Terminus,68,3,0,4,2.0,20,3,0,20|Outer Astrolabe,88,4,0,-1,1.6,19,2,0,-22|Beryl Ultima,108,1,0,6,3.0,26,1,0,16
Frost Crown-VIII,128,2,0,-1,2.3,22,2,0,-16|Sable Terminus,148,3,0,8,2.1,20,4,0,18|Amber Horizon-8,168,0,1,-1,5.1,47,0,0,-24
Ivory Crucible,188,2,0,10,2.4,22,2,0,14|Silent Eddy,208,5,0,-1,1.4,22,4,0,-18|Copper Frontier,228,1,0,-1,2.9,25,3,0,20
Crown Spire-8,248,2,0,-1,2.3,22,2,0,-14|Deep Anchor,268,4,0,-1,1.6,19,5,0,18|Ochre Sovereign,288,0,1,-1,5.4,48,0,0,-20
Shale Terminus,308,1,0,-1,2.8,24,2,0,16|Lantern Beyond,328,5,0,-1,1.5,23,5,0,-16|Halcyon Crown,348,1,0,-1,3.1,26,0,0,12`.trim();

  const radiusByRing = new Map(RING_CONFIGS.map((cfg) => [cfg.ring, cfg.orbitalRadius]));
  const rows = table.split(/\r?\n/).flatMap((line) => line.split('|'));
  return rows.map((row, idx) => {
    const [name, a, k, rf, w, m, vr, pIdx, rv, ro] = row.split(',');
    const angleDeg = Number(a); const ring = Math.floor(idx / 18) + 1;
    const orbitalRadius = radiusByRing.get(ring) + Number(ro);
    const rad = (angleDeg * Math.PI) / 180;
    return {
      id: `r${ring}-${String((idx % 18) + 1).padStart(2, '0')}`, name, ring, angleDeg, orbitalRadius,
      x: Math.round(Math.cos(rad) * orbitalRadius * 10) / 10, y: Math.round(Math.sin(rad) * orbitalRadius * 10) / 10,
      bodyKind: KINDS[Number(k)], hasRings: Boolean(Number(rf)), biomeId: idx % 48,
      discoveryId: idx < 96 ? idx : ((idx - 96) * 2) % 96, wonderId: Number(w) < 0 ? null : Number(w),
      mass: Number(m), visualRadius: Number(vr), paletteKey: PALETTES[Number(pIdx)], initialRevealed: Boolean(Number(rv)),
    };
  });
}
