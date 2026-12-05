/**
 * main.js — HALCYON DRIFT Game Loop, State Lifecycle & Mode Orchestration
 * Domain imports & primary state factories at top; loop & input helpers sit below.
 */

import { buildAmberReachSector } from './world/sectorAtlas.js';
import { computeHomeCost, anchorDiscoveryAsRelay, haulDiscoveryIntact } from './mechanics/relayOrHaul.js';
import { getDiscoveryArchetype } from './discoveries/discoveryCatalog.js';
import { createFindsLog, recordFindDecision } from './discoveries/findsLog.js';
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
  const sites = buildAmberReachSector(7701);
  const ship = createAlidadeShip();
  const findsLog = createFindsLog();
  const rSeed = sites.find((s) => s.name === 'Brass Sundial') || sites[4];
  const hSeed = sites.find((s) => s.name === 'Tidewell-VII') || sites[19];
  const vesp = sites.find((s) => s.name === 'Vespera-IV') || sites[56];

  rSeed.relayed = rSeed.scanned = rSeed.revealed = true; rSeed.decision = 'relay';
  recordFindDecision(findsLog, rSeed, getDiscoveryArchetype(rSeed.discoveryId), 'RELAY_SIGNAL', '-24% HOME · +3 R2 SITES', 2);

  hSeed.hauled = hSeed.scanned = hSeed.revealed = true; hSeed.decision = 'haul';
  const hA = getDiscoveryArchetype(hSeed.discoveryId);
  recordFindDecision(findsLog, hSeed, hA, 'HAUL_SAMPLE', hA.nextMoveTag || '+14t FUEL', 4);

  Object.assign(ship, { x: +(vesp.x - 164).toFixed(1), y: +(vesp.y - 92).toFixed(1), vx: 24, vy: 6, angle: 0.48, driftDeg: 14, speedUs: 25, cargoMass: 2, fuel: 15.6 });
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
    activeHazard: evaluateHazardAtSite(vesp, 'space'), defaultBiomeName: getSurfaceBiome(vesp.biomeId).name,
    camera: { x: (ship.x + vesp.x) * 0.5, y: (ship.y + vesp.y) * 0.5, zoom: 1.02, centerX: 376, centerY: 312 }, input: null,
  };
  resolveScanLock(st, vesp);
  st.suppressAutoModal = st.openWonderModal = false;
  st.activeTrajectories = computeDualTrajectories(st.ship, vesp, st);
  return st;
}

export function resetExpedition(target = null) {
  const fresh = createExpeditionState();
  return target ? Object.assign(target, fresh) : fresh;
}

function boot() {
  if (typeof globalThis.document === 'undefined') return;
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const st = createExpeditionState();
  const aud = createSonarAudio();
  const act = (id) => dispatch(st, aud, id);

  bindGameControls(canvas, st, {
    onRelayChoice: () => act('relay'), onHaulChoice: () => act('haul'), onFireScan: () => act('scan'),
    onSpacePress: () => st.mode === 'ORBIT' && act('scan'), onLandRover: () => act('rover'),
    onToggleRouteKind: () => act('slingshot'), onReturnBeacon: () => act('home'), onToggleCodex: () => act('atlas'),
    onRestart: () => act('restart'), onToggleMute: () => { aud.muted = !aud.muted; },
    onEscape: () => { if (st.mode === 'DISCOVERY_MODAL' || st.mode === 'DEBRIEF_ATLAS') st.mode = 'ORBIT'; },
    onHover: (mx, my) => { const h = st.mode === 'ORBIT' ? pick(st, mx, my) : null; st.hoveredSiteId = h && h.revealed !== false ? h.id : null; routes(st); },
    onClick: (mx, my, b) => onClick(st, aud, mx, my, b),
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    st.camera.zoom = Math.max(0.45, Math.min(1.65, +(st.camera.zoom + (e.deltaY > 0 ? -0.1 : 0.1)).toFixed(2)));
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
  if (id === 'relay' && site && !site.decision && anchorDiscoveryAsRelay(st, site)) { playRelayChime(aud); st.mode = 'ORBIT'; }
  else if (id === 'haul' && site && !site.decision && haulDiscoveryIntact(st, site)) { playHaulTone(aud); st.mode = 'ORBIT'; }
  else if (id === 'scan' && st.mode === 'ORBIT' && st.scanCooldown <= 0) { emitResonantScan(st); playScanPing(aud); }
  else if (id === 'rover' || id === 'return_orbit') {
    if (st.mode === 'SURFACE_ROVER') { completeRoverExpedition(st); playRelayChime(aud); }
    else if (site) { st.roverState = startRoverExpedition(site, st); st.mode = 'SURFACE_ROVER'; playScanPing(aud); }
  } else if (id === 'slingshot' && st.mode === 'ORBIT') st.routeKind = st.routeKind === 'slingshot' ? 'direct' : 'slingshot';
  else if (id === 'home') {
    const h = computeHomeCost(st);
    if (h.isShort) st.lastDecisionFlash = { kind: 'warn', siteName: 'HOME LINE', tag: `SHORT ${h.deficit.toFixed(1)}t · RELAY OR DRILL`, timer: 3.4 };
    else { st.ship.fuel = Math.max(0, +(st.ship.fuel - h.homeCost).toFixed(1)); st.ship.x = st.ship.y = 0; st.returnedHome = true; st.mode = 'DEBRIEF_ATLAS'; playRelayChime(aud); }
  } else if (id === 'atlas') st.mode = st.mode === 'DEBRIEF_ATLAS' ? 'ORBIT' : 'DEBRIEF_ATLAS';
  else if (id === 'restart') { resetExpedition(st); playScanPing(aud); }
  else if (id === 'resume' || id === 'close') st.mode = 'ORBIT';
  routes(st);
}

function onClick(st, aud, mx, my, btn) {
  if (btn === 2) return;
  if (st.mode === 'DISCOVERY_MODAL') { const a = hitTestDiscoveryModal(mx, my); if (a) dispatch(st, aud, a); return; }
  if (st.mode === 'DEBRIEF_ATLAS') { const a = hitTestDebriefAtlas(mx, my); if (a) dispatch(st, aud, a); return; }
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
    stepScanWaves(st, dt);
    if (st.arrivalSiteId) { const arr = byId(st, st.arrivalSiteId); st.arrivalSiteId = null; if (arr) { resolveScanLock(st, arr); if (st.openWonderModal) { st.openWonderModal = false; st.mode = 'DISCOVERY_MODAL'; } } }
    const t = byId(st, st.selectedSiteId);
    st.camera.x += ((t ? st.ship.x * 0.62 + t.x * 0.38 : st.ship.x) - st.camera.x) * Math.min(1, dt * 4.5);
    st.camera.y += ((t ? st.ship.y * 0.62 + t.y * 0.38 : st.ship.y) - st.camera.y) * Math.min(1, dt * 4.5);
    routes(st);
    if (st.day >= st.maxDays) st.mode = 'DEBRIEF_ATLAS';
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

function routes(st) { const t = byId(st, st.hoveredSiteId || st.lockedSiteId || st.selectedSiteId); st.activeTrajectories = t ? computeDualTrajectories(st.ship, t, st) : null; }
function byId(st, id) { return (st.sites || []).find((s) => s.id === id) || null; }

function pick(st, mx, my) {
  if (mx > 756 || my < 60 || my > 546) return null;
  const c = st.camera; const wx = (mx - c.centerX) / c.zoom + c.x; const wy = (my - c.centerY) / c.zoom + c.y;
  let best = null; let bestD = Infinity;
  for (const s of st.sites || []) { const d = Math.hypot(s.x - wx, s.y - wy); if (d <= Math.max(22, (s.visualRadius || 16) * 1.15) && d < bestD) { bestD = d; best = s; } }
  return best;
}

boot();
