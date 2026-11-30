// Spike traps: wood and stone sharpened into a pit that bites back.
// A trap sits on the ground where the keeper puts it, hurts any wolf
// that steps on it, and breaks after a few hits — wood and stone spent
// to hold the line while the keeper is elsewhere.
import { TRAP } from './config.js';

export function createTraps() {
  return { traps: [] };
}

export function placeTrap(traps, x, y) {
  const trap = { kind: 'trap', x, y, charges: TRAP.charges, armed: true };
  traps.traps.push(trap);
  return trap;
}

// A wolf that walks onto an armed trap takes a spike hit and is shoved
// back off the stakes; the trap loses a charge and breaks when it has
// none left. Returns one event per hit, for the game loop to turn into
// floaters, sound and score.
export function stepTraps(traps, pack) {
  const events = [];
  for (const trap of traps.traps) {
    if (!trap.armed) continue;
    for (const wolf of pack.wolves) {
      if (wolf.dead) continue;
      const d = Math.hypot(wolf.x - trap.x, wolf.y - trap.y);
      if (d >= TRAP.radius + wolf.radius) continue;
      wolf.hp -= TRAP.damage;
      wolf.flash = 0.35;
      // Shove the wolf back off the spikes.
      const dx = wolf.x - trap.x;
      const dy = wolf.y - trap.y;
      const dd = Math.hypot(dx, dy) || 1;
      wolf.x += (dx / dd) * 30;
      wolf.y += (dy / dd) * 30;
      trap.charges -= 1;
      const broke = trap.charges <= 0;
      if (broke) trap.armed = false;
      const slain = wolf.hp <= 0;
      if (slain) wolf.dead = true;
      events.push({ type: 'trap', wolf, trap, damage: TRAP.damage, broke, slain });
    }
  }
  traps.traps = traps.traps.filter((t) => t.armed);
  return events;
}
