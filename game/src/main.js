// main.js — HALCYON DRIFT Game Loop, State Lifecycle & Mode Orchestration

import { buildAmberReachSector } from './world/sectorAtlas.js';
import { computeHomeCost, anchorDiscoveryAsRelay, haulDiscoveryIntact, jettisonHeaviestCargo } from './mechanics/relayOrHaul.js';
import { maybeTriggerRadioHail, acceptRadioTrade, refuseRadioHail } from './mechanics/radioEncounter.js';
import { getDiscoveryArchetype } from './discoveries/discoveryCatalog.js';
import { clamp, createFindsLog, r1, recordFindDecision } from './discoveries/findsLog.js';
import { computeDualTrajectories, executeCourseBurn } from './navigation/orbitalRouter.js';
import { emitResonantScan, stepScanWaves, resolveScanLock } from './navigation/scanResonance.js';
import { createAlidadeShip, stepShipPhysics } from './player/shipPhysics.js';
import { startRoverExpedition, stepRoverExpedition, completeRoverExpedition } from './expedition/roverExpedition.js';
import { getSurfaceBiome } from './expedition/surfaceBiomes.js';
import { MODULES_CATALOG } from './mechanics/modulesCatalog.js';
import { evaluateHazardAtSite } from './world/hazardsData.js';
import { renderCosmosMap } from './render/cosmosRenderer.js';
import { drawThrusterAndWakeParticles, drawAlidadeVessel, drawScanWaveAndAnswer } from './render/effectsRenderer.js';
import { renderSurfaceExpedition } from './render/surfaceRenderer.js';
import { renderBridgeHud, renderSurfaceHud, hitTestBridgeHud } from './hud/bridgeHud.js';
import { renderDiscoveryModal, hitTestDiscoveryModal } from './hud/discoveryModal.js';
import { renderDebriefAtlas, hitTestDebriefAtlas } from './hud/atlasDebrief.js';
import { createSonarAudio, playScanPing, playRelayChime, playHaulTone, playThrusterPulse, playDrillHum } from './audio/sonarSynth.js';
import { bindGameControls } from './input/controls.js';

export function createExpeditionState() {
  const sites = buildAmberReachSector(7701), ship = createAlidadeShip(), findsLog = createFindsLog();
  const find = (name, idx) => sites.find((s) => s.name === name) || sites[idx];
  const rSeed = find('Brass Sundial', 4), hSeed = find('Tidewell-VII', 19), vesp = find('Vespera-IV', 56);

  rSeed.relayed = rSeed.scanned = rSeed.revealed = true; rSeed.decision = 'relay';
  recordFindDecision(findsLog, rSeed, getDiscoveryArchetype(rSeed.discoveryId), 'RELAY_SIGNAL', '-24% HOME · +3 R2 SITES', 2);
  hSeed.hauled = hSeed.scanned = hSeed.revealed = true; hSeed.decision = 'haul';
  const hA = getDiscoveryArchetype(hSeed.discoveryId);
  recordFindDecision(findsLog, hSeed, hA, 'HAUL_SAMPLE', hA.nextMoveTag || '+14t FUEL', 4);

  Object.assign(ship, { x: r1(vesp.x - 164), y: r1(vesp.y - 92), vx: 24, vy: 6, angle: 0.48, driftDeg: 14, speedUs: 25, cargoMass: 2, fuel: 15.6 });
  const m0 = MODULES_CATALOG[0];
  const st = {
    mode: 'ORBIT', day: 6, maxDays: 40, ship, sites, findsLog,
    relays: [{ id: `relay-${rSeed.id}`, siteId: rSeed.id, name: rSeed.name, ring: rSeed.ring, angleDeg: rSeed.angleDeg, x: rSeed.x, y: rSeed.y }],
    relayLinks: [], haulCredits: 320, maxRingReached: 4, unlockedModuleIds: [m0.id], equippedModuleIds: [m0.id],
    encounteredHazardIds: [1], completedWonderIds: [], wonderStages: {},
    selectedSiteId: vesp.id, lockedSiteId: vesp.id, pendingDecisionSiteId: vesp.id,
    hoveredSiteId: null, arrivalSiteId: null, routeKind: 'slingshot', activeTrajectories: null,
    scanWaves: [], scanCooldown: 0, scanAnswer: null, lastDecisionFlash: null,
    openWonderModal: false, suppressAutoModal: true, returnedHome: false, roverState: null,
    cargoHold: [{ siteId: hSeed.id, siteName: hSeed.name, mass: 2, credits: 160 }], activeHail: null,
    activeHazard: evaluateHazardAtSite(vesp, 'space'), defaultBiomeName: getSurfaceBiome(vesp.biomeId).name,
    camera: { x: (ship.x + vesp.x) * 0.5, y: (ship.y + vesp.y) * 0.5, zoom: 1.02, centerX: 512, centerY: 282 }, input: null,
  };
  resolveScanLock(st, vesp);
  st.suppressAutoModal = st.openWonderModal = false;
  st.activeTrajectories = computeDualTrajectories(ship, vesp, st);
  return st;
}

export function resetExpedition(target = null) {
  const fresh = createExpeditionState();
  return target ? Object.assign(target, fresh) : fresh;
}

function boot() {
  if (typeof globalThis.document === 'undefined') return;
  const cv = document.getElementById('game-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d'), st = createExpeditionState(), aud = createSonarAudio();
  const act = (id) => dispatch(st, aud, id);

  bindGameControls(cv, st, {
    onRelayChoice: () => act('relay'), onHaulChoice: () => act('haul'),
    onFireScan: () => act(st.activeHail ? 'hail_refuse' : 'inspect_or_scan'),
    onJettisonCargo: () => act('jettison'), onTradeHail: () => act('hail_trade'),
    onSpacePress: () => st.mode === 'ORBIT' && act('scan'), onLandRover: () => act('rover'),
    onToggleRouteKind: () => act('slingshot'), onReturnBeacon: () => act('home'), onToggleCodex: () => act('atlas'),
    onRestart: () => act('restart'), onToggleMute: () => { aud.muted = !aud.muted; },
    onEscape: () => { if (st.mode === 'DISCOVERY_MODAL' || st.mode === 'DEBRIEF_ATLAS') st.mode = 'ORBIT'; },
    onHover: (mx, my) => { const h = st.mode === 'ORBIT' ? pick(st, mx, my) : null; st.hoveredSiteId = h && h.revealed !== false ? h.id : null; routes(st); },
    onClick: (mx, my, b) => onClick(st, aud, mx, my, b),
  });

  cv.addEventListener('wheel', (e) => {
    e.preventDefault(); st.camera.zoom = clamp(+(st.camera.zoom + (e.deltaY > 0 ? -0.1 : 0.1)).toFixed(2), 0.45, 1.65);
  }, { passive: false });

  let last = 0;
  const loop = (ts) => {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts; step(st, dt, aud); draw(ctx, st, ts / 1000); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function dispatch(st, aud, id) {
  const site = byId(st, st.pendingDecisionSiteId || st.lockedSiteId || st.selectedSiteId) || st.sites.find((s) => Math.hypot(s.x - st.ship.x, s.y - st.ship.y) < 160);
  const orbit = st.mode === 'ORBIT';
  if ((id === 'relay' || id === 'haul') && site && !site.decision) {
    if (id === 'relay' ? anchorDiscoveryAsRelay(st, site) : haulDiscoveryIntact(st, site)) { (id === 'relay' ? playRelayChime : playHaulTone)(aud); st.mode = 'ORBIT'; }
  } else if (id === 'jettison' && orbit && jettisonHeaviestCargo(st)) playHaulTone(aud);
  else if (id === 'hail_trade' && st.activeHail && acceptRadioTrade(st)) playRelayChime(aud);
  else if (id === 'hail_refuse' && st.activeHail && refuseRadioHail(st)) playScanPing(aud);
  else if ((id === 'inspect_or_scan' || id === 'scan') && orbit) {
    const lk = id === 'inspect_or_scan' && !st.activeHail ? byId(st, st.pendingDecisionSiteId || st.lockedSiteId) : null;
    if (lk && !lk.decision) { st.pendingDecisionSiteId = lk.id; st.mode = 'DISCOVERY_MODAL'; playScanPing(aud); }
    else if ((id === 'scan' || !st.activeHail) && st.scanCooldown <= 0) { emitResonantScan(st); playScanPing(aud); }
  } else if (id === 'rover' || id === 'return_orbit') {
    if (st.mode === 'SURFACE_ROVER') { completeRoverExpedition(st); playRelayChime(aud); }
    else if (site) { st.roverState = startRoverExpedition(site, st); st.mode = 'SURFACE_ROVER'; playScanPing(aud); }
  } else if (id === 'slingshot' && orbit) st.routeKind = st.routeKind === 'slingshot' ? 'direct' : 'slingshot';
  else if (id === 'home') {
    const h = computeHomeCost(st);
    if (h.isShort) st.lastDecisionFlash = { kind: 'warn', siteName: 'HOME LINE', tag: `SHORT ${h.deficit.toFixed(1)}t · RELAY OR DRILL`, timer: 3.4 };
    else { st.ship.fuel = Math.max(0, r1(st.ship.fuel - h.homeCost)); st.ship.x = st.ship.y = 0; st.returnedHome = true; st.mode = 'DEBRIEF_ATLAS'; playRelayChime(aud); }
  } else if (id === 'atlas') st.mode = st.mode === 'DEBRIEF_ATLAS' ? 'ORBIT' : 'DEBRIEF_ATLAS';
  else if (id === 'restart') { resetExpedition(st); playScanPing(aud); }
  else if (id === 'resume' || id === 'close') st.mode = 'ORBIT';
  routes(st);
}

function onClick(st, aud, mx, my, btn) {
  if (btn === 2) return;
  if (st.mode === 'DISCOVERY_MODAL' || st.mode === 'DEBRIEF_ATLAS') {
    const act = st.mode === 'DISCOVERY_MODAL' ? hitTestDiscoveryModal(mx, my) : hitTestDebriefAtlas(mx, my);
    if (act) dispatch(st, aud, act);
    return;
  }
  const h = hitTestBridgeHud(mx, my, st);
  if (h) { dispatch(st, aud, h); return; }
  const hit = st.mode === 'ORBIT' ? pick(st, mx, my) : null;
  if (!hit) return;
  if (st.selectedSiteId === hit.id && Math.hypot(hit.x - st.ship.x, hit.y - st.ship.y) > 75) { executeCourseBurn(st, hit, st.routeKind); playThrusterPulse(aud); }
  else { st.selectedSiteId = st.lockedSiteId = hit.id; st.activeHazard = evaluateHazardAtSite(hit, 'space'); if (!hit.decision) st.pendingDecisionSiteId = hit.id; routes(st); }
}

function step(st, dt, aud) {
  if (st.mode === 'ORBIT' || st.mode === 'DISCOVERY_MODAL') {
    stepShipPhysics(st.ship, st.input || {}, st, dt);
    if (st.ship.thrusting) playThrusterPulse(aud);
    const pA = st.scanAnswer?.siteId || null, pL = st.lockedSiteId;
    stepScanWaves(st, dt);
    if (st.scanAnswer && (st.scanAnswer.siteId !== pA || st.lockedSiteId !== pL)) checkHail(st, byId(st, st.scanAnswer.siteId));
    if (st.arrivalSiteId) {
      const arr = byId(st, st.arrivalSiteId); st.arrivalSiteId = null;
      if (arr) { resolveScanLock(st, arr); checkHail(st, arr); if (st.openWonderModal) { st.openWonderModal = false; st.mode = 'DISCOVERY_MODAL'; } }
    }
    const t = byId(st, st.selectedSiteId), k = Math.min(1, dt * 4.5);
    st.camera.x += ((t ? st.ship.x * 0.62 + t.x * 0.38 : st.ship.x) - st.camera.x) * k;
    st.camera.y += ((t ? st.ship.y * 0.62 + t.y * 0.38 : st.ship.y) - st.camera.y) * k;
    routes(st); if (st.day >= st.maxDays) st.mode = 'DEBRIEF_ATLAS';
  } else if (st.mode === 'SURFACE_ROVER' && st.roverState) {
    stepRoverExpedition(st.roverState, st.input || {}, dt);
    if (st.roverState.drillActive) playDrillHum(aud);
  }
}

function draw(ctx, st, time) {
  if (st.mode === 'SURFACE_ROVER' && st.roverState) { renderSurfaceExpedition(ctx, st.roverState, st, time); renderSurfaceHud(ctx, st.roverState, st, time); return; }
  if (st.mode === 'DEBRIEF_ATLAS') { renderDebriefAtlas(ctx, st, time); return; }
  renderCosmosMap(ctx, st, time); drawThrusterAndWakeParticles(ctx, st, st.camera);
  drawAlidadeVessel(ctx, st.ship, st.camera, time, st); drawScanWaveAndAnswer(ctx, st, st.camera, time);
  renderBridgeHud(ctx, st, time);
  if (st.mode === 'DISCOVERY_MODAL') renderDiscoveryModal(ctx, st, time);
}

function checkHail(st, site) { if (site && site.ring >= 3 && site.ring <= 7 && !st.activeHail) maybeTriggerRadioHail(st, site); }
function routes(st) { const t = byId(st, st.hoveredSiteId || st.lockedSiteId || st.selectedSiteId); st.activeTrajectories = t ? computeDualTrajectories(st.ship, t, st) : null; }
function byId(st, id) { return (st.sites || []).find((s) => s.id === id) || null; }

function pick(st, mx, my) {
  if (mx < 0 || mx > 1024 || my < 54 || my > 508) return null;
  const c = st.camera, wx = (mx - c.centerX) / c.zoom + c.x, wy = (my - c.centerY) / c.zoom + c.y;
  let best = null, bestD = Infinity;
  for (const s of st.sites || []) { const d = Math.hypot(s.x - wx, s.y - wy); if (d <= Math.max(22, (s.visualRadius || 16) * 1.15) && d < bestD) { bestD = d; best = s; } }
  return best;
}

boot();
