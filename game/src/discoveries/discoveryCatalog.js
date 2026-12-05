// discoveryCatalog.js — 96 Mechanical Discovery Archetypes & 12 Multi-Stage Wonders

export const DISCOVERY_ARCHETYPES = buildDiscoveryArchetypes();

export const WONDERS_CATALOG = buildWondersCatalog();

export function getDiscoveryArchetype(id) {
  return DISCOVERY_ARCHETYPES[Math.abs(Math.trunc(Number(id) || 0)) % DISCOVERY_ARCHETYPES.length];
}

export function getWonderById(id) {
  if (id === null || id === undefined) return null;
  return WONDERS_CATALOG.find((w) => w.id === Number(id)) || null;
}

function buildDiscoveryArchetypes() {
  const CATS = ['Propulsion', 'Cartography', 'Signal', 'Astrophysics', 'Telemetry', 'Metallurgy', 'Geodesy', 'Relics'];
  const FX = ['FUEL_SURGE', 'HOME_COST_CUT', 'UNLOCK_LANE', 'SLINGSHOT_CHART', 'SCAN_BOOST', 'HULL_SEAL', 'DRIFT_DAMP', 'ROVER_CELL', 'WONDER_CLUE'];

  const table = `
0,0;Amber Hydrazine Pocket|12|90|Sealed vapor holds fuel.;Sunken Tanker Manifold|16|110|Cold manifold holds gas.;Vesper Cryo-Condenser|14|105|Cryo vent traps vapors.;Caldera Gas Siphon|18|125|Plume siphon fills hull.;Brass Barge Reserve|15|115|Salvage drums yield gas.;Solar Brine Separator|11|95|Solar cell splits brine.;Aureate Well Skimmer|20|140|Skimmer scoops rich gas.;Cinder Kiln Precipitate|13|100|Smelted gas feeds tanks.;Tidewell Vapor Cistern|17|120|Cistern holds pure fuel.;Helix Feed Injector|14|110|Trap feeds main drive.;Orichalcum Catalyst Core|22|155|Catalyst cracks rim ice.;Outer Rim Ice Boiler|19|135|Boiler melts outer ice.
1,1;Astrolabe Return Almanac|18|120|Tables trim return arc.;Vernier Ephemeris Plate|22|135|Plate plots frugal arcs.;Inward Drift Current|15|110|Eddy pulls ship inward.;Sextant Meridian Key|25|150|Sight trims home margin.;Ochre Tailwind Chart|16|115|Tailwind brakes orbit.;Anchor Buoy Alignment|20|130|Buoys align single burn.;Cairn Parallax Table|14|105|Parallax locks home fix.;Halcyon Return Vector|28|165|Vector cuts return cost.;Tidehook Braking Arc|19|125|Arc sheds drift speed.;Choir Periapsis Ledger|24|145|Ledger logs capture arc.;Gimble Counterweight Map|17|120|Map rides inner gravity.;Crown Horizon Shortcut|30|180|Chart cuts outer return.
2,2;Ring 4 Beacon Cipher|4|130|Cipher opens Ring 4 bay.;Ring 5 Choir Key|5|150|Key opens Ring 5 lanes.;Ring 6 Abyssal Gate|6|175|Gate clears Ring 6 path.;Ring 7 Spire Almanac|7|205|Chart opens Ring 7 lane.;Ring 8 Crown Key|8|240|Key unlocks Crown Void.;Sunken Relay Array|5|145|Array taps mid-belt way.;Beryl Signal Prism|6|170|Prism cuts dense dust.;Pelagic Transit Pass|4|125|Pass clears outer lanes.;Chime Harmonic Lock|7|200|Lock opens spire docks.;Nocturne Transponder|8|235|Beacon marks crown way.;Ambergris Relay Spur|6|165|Spur bridges rim lanes.
3,3;Vespera Periapsis Arc|26|150|Arc bends by giant well.;Double-Well Whip Table|22|135|Table chains dual flyby.;Corona Tangential Cut|20|130|Tangent cuts ring shear.;Eddy Assist Ephemeris|18|120|Tidal whip boosts arc.;Lagrange Pivot Curve|24|145|Curve links twin orbits.;Tidebell Swing Bearing|25|155|Bearing aims flyby arc.;Sable Moon Kick Vector|19|125|Moon wake kicks outward.;Aureate Gravity Spur|21|135|Belt 4 pull slings ship.;Umbral Giant Flyby|30|180|Dark giant flings craft.;Helix Flyby Sight|23|140|Sight clears safe pass.;Ochre Sovereign Whip|28|170|Well flings crown hop.
4,4;Brass Interferometer|25|115|Optics widen ping arc.;Quartz Spectro-Lens|30|130|Lens pierces ring haze.;Choir Acoustic Mirror|28|125|Mirror hears deep vault.;Gilded Radar Dish|22|110|Dish pings dim outposts.;Mica Polarimeter|24|118|Filter drops ghost echo.;Aether Dish Amplifier|35|150|Array locks far wonders.;Jade Prism Array|26|122|Prism spots orbit risks.;Chronicle Signal Tap|32|140|Tap decodes buoy logs.;Rime Lidar Spire|27|128|Lidar maps canyon rims.;Sextant Bore Sight|20|105|Sight holds flyby lock.;Zenith Dish Calibration|36|160|Brass sextant resonance locks three distant ring corridors in phase.
5,5;Ceramic Heat Tile Cache|18|100|Tiles patch burnt armor.;Orichalcum Rib Splint|24|120|Splint braces keel rib.;Resin Weld Foam|16|95|Foam seals cracked hull.;Basalt Armor Shroud|22|115|Shroud deflects debris.;Riveted Bulkhead Salvage|20|110|Plates shore bulkheads.;Vitreous Seam Patch|15|90|Glass seals bow seams.;Copper Honeycomb Strut|26|130|Strut braces twin hulls.;Ivory Shale Laminate|19|108|Laminate resists brine.;Sunken Drydock Clamp|28|140|Clamp locks lander gear.;Crown Titanium Sheath|32|155|Armor guards outer hull.
3,6;Gyroscopic Brass Wheel|18|115|Wheel steadies hull yaw.;Magnetic Eddy Fin|22|130|Fin counters flux drift.;Silt-Vane Stabilizer|16|105|Vanes damp skim drift.;Mercury Ring Damper|25|145|Damper calms tight arc.;Lodestone Trim Coil|20|125|Coil trims iron tug yaw.;Tidal Balance Gimbal|24|140|Gimbal holds giant aim.;Aureate Vernier Nozzle|17|110|Nozzle trims dock drift.;Cymatic Ballast Fin|21|130|Fin steadies choir run.;Pendulum Trim Weight|28|160|Weight calms crosswind.
6,7;Sulfur Salt Cell|20|100|Cell extends rover run.;Amber Solar Foil|18|95|Foil charges rover pack.;Piezo Shale Dynamo|24|118|Dynamo harvests shock.;Geothermal Probe Pack|26|125|Probe taps strata heat.;Beryl Capacitor Bank|22|112|Bank aids steep climbs.;Cryo-Brine Electrolyte|25|120|Cold cell holds charge.;Obsidian Flywheel Pack|28|135|Flywheel stores descent.;Resonant Coil Charger|30|145|Coils power rock drills.;Copper Tread Inductor|19|105|Treads harvest silt amp.;Halcyon Micro-Reactor|35|165|Core powers deep rifts.
7,8;Astrolabe Ring Fragment|1|160|Fragment holds star fix.;Choir Tuning Fork|1|165|Fork rings Ring 5 tone.;Corona Prism Shard|1|170|Shard bends flare arcs.;Obsidian Pendulum Bob|1|175|Bob keeps tidal rhythm.;Cinder-Glass Dial|1|160|Dial marks old orbits.;Aurelian Needle Bearing|1|170|Needle points to spire.;Beryl Echo Tablet|1|180|Tablet logs three fixes.;Brass Meridian Key|1|175|Key unseals vault gear.;Tidewell Escapement|1|185|Gear times well surges.;Crown Relay Cipher|1|195|Cipher seals crown lock.`.trim();

  const out = [];
  for (const line of table.split(/\r?\n/)) {
    const [hdr, ...items] = line.split(';');
    const [cIdx, fIdx] = hdr.split(',').map(Number);
    for (const item of items) {
      const [name, val, score, note] = item.split('|');
      const v = Number(val);
      out.push({ id: out.length, name, category: CATS[cIdx], effectType: FX[fIdx], effectValue: v, nextMoveTag: tagOf(FX[fIdx], v), baseScore: Number(score), note });
    }
  }
  return out;
}

function tagOf(t, v) {
  return { FUEL_SURGE: `+${v}t FUEL`, HOME_COST_CUT: `-${v}% HOME COST`, UNLOCK_LANE: `OPENED RING ${v} LANE`, SLINGSHOT_CHART: `SLINGSHOT +${v}%`, SCAN_BOOST: `+${v}% SCAN ARC`, HULL_SEAL: `HULL SEAL +${v}`, DRIFT_DAMP: `DRIFT DAMP -${v}%`, ROVER_CELL: `+${v}% ROVER CELL`, WONDER_CLUE: 'WONDER STAGE +1' }[t] || `+${v}`;
}

function buildWondersCatalog() {
  const table = `
The Halcyon Astrolabe|Caldera Meridian Notch,Vespera-IV Ring Sighting,Halcyon Gate Alignment|halcyon_astrolabe|1-4-7|520|HOME COST -35%|Brass astrolabe spanning inner, giant, and spire orbits.
Sunken Amber Choir|Tidewell Acoustic Well,Harmonic Reach Chorus,Void Choir-VIII Echo|sunken_amber_choir|2-5-8|560|+28t FUEL CORE|Resonant chambers echoing three-octave chords into deep void.
Twin-Helix Corona Vault|Brass Sundial Lens,Ambergris Gate Seal,Ochre Trench Key|twin_helix_vault|1-3-6|480|SLINGSHOT +30%|Concentrators preserving ancient orbital transfer tables.
Obsidian Tidal Pendulum|Beryl Vault Pivot,Corona Drift Counterweight,Gilded Aureole Fulcrum|obsidian_pendulum|2-4-7|510|DRIFT DAMP -35%|Gravity plummet synced to giant periapsis cycles.
Cinder-Glass Orrery|Calcite Step Gear,Resonance Reef Ring,Cinder Terminus Axle|cinder_glass_orrery|3-5-8|540|SCAN ARC +45%|Vitrified clockwork charting mass wells across the Reach.
Aurelian Compass Spire|Hearthstone Bearing,Canticle Spire Needle,Aurelian Reach Crown|aurelian_compass|1-5-7|500|ROVER CELL +40%|Lodestone spires guiding rovers over steep strata.
Beryl Resonance Monolith|Cinnabar Reach Slab,Beryl Rift Chamber,Beryl Ultima Keystone|beryl_monolith|2-6-8|580|RING 8 CORRIDOR|Green pillars relaying clear signals to the crown.
Brass Meridian Arch|Tarnished Aureole Span,Ambergris Deep Pier,Redoubt-VI Keystone|brass_meridian_arch|3-4-6|470|HULL SEAL +40|Orbital girders shielding craft from ring debris.
Sable Tidewell Chronometer|Aureate Well Drum,Halcyon Lock Spring,Sable Terminus Dial|sable_chronometer|1-4-8|590|YIELD MULT +25%|Three-ring timepiece predicting surge windows and veins.
Copper-Vein Lantern Core|Ochre Spindle Filament,Shale Bastion Mirror,Copper Crown-7 Beacon|copper_lantern_core|2-3-7|490|HOME COST -25%|Heated copper beacons marking dark-moon flats.
Ivory Sextant Crucible|Pyre Meridians Arc,Chalk Abyss Prism,Ivory Crucible Lens|ivory_sextant|4-6-8|600|+30t FUEL SURGE|Mineral optics distilling propellant in rim cold.
Vesper Crown Relay|Sable Organ Reed,Vespera Deep Dish,Vesper Aureole Transponder|vesper_crown_relay|5-6-7|550|ALL RINGS REVEAL|Tri-orbital relay linking outer beacons into one atlas.`.trim();

  return table.split(/\r?\n/).map((line, id) => {
    const [name, stStr, phenomenonKey, ringTier, bonusScore, rewardTag, lore] = line.split('|');
    return { id, name, stages: stStr.split(','), phenomenonKey, ringTier, bonusScore: Number(bonusScore), rewardTag, lore };
  });
}
