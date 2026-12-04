// LASTLIGHT SURVEY — main.js
// Bootstrap and the game loop: input (mouse + keyboard), flying, scanning,
// docking, the shop and the end of the run. The rules live in state.js,
// the world in scene.js, the panels in ui.js; this file only wires them.

import { SITES, SOLS_PER_SCAN, siteById } from './data.js';
import {
  addLog, advanceSols, applySurveyResult, buyUpgrade, checkEnd, createInitialState,
  emergencyTow, isSurveyed,
} from './state.js';
import { createWorld, siteWorldPosition, stationWorldPosition } from './scene.js';
import { createUI } from './ui.js';
import { createScan } from './scan.js';
import { createAudio } from './audio.js';
import { drawPlannedRoute, startFlight, updateFlight } from './flight.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game-canvas');
const app = document.getElementById('app');
const world = createWorld(canvas);
const audio = createAudio();
const scan = createScan();
let state = createInitialState();
let uiDirty = true;
let framesRendered = 0;

function markDirty() { uiDirty = true; }

function selectSite(siteId) {
  if (state.phase !== 'map') return;
  state.selectedSiteId = siteId;
  audio.select();
  drawPlannedRoute(state, world, siteId);
  markDirty();
}

function flyToSelected() {
  if (state.phase !== 'map' || !state.selectedSiteId) return;
  const siteId = state.selectedSiteId;
  if (siteId === state.location) {
    addLog(state, `Kestrel sudah mengorbit ${siteById(siteId).name}.`);
    markDirty();
    return;
  }
  if (isSurveyed(state, siteId)) {
    addLog(state, `${siteById(siteId).name} sudah terpetakan — Piagamnya sudah terstempel.`);
    markDirty();
    return;
  }
  const res = startFlight(state, world, siteId, audio, (arr) => {
    if (arr.docked) {
      addLog(state, `Kestrel berlabuh di Stasiun Akar. ${arr.banked} Data dibank, Hull +30%, tangki penuh.`);
      audio.dock();
    } else {
      addLog(state, `Kestrel tiba di ${siteById(arr.siteId).name}. Pemindai siap — tahan SPASI.`);
      state.phase = 'scanning';
      scan.start(arr.siteId);
      // VETO 2 (ronde perbaikan 1): sinkronkan tombol yang SUDAH ditekan —
      // pemain yang menahan SPASI sejak terbang harus langsung memindai
      // dengan kecepatan normal, bukan menunggu lepas + tekan ulang.
      scan.holding = heldKeys.has('Space');
      world.setScanRing(arr.siteId, 0);
      world.focusOn(siteWorldPosition(siteById(arr.siteId)), 46, 2);
    }
    checkEnd(state);
    markDirty();
  });
  if (!res.ok) {
    addLog(state, res.reason);
  } else {
    addLog(state, `Terbang ke ${siteById(siteId).name}: ${res.fuel} Bahan Bakar, ${res.sols} Sol.`);
  }
  markDirty();
}

function returnHome() {
  if (state.phase !== 'map' || state.location === 'station') return;
  const res = startFlight(state, world, 'station', audio, (arr) => {
    addLog(state, `Kestrel berlabuh di Stasiun Akar. ${arr.banked} Data dibank, Hull +30%, tangki penuh.`);
    audio.dock();
    world.focusSystem();
    checkEnd(state);
    markDirty();
  });
  if (!res.ok) addLog(state, res.reason);
  else addLog(state, `Pulang ke Stasiun Akar: ${res.fuel} Bahan Bakar, ${res.sols} Sol.`);
  markDirty();
}

function finishScan() {
  const siteId = scan.siteId;
  const dmg = scan.rollDamage(state);
  scan.stop();
  world.setScanRing(null, 0);
  // VETO 1 (ronde perbaikan 1): pindai benar-benar memakan 1 Sol — panel
  // MENGAPA sudah lama menagihnya, game-nya yang belum. Maju dulu supaya
  // log penemuan tercatat di Sol saat pindai selesai.
  advanceSols(state, SOLS_PER_SCAN);
  addLog(state, `Pindai ${siteById(siteId).name} selesai — ${SOLS_PER_SCAN} Sol berlalu saat memindai.`);
  applySurveyResult(state, siteId, dmg);
  audio.discovery();
  if (dmg > 0) audio.alarm();
  state.phase = 'map';
  state.selectedSiteId = null;
  world.clearRoute();
  world.focusSystem();
  checkEnd(state);
  markDirty();
}

const ui = createUI(app, {
  onStart() {
    audio.ensure();
    state.phase = 'map';
    addLog(state, 'SV Kestrel berangkat dari Stasiun Akar. Veyra punya 40 sol lagi.');
    addLog(state, 'Misi: petakan 9 situs, stempel The Nine Charters, sebelum Sol 40.');
    markDirty();
  },
  onRestart() {
    state = createInitialState();
    state.phase = 'map';
    scan.stop();
    world.clearRoute();
    world.setScanRing(null, 0);
    world.ship.position.copy(stationWorldPosition()).add({ x: 0, y: 1.5, z: 5 });
    world.focusSystem();
    addLog(state, 'SV Kestrel berangkat dari Stasiun Akar. Veyra punya 40 sol lagi.');
    markDirty();
  },
  onSelectSite: selectSite,
  onFly: flyToSelected,
  onReturnHome: returnHome,
  onShop() {
    if (state.location !== 'station') {
      addLog(state, 'Toko hanya bisa dibuka saat berlabuh di Stasiun Akar.');
      markDirty();
      return;
    }
    ui.openShop(state);
    markDirty();
  },
  onCloseShop() { ui.closeShop(); markDirty(); },
  onBuyUpgrade(id) {
    const res = buyUpgrade(state, id);
    if (!res.ok) addLog(state, res.reason);
    else audio.discovery();
    markDirty();
  },
  onScanHold(holding) { scan.holding = holding; },
  onEmergencyTow() {
    const lost = emergencyTow(state);
    world.ship.position.copy(stationWorldPosition()).add({ x: 0, y: 1.5, z: 5 });
    world.focusSystem();
    audio.alarm();
    addLog(state, `Derek darurat selesai — ${lost} Data kargo hilang.`);
    checkEnd(state);
    markDirty();
  },
  onToggleSound() { return audio.toggle(); },
});

// Keyboard: F fly, R home, B shop, H help is a button, M sound, 1-9 sites,
// Space (hold) to steady the scan needle, Esc closes modals.
const heldKeys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (state.phase === 'scanning') scan.holding = true;
    heldKeys.add('Space');
    return;
  }
  if (e.repeat) return;
  if (e.code === 'KeyF') flyToSelected();
  else if (e.code === 'KeyR') returnHome();
  else if (e.code === 'KeyB') {
    if (ui.isShopOpen()) ui.closeShop();
    else if (state.location === 'station') ui.openShop(state);
    markDirty();
  } else if (e.code === 'KeyM') audio.toggle();
  else if (e.code === 'Escape') { ui.closeShop(); markDirty(); }
  else if (e.code.startsWith('Digit')) {
    const n = Number(e.code.slice(5));
    if (n >= 1 && n <= SITES.length) selectSite(SITES[n - 1].id);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { scan.holding = false; heldKeys.delete('Space'); }
});

// Click (not drag) on the canvas picks a site.
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 6) return;
  const siteId = world.pickSite(e.clientX, e.clientY);
  if (siteId) selectSite(siteId);
});

function resize() {
  world.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

// Shot presets (?shot=cover|scan|charters|finale) for the maker's screenshots.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(shot, { state, world, scan, ui });
  window.__shot = shot;
  // Frame-proof probes (screenshot harness only): label screen boxes.
  window.__world = world;
  window.__state = state;
} else {
  ui.render(state, scan);
}

// The loop: fly the ship, run the scan, pulse Veyra, redraw the HUD only
// when something changed (plus the scan needle every frame while scanning).
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.phase === 'flying') {
    updateFlight(state, world, dt, audio);
  } else if (state.phase === 'scanning' && scan.active) {
    // In a screenshot preset the scan is staged mid-sweep: freeze the
    // minigame so the rendered progress is exactly the staged figure.
    if (!shot) {
      const done = scan.update(dt, state, (p) => audio.scanTick(p));
      if (done === 'done') finishScan();
    }
    world.setScanRing(scan.siteId, scan.progress);
  }
  world.update(dt, now / 1000, state.sol);
  if (world.lastFuelRate !== state.fuelPerAu) {
    world.updateLabels(state.fuelPerAu);
    world.lastFuelRate = state.fuelPerAu;
  }
  if (uiDirty) {
    ui.render(state, scan);
    uiDirty = false;
  } else if (state.phase === 'scanning' && scan.active) {
    ui.render(state, scan);
  }
  framesRendered++;
  if (framesRendered === 3) window.__shotReady = true;
  // Frame-proof probe bridge: the harness reads label boxes through the
  // DOM (shared across JS worlds) once the camera has settled.
  if (shot && framesRendered === 6) {
    document.body.setAttribute('data-labels', JSON.stringify(world.labelBoxes()));
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
