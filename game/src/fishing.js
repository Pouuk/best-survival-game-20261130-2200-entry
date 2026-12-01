// Fishing the pond: stand on the shore, press E to cast, wait for the
// tug, and press E again while the fish is biting. A caught fish
// grills into a fine meal at any fire. Fish leap out of the pond on
// their own, so the water reads as alive even before the first cast.
import { FISH } from './config.js';

export function createFishing() {
  return {
    mode: 'idle', // 'idle' | 'waiting' | 'bite'
    timer: 0,
    castX: 0,
    castY: 0,
    jumps: [], // {x, y, t, maxT} leaping fish, drawn by the renderer
    jumpTimer: 1.5,
  };
}

// True when the keeper stands on the shore: close to the pond's edge,
// not wading in its middle and not far away on the grass.
export function nearPondEdge(player, pond) {
  const nx = (player.x - pond.x) / (pond.rx + 40);
  const ny = (player.y - pond.y) / (pond.ry + 40);
  const d = Math.hypot(nx, ny);
  return d > 0.7 && d < 1.3;
}

// The cast lands on the water, on the player's side of the pond.
export function startCast(fishing, player, pond, rng) {
  const dx = pond.x - player.x;
  const dy = pond.y - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  const reach = Math.min(dist * 0.55, 130);
  fishing.castX = player.x + (dx / dist) * reach;
  fishing.castY = player.y + (dy / dist) * reach;
  fishing.mode = 'waiting';
  fishing.timer = rng.range(FISH.castWaitMin, FISH.castWaitMax);
  return true;
}

// One step: the bite arrives, the bite window closes, and fish keep
// leaping in the pond. Returns events for the game loop to answer.
export function stepFishing(fishing, pond, dt, rng) {
  const events = [];
  if (fishing.mode === 'waiting') {
    fishing.timer -= dt;
    if (fishing.timer <= 0) {
      fishing.mode = 'bite';
      fishing.timer = FISH.biteWindow;
      fishing.jumps.push({ x: fishing.castX, y: fishing.castY, t: 0, maxT: 0.7 });
      events.push({ type: 'bite', x: fishing.castX, y: fishing.castY });
    }
  } else if (fishing.mode === 'bite') {
    fishing.timer -= dt;
    if (fishing.timer <= 0) {
      fishing.mode = 'idle';
      events.push({ type: 'escaped' });
    }
  }
  // A fish leaps somewhere in the pond every few seconds.
  fishing.jumpTimer -= dt;
  if (fishing.jumpTimer <= 0) {
    fishing.jumpTimer = rng.range(FISH.jumpEveryMin, FISH.jumpEveryMax);
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(0.1, 0.75);
    fishing.jumps.push({
      x: pond.x + Math.cos(a) * pond.rx * r,
      y: pond.y + Math.sin(a) * pond.ry * r,
      t: 0,
      maxT: 0.7,
    });
  }
  for (const jump of fishing.jumps) jump.t += dt;
  fishing.jumps = fishing.jumps.filter((j) => j.t < j.maxT);
  return events;
}

// Strike while the fish is biting: one fish in the creel, line reeled in.
export function catchFish(fishing) {
  if (fishing.mode !== 'bite') return false;
  fishing.mode = 'idle';
  return true;
}
