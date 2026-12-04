// LASTLIGHT SURVEY — shots.js
// Deterministic setups for the maker's four screenshots (?shot=cover|scan|
// charters|finale). Each one puts the real game into a real, playable
// state — nothing is drawn only for the screenshot — then the screenshot
// script captures the live render. All numbers follow the same rules as
// live play: a survey puts its Data in the cargo, docking banks it.

import * as THREE from 'three';
import { SITES, siteById } from './data.js';
import { addLog, addLogAt } from './state.js';
import { siteWorldPosition, stationWorldPosition } from './scene.js';
import { drawPlannedRoute } from './flight.js';

// A survey as if it really happened: Data lands in the cargo, the charter
// is stamped, the log gains the discovery line.
function surveyAsIfDone(state, world, siteId, sol) {
  const site = siteById(siteId);
  state.surveyed[siteId] = { sol, discovery: site.discovery };
  state.dataCargo += site.data + state.scanBonus;
  addLogAt(state, sol, `${site.name} (${site.au.toFixed(1)} AU): ditemukan ${site.discovery} — +${site.data + state.scanBonus} Data.`);
  world.markSurveyed(siteId);
}

// Banking as if the ship docked after those surveys: cargo moves to the
// bank, hull patches +30, fuel refills — exactly what dockAtStation does.
function bankAsIfDocked(state) {
  state.dataBanked += state.dataCargo;
  state.dataCargo = 0;
  state.hull = Math.min(100, state.hull + 30);
  state.fuel = state.fuelCapacity;
}

function placeShipNearSite(world, siteId, offset) {
  const pos = siteWorldPosition(siteById(siteId));
  world.ship.position.set(pos.x + offset.x, offset.y, pos.z + offset.z);
  world.ship.lookAt(pos.x, 0, pos.z);
}

export function applyShot(name, ctx) {
  const { state, world, scan, ui } = ctx;
  addLog(state, 'SV Kestrel berangkat dari Stasiun Akar. Veyra punya 40 sol lagi.');
  if (name === 'cover') {
    // Mid-early game: three charters stamped, the latest survey still in
    // the cargo, route plotted to Pale Meridian — one frame, whole system.
    state.phase = 'map';
    state.sol = 9;
    state.location = 'hollow-lantern';
    surveyAsIfDone(state, world, 'ember-reef', 3);
    surveyAsIfDone(state, world, 'cinder-shelf', 5);
    bankAsIfDocked(state); // 12 + 14 = 26 Data banked, hull +30, fuel 100
    surveyAsIfDone(state, world, 'hollow-lantern', 8); // +20 Data in cargo
    state.fuel = 64; // bahan bakar di tengah perjalanan berantai
    state.hull = 88;
    placeShipNearSite(world, 'hollow-lantern', { x: 5, y: 2, z: 7 });
    state.selectedSiteId = 'pale-meridian';
    drawPlannedRoute(state, world, 'pale-meridian');
    world.focusSystem();
  } else if (name === 'scan') {
    // Mid-scan at Hollow Lantern: needle in the green band, 62% done.
    state.phase = 'scanning';
    state.sol = 12;
    state.location = 'hollow-lantern';
    surveyAsIfDone(state, world, 'ember-reef', 3);
    surveyAsIfDone(state, world, 'cinder-shelf', 5);
    bankAsIfDocked(state); // 26 Data banked
    state.fuel = 41;
    state.hull = 92;
    placeShipNearSite(world, 'hollow-lantern', { x: 4, y: 2, z: 6 });
    scan.start('hollow-lantern');
    scan.progress = 0.62;
    scan.needle = 0.08;
    world.setScanRing('hollow-lantern', 0.62);
    world.focusOn(siteWorldPosition(siteById('hollow-lantern')), 46, 2);
  } else if (name === 'charters') {
    // Four charters stamped, docked at home, shop open, 62 Data banked.
    state.phase = 'map';
    state.sol = 19;
    state.location = 'station';
    state.upgradesOwned = ['tank-1'];
    state.fuelCapacity = 140;
    surveyAsIfDone(state, world, 'ember-reef', 3);
    surveyAsIfDone(state, world, 'cinder-shelf', 5);
    surveyAsIfDone(state, world, 'ashen-choir', 7);
    surveyAsIfDone(state, world, 'hollow-lantern', 11);
    bankAsIfDocked(state); // 12+14+16+20 = 62 Data banked, fuel 140, hull 100
    world.ship.position.copy(stationWorldPosition()).add(new THREE.Vector3(0, 1.5, 5));
    ui.openShop(state);
    world.focusSystem();
  } else if (name === 'finale') {
    // The farthest site, Sol 36, eight charters done, the Last Choir survey
    // still in the cargo, return route drawn, Veyra flaring hard.
    state.phase = 'map';
    state.sol = 36;
    state.location = 'far-candle';
    state.upgradesOwned = ['tank-1', 'scanner', 'ion-engine'];
    state.fuelCapacity = 140;
    state.fuelPerAu = 3.5;
    state.scanSpeed = 2;
    state.scanBonus = 4;
    for (const s of SITES) {
      if (s.id === 'far-candle') continue;
      if (s.id === 'last-choir') continue;
      surveyAsIfDone(state, world, s.id, 6 + Math.round(s.au * 2));
    }
    bankAsIfDocked(state); // 7 situs × (data + 4) dibank
    surveyAsIfDone(state, world, 'last-choir', 35); // +38 Data in cargo
    state.fuel = 48; // pulang 10.4 AU × 3.5 = 37 → sisa 11
    state.hull = 71;
    placeShipNearSite(world, 'far-candle', { x: 5, y: 2, z: 7 });
    const far = siteWorldPosition(siteById('far-candle'));
    world.setRoute(far, stationWorldPosition(), null);
    world.focusOn(new THREE.Vector3(far.x * 0.35, 0, far.z * 0.35), 95);
  }
  ui.render(state, scan);
  return true;
}
