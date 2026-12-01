// The deer: the valley's peaceful game. They graze by day, flee when
// the keeper comes close, and a spear brings one down for venison —
// the day-time hunt that trades a chase for a real meal. A slain deer
// is replaced after a while, so the hunt never runs dry.
import { DEER, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export function createDeerSet(rng, shrine) {
  const deer = [];
  for (let i = 0; i < 2; i += 1) {
    deer.push(makeDeer(rng, shrine.x + rng.range(-300, 300), shrine.y + rng.range(-300, 300)));
  }
  return deer;
}

function makeDeer(rng, x, y) {
  return {
    x,
    y,
    dir: rng.range(0, Math.PI * 2),
    speed: rng.range(DEER.grazeSpeed * 0.7, DEER.grazeSpeed * 1.3),
    turnTimer: rng.range(2, 6),
    hp: DEER.health,
    maxHp: DEER.health,
    dead: false,
    respawnTimer: 0,
    flash: 0,
  };
}

function respawnSpot(rng, player) {
  // A new deer wanders in from the far side of the valley, away from
  // the keeper, so the hunt restarts without a deer popping up on top
  // of the player.
  let x = rng.range(80, WORLD_WIDTH - 80);
  let y = rng.range(80, WORLD_HEIGHT - 80);
  if (Math.hypot(x - player.x, y - player.y) < 500) {
    x = WORLD_WIDTH - x;
    y = WORLD_HEIGHT - y;
  }
  return { x, y };
}

// Graze, flee, and come back: one step for the whole herd.
export function stepDeerSet(deer, player, dt, rng) {
  for (const d of deer) {
    if (d.dead) {
      d.respawnTimer -= dt;
      if (d.respawnTimer <= 0) {
        const spot = respawnSpot(rng, player);
        const fresh = makeDeer(rng, spot.x, spot.y);
        Object.assign(d, fresh);
      }
      continue;
    }
    d.flash = Math.max(0, d.flash - dt);
    d.turnTimer -= dt;
    const dist = Math.hypot(d.x - player.x, d.y - player.y);
    if (dist < DEER.fleeDistance && player.alive) {
      d.dir = Math.atan2(d.y - player.y, d.x - player.x);
      d.speed = DEER.fleeSpeed;
    } else if (d.turnTimer <= 0) {
      d.dir = rng.range(0, Math.PI * 2);
      d.speed = rng.range(DEER.grazeSpeed * 0.7, DEER.grazeSpeed * 1.3);
      d.turnTimer = rng.range(3, 8);
    }
    d.x += Math.cos(d.dir) * d.speed * dt;
    d.y += Math.sin(d.dir) * d.speed * dt;
    d.x = Math.max(60, Math.min(WORLD_WIDTH - 60, d.x));
    d.y = Math.max(60, Math.min(WORLD_HEIGHT - 60, d.y));
  }
}

// The spear (or axe) takes a deer in front of the player; returns the
// deer hit. A slain deer stays down until its respawn timer runs out.
export function strikeDeer(deer, px, py, faceX, faceY, range) {
  let best = null;
  let bestScore = Infinity;
  for (const d of deer) {
    if (d.dead) continue;
    const dx = d.x - px;
    const dy = d.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist > range + DEER.radius) continue;
    const facing = (dx * faceX + dy * faceY) / (dist || 1);
    if (facing < 0.2) continue;
    const score = dist - facing * 20;
    if (score < bestScore) {
      best = d;
      bestScore = score;
    }
  }
  if (!best) return null;
  best.hp -= 1;
  best.flash = 0.35;
  const kdx = best.x - px;
  const kdy = best.y - py;
  const kdist = Math.hypot(kdx, kdy) || 1;
  best.x += (kdx / kdist) * 22;
  best.y += (kdy / kdist) * 22;
  if (best.hp <= 0) {
    best.dead = true;
    best.respawnTimer = DEER.respawnAfter;
    return { deer: best, slain: true };
  }
  return { deer: best, slain: false };
}

// The nearest living deer in front of the player, without touching
// it — for the "you need a spear" hint when the axe is out.
export function deerInRange(deer, px, py, faceX, faceY, range) {
  let best = null;
  let bestScore = Infinity;
  for (const d of deer) {
    if (d.dead) continue;
    const dx = d.x - px;
    const dy = d.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist > range + DEER.radius) continue;
    const facing = (dx * faceX + dy * faceY) / (dist || 1);
    if (facing < 0.2) continue;
    const score = dist - facing * 20;
    if (score < bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}

export function deerAlive(deer) {
  return deer.filter((d) => !d.dead).length;
}
