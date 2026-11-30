// The alpha wolf: one per night from night two, bigger, tougher, its
// eyes burning ember-orange. It answers a keeper who holds the fire
// with brute force, and a slain alpha pays two ember — the same fuel a
// night of fighting earns, for a much harder fight.
import { ALPHA } from './config.js';

export function createAlpha(rng, x, y) {
  return {
    x,
    y,
    hp: ALPHA.health,
    maxHp: ALPHA.health,
    radius: ALPHA.radius,
    speed: ALPHA.speed,
    huntSpeed: ALPHA.huntSpeed,
    biteDamage: ALPHA.biteDamage,
    biteCooldown: ALPHA.biteCooldown,
    emberDrop: ALPHA.emberDrop,
    phase: rng.range(0, Math.PI * 2),
    state: 'hunt',
    flash: 0,
    dead: false,
    alpha: true,
  };
}
