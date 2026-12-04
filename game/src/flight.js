// LASTLIGHT SURVEY — flight.js
// Flying: the ship follows the dashed route curve from its current position
// to the destination, the engine hums, and the sol and fuel costs (already
// computed by state.js) are spent at departure. Arriving at a site opens the
// scan; arriving home docks the ship, banks the cargo and refuels.

import * as THREE from 'three';
import { advanceSols, distanceBetween, dockAtStation, fuelCostFor, routeMath, spendFuel, solsForLeg } from './state.js';
import { siteById } from './data.js';
import { siteWorldPosition, stationWorldPosition } from './scene.js';

function curveBetween(from, to) {
  const a = new THREE.Vector3(from.x, 1.5, from.z);
  const b = new THREE.Vector3(to.x, 1.5, to.z);
  const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 6 + a.distanceTo(b) * 0.12, 0));
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}

export function startFlight(state, world, destinationId, audio, onArrive) {
  const fromPos = state.location === 'station'
    ? stationWorldPosition()
    : siteWorldPosition(siteById(state.location));
  const toPos = destinationId === 'station'
    ? stationWorldPosition()
    : siteWorldPosition(siteById(destinationId));
  // Same distance function the WHY panel quotes: one source of truth.
  const au = distanceBetween(state, state.location, destinationId);
  const fuel = fuelCostFor(state, au);
  const sols = solsForLeg(au);
  if (state.fuel < fuel) return { ok: false, reason: `Butuh ${fuel} Bahan Bakar, Kestrel hanya punya ${state.fuel}.` };
  spendFuel(state, fuel);
  advanceSols(state, sols);
  const curve = curveBetween(fromPos, toPos);
  const duration = Math.max(1.6, 1.1 + curve.getLength() * 0.045);
  state.phase = 'flying';
  state.flight = { t: 0, duration, curve, destinationId, onArrive };
  audio.startHum();
  return { ok: true, fuel, sols };
}

// Advances an in-progress flight; returns true when it just arrived.
export function updateFlight(state, world, dt, audio) {
  const f = state.flight;
  if (!f) return false;
  f.t += dt / f.duration;
  const t = Math.min(1, f.t);
  const pos = f.curve.getPoint(t);
  world.ship.position.copy(pos);
  const tangent = f.curve.getTangent(Math.min(0.999, t));
  world.ship.lookAt(pos.clone().add(tangent));
  if (f.t >= 1) {
    state.flight = null;
    audio.stopHum();
    audio.dock();
    const dest = f.destinationId;
    state.location = dest;
    world.clearRoute();
    if (dest === 'station') {
      const banked = dockAtStation(state);
      state.phase = 'map';
      if (f.onArrive) f.onArrive({ docked: true, banked });
    } else {
      state.phase = 'map';
      if (f.onArrive) f.onArrive({ docked: false, siteId: dest });
    }
    return true;
  }
  return false;
}

// The WHY panel asks state.js for the numbers; this draws the same route.
export function drawPlannedRoute(state, world, siteId) {
  const fromPos = state.location === 'station'
    ? stationWorldPosition()
    : siteWorldPosition(siteById(state.location));
  const toPos = siteWorldPosition(siteById(siteId));
  world.setRoute(fromPos, toPos, stationWorldPosition());
}

export function plannedRouteMath(state, siteId) {
  return routeMath(state, siteId);
}
