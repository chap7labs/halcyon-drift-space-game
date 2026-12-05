/**
 * discoveryCatalog.js — 96 Mechanical Discovery Archetypes & 12 Multi-Stage Wonders
 * Primary exports at top; tabular discovery & wonder specs below.
 */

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
0,0;Amber Hydrazine Pocket|12|90|Vapor cache.;Sunken Tanker Manifold|16|110|Chilled tank.;Vesper Cryo-Condenser|14|105|Cryo vent.;Caldera Gas Siphon|18|125|Plume fuel.;Brass Barge Reserve|15|115|Salvage drums.;Solar Brine Separator|11|95|Frost split.;Aureate Well Skimmer|20|140|Gas scoop.;Cinder Kiln Precipitate|13|100|Smelted gas.;Tidewell Vapor Cistern|17|120|Impulse cell.;Helix Feed Injector|14|110|Exhaust trap.;Orichalcum Catalyst Core|22|155|Hydrolysis.;Outer Rim Ice Boiler|19|135|Ice cache.
1,1;Astrolabe Return Almanac|18|120|Trims return.;Vernier Ephemeris Plate|22|135|Low-delta arc.;Inward Drift Current|15|110|Inward eddy.;Sextant Meridian Key|25|150|Home margin.;Ochre Tailwind Chart|16|115|Orbit brake.;Anchor Buoy Alignment|20|130|Single burn.;Cairn Parallax Table|14|105|Inbound fix.;Halcyon Return Vector|28|165|Return cut.;Tidehook Braking Arc|19|125|Sheds speed.;Choir Periapsis Ledger|24|145|Capture log.;Gimble Counterweight Map|17|120|Inner pull.;Crown Horizon Shortcut|30|180|Rim shortcut.
2,2;Ring 4 Beacon Cipher|4|130|Ring 4 key.;Ring 5 Choir Key|5|150|Ring 5 lane.;Ring 6 Abyssal Gate|6|175|Rim clear.;Ring 7 Spire Almanac|7|205|Ring 7 lane.;Ring 8 Crown Key|8|240|Crown Void.;Sunken Relay Array|5|145|Mid-belt tap.;Beryl Signal Prism|6|170|Cuts dust.;Pelagic Transit Pass|4|125|Outer pass.;Chime Harmonic Lock|7|200|Spire docks.;Nocturne Transponder|8|235|Crown marks.;Ambergris Relay Spur|6|165|Rim bridge.
3,3;Vespera Periapsis Arc|26|150|Giant whip.;Double-Well Whip Table|22|135|Dual flyby.;Corona Tangential Cut|20|130|Ring shear.;Eddy Assist Ephemeris|18|120|Tidal boost.;Lagrange Pivot Curve|24|145|Dual-ring arc.;Tidebell Swing Bearing|25|155|Flyby sight.;Sable Moon Kick Vector|19|125|Debris bend.;Aureate Gravity Spur|21|135|Belt 4 kick.;Umbral Giant Flyby|30|180|Void sling.;Helix Flyby Sight|23|140|Safe periapsis.;Ochre Sovereign Whip|28|170|Crown hop.
4,4;Brass Interferometer|25|115|Wide cone.;Quartz Spectro-Lens|30|130|Haze scan.;Choir Acoustic Mirror|28|125|Finds vaults.;Gilded Radar Dish|22|110|Dim ping.;Mica Polarimeter|24|118|Ghost filter.;Aether Dish Amplifier|35|150|Far wonders.;Jade Prism Array|26|122|Hazard sight.;Chronicle Signal Tap|32|140|Buoy archive.;Rime Lidar Spire|27|128|Slope map.;Sextant Bore Sight|20|105|Flyby lock.;Zenith Dish Calibration|36|160|Crown reveal.
5,5;Ceramic Heat Tile Cache|18|100|Hull patch.;Orichalcum Rib Splint|24|120|Keel brace.;Resin Weld Foam|16|95|Seam seal.;Basalt Armor Shroud|22|115|Slag shield.;Riveted Bulkhead Salvage|20|110|Bulkhead fix.;Vitreous Seam Patch|15|90|Fairing fuse.;Copper Honeycomb Strut|26|130|Strut brace.;Ivory Shale Laminate|19|108|Brine coat.;Sunken Drydock Clamp|28|140|Gear clamp.;Crown Titanium Sheath|32|155|Outer hull.
3,6;Gyroscopic Brass Wheel|18|115|Shear aim.;Magnetic Eddy Fin|22|130|Flux counter.;Silt-Vane Stabilizer|16|105|Skim damp.;Mercury Ring Damper|25|145|Steady sling.;Lodestone Trim Coil|20|125|Iron trim.;Tidal Balance Gimbal|24|140|Giant arc.;Aureate Vernier Nozzle|17|110|Dock trim.;Cymatic Ballast Fin|21|130|Choir run.;Pendulum Trim Weight|28|160|Crosswind.
6,7;Sulfur Salt Cell|20|100|Rover range.;Amber Solar Foil|18|95|Solar foil.;Piezo Shale Dynamo|24|118|Shock charge.;Geothermal Probe Pack|26|125|Strata heat.;Beryl Capacitor Bank|22|112|Climb buffer.;Cryo-Brine Electrolyte|25|120|Cold cell.;Obsidian Flywheel Pack|28|135|Descent load.;Resonant Coil Charger|30|145|Drill charge.;Copper Tread Inductor|19|105|Silt drive.;Halcyon Micro-Reactor|35|165|Rift core.
7,8;Astrolabe Ring Fragment|1|160|Star marks.;Choir Tuning Fork|1|165|Ring 5 bell.;Corona Prism Shard|1|170|Flare arc.;Obsidian Pendulum Bob|1|175|Tidal beat.;Cinder-Glass Dial|1|160|Orbit dial.;Aurelian Needle Bearing|1|170|Spire pointer.;Beryl Echo Tablet|1|180|Three fixes.;Brass Meridian Key|1|175|Vault seal.;Tidewell Escapement|1|185|Well gear.;Crown Relay Cipher|1|195|Crown seal.`.trim();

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
