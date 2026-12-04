// LASTLIGHT SURVEY — scan.js
// The scan minigame: a signal needle swings across a dial and the player
// holds (Space, or the mouse on the scan button) to steady it inside the
// green band. Progress fills only while the needle is in the band, so a
// scan answers the player's hands. Hazard damage is rolled at completion.

import { siteById } from './data.js';

export function createScan() {
  return {
    active: false,
    siteId: null,
    progress: 0, // 0..1
    needle: 0, // radians, -1..1 across the dial
    needleSpeed: 0,
    holding: false,
    elapsed: 0,
    tickAccum: 0,
    start(siteId) {
      this.active = true;
      this.siteId = siteId;
      this.progress = 0;
      this.needle = -0.7;
      this.needleSpeed = 1.6;
      this.elapsed = 0;
      this.tickAccum = 0;
    },
    stop() {
      this.active = false;
      this.siteId = null;
      this.holding = false;
    },
    // Returns 'done' when the sweep completes, else null.
    update(dt, state, onTick) {
      if (!this.active) return null;
      this.elapsed += dt;
      // The needle swings on its own; holding brakes it toward centre.
      const swing = Math.sin(this.elapsed * 2.1) * 1.15;
      const target = this.holding ? swing * 0.25 : swing;
      this.needle += (target - this.needle) * Math.min(1, dt * (this.holding ? 5 : 2.2));
      const inBand = Math.abs(this.needle) < 0.38;
      if (inBand) {
        this.progress += dt * 0.22 * state.scanSpeed;
        this.tickAccum += dt;
        if (this.tickAccum > 0.28) {
          this.tickAccum = 0;
          onTick(this.progress);
        }
      } else {
        this.progress = Math.max(0, this.progress - dt * 0.05);
      }
      if (this.progress >= 1) {
        this.progress = 1;
        return 'done';
      }
      return null;
    },
    // Hazard damage for this scan: 0..hazard%, halved by Perisai Lambung.
    rollDamage(state) {
      const site = siteById(this.siteId);
      let dmg = Math.floor(Math.random() * (site.hazard + 1));
      if (state.shielded) dmg = Math.floor(dmg / 2);
      return dmg;
    },
  };
}
