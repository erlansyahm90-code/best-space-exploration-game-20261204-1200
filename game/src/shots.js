// LASTLIGHT SURVEY — shots.js (v2)
// Deterministic setups for the maker's four screenshots (?shot=cover|scan|
// charters|finale).
//
// v2 change (attacker veto, target 3): the four frames are no longer four
// hand-set snapshots. They are four moments of ONE canonical run, replayed
// here through the same state transitions and the same log lines as live
// play (flight.js spends fuel and sols at departure; finishScan charges
// the scan sol before logging the discovery; dockAtStation banks, repairs
// and refuels). The only staged inputs are the hazard damage rolls — a
// fixed table below, the run's "seed" — so every number in every frame
// follows from the previous frame by the game's own rules:
//
//   scan    Sol 10 — mid-scan at Hollow Lantern (fuel 81, Data 17, Hull 100%, Piagam 3/9)
//   cover   Sol 11 — that scan just finished    (fuel 81, Data 17 + 24 kargo, Hull 94%, Piagam 4/9)
//   charters Sol 18 — docked, Mesin Ion just bought (Data 101 -> 56), shop open, Piagam 6/9
//   finale  Sol 32 — arrived at The Far Candle  (fuel 61 vs 37 pulang, Data 98 + 38 kargo, Hull 87%, Piagam 8/9)

import * as THREE from 'three';
import { SOLS_PER_SCAN, siteById } from './data.js';
import {
  addLog, advanceSols, applySurveyResult, buyUpgrade, distanceBetween,
  dockAtStation, fuelCostFor, solsForLeg, spendFuel,
} from './state.js';
import { siteWorldPosition, stationWorldPosition } from './scene.js';
import { drawPlannedRoute } from './flight.js';

// The run's fixed hazard rolls (live play rolls 0..hazard at scan end).
const DAMAGE = {
  'ember-reef': 3, 'cinder-shelf': 5, 'ashen-choir': 6, 'hollow-lantern': 6,
  'pale-meridian': 9, 'drowned-bell': 11, "veyras-veil": 15, 'last-choir': 13,
};

// One flight leg exactly as main.js flies it: costs are spent at
// departure, both log lines are stamped with the arrival sol.
function flyLeg(state, destId) {
  const au = distanceBetween(state, state.location, destId);
  const fuel = fuelCostFor(state, au);
  const sols = solsForLeg(au);
  spendFuel(state, fuel);
  advanceSols(state, sols);
  state.location = destId;
  if (destId === 'station') {
    addLog(state, `Pulang ke Stasiun Akar: ${fuel} Bahan Bakar, ${sols} Sol.`);
    const banked = dockAtStation(state);
    addLog(state, `Kestrel berlabuh di Stasiun Akar. ${banked} Data dibank, Hull +30%, tangki penuh.`);
  } else {
    const name = siteById(destId).name;
    addLog(state, `Terbang ke ${name}: ${fuel} Bahan Bakar, ${sols} Sol.`);
    addLog(state, `Kestrel tiba di ${name}. Pemindai siap — tahan SPASI.`);
  }
}

// One finished scan exactly as main.js finishScan does it: the scan sol
// is charged first, then the discovery (and any hull damage) is logged.
function scanSite(state, world, siteId) {
  advanceSols(state, SOLS_PER_SCAN);
  addLog(state, `Pindai ${siteById(siteId).name} selesai — ${SOLS_PER_SCAN} Sol berlalu saat memindai.`);
  applySurveyResult(state, siteId, DAMAGE[siteId]);
  world.markSurveyed(siteId);
}

function depart(state) {
  addLog(state, 'SV Kestrel berangkat dari Stasiun Akar. Veyra punya 40 sol lagi.');
  addLog(state, 'Misi: petakan 9 situs, stempel The Nine Charters, sebelum Sol 40.');
}

// Inner Reach chain + first dock + Pemindai Dalam: ends docked at Sol 8
// with 17 Data banked, 3/9 charters, scanBonus +4.
function runInnerChain(state, world) {
  depart(state);
  flyLeg(state, 'ember-reef');
  scanSite(state, world, 'ember-reef');
  flyLeg(state, 'cinder-shelf');
  scanSite(state, world, 'cinder-shelf');
  flyLeg(state, 'ashen-choir');
  scanSite(state, world, 'ashen-choir');
  flyLeg(state, 'station');
  buyUpgrade(state, 'scanner');
}

// Up to the arrival at Hollow Lantern: Sol 10, fuel 81, Hull 100%.
function runToHollowArrival(state, world) {
  runInnerChain(state, world);
  flyLeg(state, 'hollow-lantern');
}

// Middle Reach chain + second dock: ends docked at Sol 18 with 101 Data
// banked, 6/9 charters, Hull back to 100%.
function runMiddleChain(state, world) {
  runToHollowArrival(state, world);
  scanSite(state, world, 'hollow-lantern');
  flyLeg(state, 'pale-meridian');
  scanSite(state, world, 'pale-meridian');
  flyLeg(state, 'drowned-bell');
  scanSite(state, world, 'drowned-bell');
  flyLeg(state, 'station');
}

// Outer Reach chain: Mesin Ion, Veyra's Veil, home, Last Choir, and the
// final leg out to The Far Candle. Ends at Sol 32, fuel 61, Hull 87%.
function runOuterChain(state, world) {
  runMiddleChain(state, world);
  buyUpgrade(state, 'ion-engine');
  flyLeg(state, "veyras-veil");
  scanSite(state, world, "veyras-veil");
  flyLeg(state, 'station');
  flyLeg(state, 'last-choir');
  scanSite(state, world, 'last-choir');
  flyLeg(state, 'far-candle');
}

function placeShipNearSite(world, siteId, offset) {
  const pos = siteWorldPosition(siteById(siteId));
  world.ship.position.set(pos.x + offset.x, offset.y, pos.z + offset.z);
  world.ship.lookAt(pos.x, 0, pos.z);
}

export function applyShot(name, ctx) {
  const { state, world, scan, ui } = ctx;
  const compact = window.innerWidth < 900;
  if (name === 'scan') {
    // Sol 10 — mid-scan at Hollow Lantern, needle in the green band, 62%.
    runToHollowArrival(state, world);
    state.phase = 'scanning';
    placeShipNearSite(world, 'hollow-lantern', { x: 4, y: 2, z: 6 });
    scan.start('hollow-lantern');
    scan.progress = 0.62;
    scan.needle = 0.12; // inside the band -> "SINYAL TERKUNCI"
    world.setScanRing('hollow-lantern', 0.62);
    // Frame-tuned cameras (label-box probe, repair2): azimuth and target
    // offsets place every label clear of the panels; the ship's name
    // label sits in open map in both sizes.
    const hollow = siteWorldPosition(siteById('hollow-lantern'));
    if (compact) {
      world.setView(0.85, 1.05, 56, hollow.clone().add(new THREE.Vector3(6.0, -1.8, 2.0)));
    } else {
      world.setView(0.95, 1.05, 46, hollow.clone().add(new THREE.Vector3(4.8, 1.5, -3.5)));
    }
  } else if (name === 'cover') {
    // Sol 11 — the Hollow Lantern scan has just landed in the cargo;
    // the next route (Pale Meridian) is plotted, return leg included.
    runToHollowArrival(state, world);
    scanSite(state, world, 'hollow-lantern');
    state.phase = 'map';
    placeShipNearSite(world, 'hollow-lantern', { x: 5, y: 2, z: 7 });
    state.selectedSiteId = 'pale-meridian';
    drawPlannedRoute(state, world, 'pale-meridian');
    if (compact) {
      world.setView(0.45, 1.12, 172, new THREE.Vector3(0, 0, 6));
    } else {
      world.setView(0.6, 1.05, 160, new THREE.Vector3(0, 0, 6));
    }
  } else if (name === 'charters') {
    // Sol 18 — docked with 101 Data; Mesin Ion has just been bought with
    // it (101 -> 56, the transaction line is the newest log entry) and
    // the shop is still open on the purchase.
    runMiddleChain(state, world);
    buyUpgrade(state, 'ion-engine');
    state.phase = 'map';
    world.ship.position.copy(stationWorldPosition()).add(new THREE.Vector3(0, 1.5, 5));
    // The shop is a bottom sheet at every size: compose so the station
    // and the Kestrel sit in the open map strip above it (frame-tuned).
    if (compact) {
      world.setView(0.6, 1.0, 105, stationWorldPosition().add(new THREE.Vector3(4.0, -11.0, 3.0)));
    } else {
      world.setView(0.55, 1.0, 80, stationWorldPosition().add(new THREE.Vector3(-1.6, -4.85, 12.1)));
    }
    ui.openShop(state);
  } else if (name === 'finale') {
    // Sol 32 — just arrived at The Far Candle, the last unscanned site.
    // The WHY panel shows the way home: 37 fuel of the 61 left, 4 sols
    // of the 8 left. Veyra is flaring its last.
    runOuterChain(state, world);
    state.phase = 'map';
    state.selectedSiteId = 'far-candle';
    placeShipNearSite(world, 'far-candle', { x: 5, y: 2, z: 7 });
    const far = siteWorldPosition(siteById('far-candle'));
    world.setRoute(far, stationWorldPosition(), null);
    world.setFinaleLook();
    if (compact) {
      world.setView(0.78, 1.02, 118, new THREE.Vector3(far.x * 0.45, 0.5, far.z * 0.45));
    } else {
      world.setView(0.75, 1.02, 128, new THREE.Vector3(far.x * 0.3, 0, far.z * 0.3));
    }
  }
  // Screenshot-tuning hook: ?ct=&cp=&cr=&tx=&ty=&tz= overrides the preset
  // camera so frame composition can be tuned without code edits.
  const q = new URLSearchParams(window.location.search);
  if (q.has('ct')) {
    world.setView(
      parseFloat(q.get('ct')), parseFloat(q.get('cp') || '1.05'), parseFloat(q.get('cr') || '100'),
      new THREE.Vector3(parseFloat(q.get('tx') || '0'), parseFloat(q.get('ty') || '0'), parseFloat(q.get('tz') || '0')),
    );
  }
  ui.render(state, scan);
  return true;
}
