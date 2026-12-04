// LASTLIGHT SURVEY — state.js
// The single source of truth for every number the HUD and the WHY panel
// show. All fuel, sol and Data arithmetic lives here so the panel can
// never disagree with the game: the panel reads these functions, it does
// not recompute anything of its own.

import {
  BASE_FUEL_CAPACITY, DOCK_HULL_REPAIR, EMERGENCY_TOW_SOL_COST,
  FUEL_PER_AU, SITES, SOLS_PER_AU, SOLS_PER_SCAN, TOTAL_SOLS, UPGRADES,
  siteById,
} from './data.js';

export function createInitialState() {
  return {
    phase: 'title', // title | map | flying | scanning | over
    sol: 1,
    fuel: BASE_FUEL_CAPACITY,
    fuelCapacity: BASE_FUEL_CAPACITY,
    fuelPerAu: FUEL_PER_AU,
    dataBanked: 0,
    dataCargo: 0,
    hull: 100,
    scanSpeed: 1,
    scanBonus: 0,
    shielded: false,
    // Where the ship is: 'station' or a site id.
    location: 'station',
    selectedSiteId: null,
    surveyed: {}, // siteId -> { sol, discovery }
    log: [], // { sol, text } newest last
    upgradesOwned: [],
    score: 0,
    outcome: null, // 'win' | 'lost-time' | 'lost-hull'
    // Flight animation state, filled by flight.js while flying.
    flight: null,
  };
}

// ---- distances and costs (the WHY panel quotes exactly these) ----

export function distanceBetween(state, fromId, toId) {
  const fromAu = fromId === 'station' ? 0.6 : siteById(fromId).au;
  const toAu = toId === 'station' ? 0.6 : siteById(toId).au;
  // Chained legs fly the difference along the Reach, not via the station.
  if (fromId !== 'station' && toId !== 'station') {
    return Math.abs(toAu - fromAu) + 0.4; // 0.4 AU to swing between orbits
  }
  return Math.abs(toAu - fromAu);
}

export function fuelCostFor(state, au) {
  return Math.ceil(au * state.fuelPerAu);
}

export function solsForLeg(au) {
  return Math.max(1, Math.ceil(au / SOLS_PER_AU));
}

// Full route maths for flying from the ship's current location to a site
// and back to the station: the WHY panel prints this object line by line.
export function routeMath(state, siteId) {
  const site = siteById(siteId);
  const outAu = distanceBetween(state, state.location, siteId);
  const backAu = distanceBetween(state, siteId, 'station');
  const outFuel = fuelCostFor(state, outAu);
  const backFuel = fuelCostFor(state, backAu);
  const totalFuel = outFuel + backFuel;
  const outSols = solsForLeg(outAu);
  const backSols = solsForLeg(backAu);
  const totalSols = outSols + SOLS_PER_SCAN + backSols;
  const fuelAfter = state.fuel - totalFuel;
  const solsLeft = TOTAL_SOLS - state.sol - totalSols + 1;
  const dataValue = site.data + state.scanBonus;
  const dataPerFuel = totalFuel > 0 ? dataValue / totalFuel : 0;
  // Cheapest rival route, for the comparison line in the WHY panel.
  let bestOther = null;
  for (const other of SITES) {
    if (other.id === siteId || state.surveyed[other.id]) continue;
    const oAu = distanceBetween(state, state.location, other.id)
      + distanceBetween(state, other.id, 'station');
    const oFuel = fuelCostFor(state, oAu);
    const oValue = (other.data + state.scanBonus) / Math.max(1, oFuel);
    if (!bestOther || oValue > bestOther.value) bestOther = { site: other, value: oValue };
  }
  return {
    site, outAu, backAu, outFuel, backFuel, totalFuel, outSols, backSols,
    totalSols, fuelAfter, solsLeft, dataValue, dataPerFuel, bestOther,
    canAffordOut: state.fuel >= outFuel,
    canAffordRoundTrip: state.fuel >= totalFuel,
  };
}

// ---- state transitions ----

export function addLog(state, text) {
  state.log.push({ sol: state.sol, text });
  if (state.log.length > 60) state.log.shift();
}

// A log line stamped with a sol other than the current one (used by the
// screenshot presets, which restage earlier surveys).
export function addLogAt(state, sol, text) {
  state.log.push({ sol, text });
  if (state.log.length > 60) state.log.shift();
}

export function surveyedCount(state) {
  return Object.keys(state.surveyed).length;
}

export function isSurveyed(state, siteId) {
  return Boolean(state.surveyed[siteId]);
}

export function spendFuel(state, amount) {
  state.fuel = Math.max(0, state.fuel - amount);
}

export function advanceSols(state, n) {
  state.sol += n;
  if (state.sol > TOTAL_SOLS) state.sol = TOTAL_SOLS + 1;
}

export function dockAtStation(state) {
  state.location = 'station';
  state.dataBanked += state.dataCargo;
  const banked = state.dataCargo;
  state.dataCargo = 0;
  state.hull = Math.min(100, state.hull + DOCK_HULL_REPAIR);
  state.fuel = state.fuelCapacity; // Stasiun Akar refuels the Kestrel free.
  return banked;
}

export function applySurveyResult(state, siteId, hullDamage) {
  const site = siteById(siteId);
  state.surveyed[siteId] = { sol: state.sol, discovery: site.discovery };
  state.dataCargo += site.data + state.scanBonus;
  state.hull = Math.max(0, state.hull - hullDamage);
  addLog(state, `${site.name} (${site.au.toFixed(1)} AU): ditemukan ${site.discovery} — +${site.data + state.scanBonus} Data.`);
  if (hullDamage > 0) {
    addLog(state, `Pindai ${site.name} mengguncang lambung: Hull −${hullDamage}%.`);
  }
}

export function buyUpgrade(state, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, reason: 'Upgrade tidak dikenal.' };
  if (!up.repeatable && state.upgradesOwned.includes(upgradeId)) {
    return { ok: false, reason: `${up.name} sudah dibeli.` };
  }
  if (up.requires && !state.upgradesOwned.includes(up.requires)) {
    const need = UPGRADES.find((u) => u.id === up.requires);
    return { ok: false, reason: `${up.name} membutuhkan ${need.name} dulu.` };
  }
  if (state.dataBanked < up.price) {
    return { ok: false, reason: `Butuh ${up.price} Data, kamu punya ${state.dataBanked}.` };
  }
  state.dataBanked -= up.price;
  up.apply(state);
  if (!up.repeatable) state.upgradesOwned.push(upgradeId);
  addLog(state, `Toko Stasiun Akar: ${up.name} dibeli (${up.price} Data). ${up.effect}`);
  return { ok: true, upgrade: up };
}

export function emergencyTow(state) {
  // Stranded at a site with too little fuel to fly home: the station sends
  // a tug. It costs the whole cargo and two sols, but the run continues.
  const lost = state.dataCargo;
  state.dataCargo = 0;
  advanceSols(state, EMERGENCY_TOW_SOL_COST);
  state.location = 'station';
  state.fuel = state.fuelCapacity;
  state.hull = Math.min(100, state.hull + DOCK_HULL_REPAIR);
  addLog(state, `Derek darurat dari Stasiun Akar: kargo ${lost} Data hilang, +${EMERGENCY_TOW_SOL_COST} Sol.`);
  return lost;
}

export function checkEnd(state) {
  if (surveyedCount(state) >= SITES.length) {
    state.phase = 'over';
    state.outcome = 'win';
    state.score = state.dataBanked * surveyedCount(state);
    return 'win';
  }
  if (state.hull <= 0) {
    state.phase = 'over';
    state.outcome = 'lost-hull';
    state.score = state.dataBanked * surveyedCount(state);
    return 'lost-hull';
  }
  if (state.sol > TOTAL_SOLS) {
    state.phase = 'over';
    state.outcome = 'lost-time';
    state.score = state.dataBanked * surveyedCount(state);
    return 'lost-time';
  }
  return null;
}
