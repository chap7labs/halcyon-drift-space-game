/**
 * surfaceBiomes.js — 48 Planetary Surface Biomes & Layered Rover Strata Palettes
 * Primary exports sit at the top; curated biome specs and builder sit below.
 */

export const SURFACE_BIOMES = buildSurfaceBiomes();

export function getSurfaceBiome(biomeId) {
  const idx = Math.abs(Math.trunc(Number(biomeId) || 0)) % SURFACE_BIOMES.length;
  return SURFACE_BIOMES[idx];
}

function buildSurfaceBiomes() {
  // Columns: name|skyTop,skyHorizon,farRidge,midRidge,ground,strataGlow|rough|grav|hazId|mineral|slope|yield
  const table = `
Ember Pumice Flats|2c130d,a64d28,5c2618,7d3420,411c13,ff9e4a|0.34|0.72|12|Slag Amber|1.08|1.0
Caldera Glass Shelf|221012,c0622d,54261c,743625,341814,ffb65c|0.56|0.88|13|Vitreous Sulfur|1.24|1.2
Saffron Dune Basin|2e1a0c,d48d3a,7c4c1f,a16629,563315,ffd275|0.28|0.65|15|Saffron Mica|1.05|1.05
Kiln Ash Terraces|1f1210,8f442a,4d261c,693527,2f1914,f28749|0.48|0.82|14|Cinder Quartz|1.18|1.15
Brass Oxide Badlands|24170c,ba742e,653e1b,875425,442812,f7b955|0.52|0.78|17|Orichalcum Dust|1.21|1.18
Cinder Basalt Gorge|171114,7a3b2b,3b201e,522c28,241414,e87846|0.72|0.96|21|Obsidian Shard|1.36|1.35
Ivory Chalk Escarpment|1a2029,b5a88d,5c584e,807968,3c3931,ffe8b8|0.44|0.74|14|Calcite Pearl|1.15|1.12
Pyre Sulfur Fumaroles|29110d,cf5c24,692916,8d3a1f,3d190f,ffaa3b|0.64|0.9|13|Brimstone Prill|1.29|1.28
Ochre Silt Drybed|26180d,c47c37,6a411f,8b572a,452b16,ffc66b|0.25|0.68|12|Resin Ambergris|1.04|1.08
Obsidian Needle Karst|121016,693c47,32222c,48313d,1f161c,eb8866|0.82|1.04|21|Vesper Glass|1.44|1.45
Copper Salt Pan|1e1c14,b88346,5e4527,7f5e36,3e2d1a,7fe0c8|0.22|0.62|20|Verdigris Salt|1.02|1.1
Hearthstone Steppe|241812,a85f33,5a321e,79452a,3a2116,f5a95e|0.4|0.76|19|Ferrous Nodules|1.12|1.15
Aureate Brine Marsh|1a1e18,a68b44,4d4425,6b5f34,312c19,f2d06b|0.3|0.7|18|Aureate Pitch|1.14|1.22
Slag Crag Ridge|181316,834a39,3f2723,593730,271816,e08955|0.68|0.94|23|Magnetite Ore|1.33|1.3
Tallow Resin Dunes|2b1c0e,ce8f3e,6f4b23,946530,4a3218,ffd87a|0.32|0.64|18|Fossil Amber|1.09|1.16
Mica Mirror Shelf|181e28,98a6b3,49535e,677482,2d343d,d8f0ff|0.38|0.72|15|Specular Mica|1.11|1.14
Sunward Ferric Shelf|2a130b,d9692b,733118,994322,471e10,ffb347|0.46|0.86|23|Solar Hematite|1.2|1.25
Jade Atoll Lagoon|0f2224,4da192,1d4d49,2b6e67,13312f,7ef7d4|0.26|0.58|20|Beryl Brine|1.05|1.18
Aurelia Coral Shelf|192229,779e8d,334d47,486b63,20312e,9ff0cb|0.36|0.66|22|Sea-Glass Gem|1.1|1.2
Tidewell Limestone|141e26,6c98a3,2f4954,426675,1d2d35,8ae6e2|0.49|0.77|19|Tidal Calcite|1.19|1.22
Sable Cinder Slope|141115,70443d,362323,4d3231,211617,e68c60|0.62|0.91|14|Charred Garnet|1.31|1.28
Gilded Vernier Mesa|231910,bf883b,614621,825f2d,3f2e16,ffd26e|0.5|0.8|17|Brass Pyrite|1.22|1.24
Beryl Crystal Sink|0e201f,429682,1b473e,286659,112c27,6ef5be|0.58|0.75|12|Prismatic Beryl|1.26|1.32
Alabaster Frost Quay|17222e,9cb8cc,445869,5e798f,283642,ccf2ff|0.41|0.68|16|Cryo-Gypsum|1.16|1.18
Cinnabar Ridgeway|281212,bd4c33,61251d,823328,381512,ff8b66|0.66|0.89|13|Raw Cinnabar|1.28|1.3
Ochre Cloud Shelf|291a0f,cc833b,6b4320,8f5a2c,452b16,ffbf66|0.35|0.74|15|Amber Barite|1.12|1.2
Silt Basin Flats|1e1b14,9c8b68,4d4637,695f4b,302c22,e6d2a1|0.2|0.6|12|Silt Opal|1.03|1.1
Flint Narrows Canyon|16151a,7d695e,3c3431,544844,241f1e,f0aa78|0.74|0.95|21|Banded Flint|1.38|1.34
Jade Sounding Reef|0c1f21,3b8c84,174240,225e5b,0f2928,67ebd2|0.45|0.71|20|Nephrite Core|1.17|1.26
Lantern Ice Fjord|131f2b,7fa7bd,334d5e,476a80,1e2f3b,9ee8ff|0.61|0.73|16|Clathrate Ice|1.25|1.27
Ambergris Step|231911,c78a44,634424,855c31,402c18,ffd07d|0.42|0.79|18|Ambergris Wax|1.15|1.25
Verdigris Tidal Flat|11211e,569c87,234a40,316658,162e28,8af2c9|0.29|0.64|20|Malachite Vein|1.07|1.2
Calcite Stairway|1b2126,adb4b0,505756,6f7876,333837,fff2cf|0.54|0.81|14|Spar Crystal|1.23|1.26
Orichalcum Veinwall|24170d,bf7a2e,613c18,855322,3d2510,ffc459|0.7|0.98|23|Orichalcum Ore|1.35|1.4
Rivet Basalt Crags|151317,754d42,382623,4f3632,221716,e39062|0.76|0.93|19|Iron Basalt|1.4|1.32
Bellwether Chalk|1c2229,b8b29c,59584f,7a786b,383730,ffecc4|0.37|0.75|22|Fossil Chalk|1.13|1.18
Shale Bastion Ridge|18191e,857c75,403c3b,595452,262424,f2ba83|0.65|0.92|14|Graphite Shale|1.32|1.33
Malachite Karst|0d1e1b,418f76,1a4237,265e4e,112922,6ff0bd|0.59|0.78|17|Emerald Malachite|1.27|1.34
Corona Dust Steppe|29170d,d17830,6e3d1a,945324,452611,ffba52|0.33|0.72|15|Corona Silica|1.1|1.24
Quartz Lantern Spire|16212b,9cb5c4,435561,5e7685,27323b,d9f6ff|0.71|0.84|16|Smoky Quartz|1.34|1.36
Halcyon Salt Basin|131f21,5ea69b,274f4a,366e67,183330,96fae6|0.24|0.61|20|Halcyon Halite|1.06|1.22
Harmonic Slate Shelf|141b24,5c8c8f,264147,365b63,18282e,82e8de|0.47|0.83|19|Piezo Slate|1.2|1.3
Canticle Ice Ridge|141e2c,82acc9,344c61,496a85,1d2c38,adebff|0.69|0.79|16|Resonant Ice|1.3|1.35
Ochre Trench Floor|22150c,ab662a,573316,75461e,36200e,ffaf54|0.78|1.02|17|Deep Ochre|1.42|1.42
Beryl Rift Floor|0a1c1a,357d6e,153b34,1f544a,0c2420,5ee8b7|0.8|0.99|22|Abyssal Beryl|1.45|1.46
Frost Crown Glacier|111c29,779eb8,2f4557,426078,1a2733,9ce6ff|0.63|0.85|16|Crown Nitrogen|1.29|1.38
Umbral Obsidian Moor|100f14,5e434d,2b2026,3d2e36,191317,e0856c|0.84|1.08|21|Void Glass|1.48|1.5
Halcyon Crown Summit|1e1912,c79750,614a29,856538,3c2e19,ffe18f|0.55|0.9|17|Crown Aurum|1.28|1.55`.trim();

  return table.split(/\r?\n/).map((line, id) => {
    const [name, pal, r, g, hz, mineralName, sl, yld] = line.split('|');
    const c = pal.split(',').map((h) => `#${h}`);
    return { id, name, skyTop: c[0], skyHorizon: c[1], farRidgeColor: c[2], midRidgeColor: c[3], groundColor: c[4], strataGlow: c[5], ridgeRoughness: +r, gravity: +g, hazardId: +hz, mineralName, returnSlopeFactor: +sl, yieldBonus: +yld };
  });
}
