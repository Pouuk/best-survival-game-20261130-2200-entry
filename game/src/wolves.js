// The shade-wolves: they spawn at the treeline after dark, hunt the
// player, and will not step into firelight. A slain wolf drops ember,
// so fighting at night is how a keeper earns fuel. From night two the
// pack sends its alpha — bigger, tougher, ember-eyed.
import { WOLF, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { createAlpha } from './alpha.js';

export function createWolfPack() {
  return { wolves: [], spawnedTonight: 0, spawnTimer: 2, alphaSpawnedNight: 0 };
}

function makeWolf(rng, x, y) {
  return {
    x,
    y,
    hp: WOLF.health,
    maxHp: WOLF.health,
    radius: WOLF.radius,
    speed: WOLF.speed,
    huntSpeed: WOLF.huntSpeed,
    biteDamage: WOLF.biteDamage,
    emberDrop: WOLF.emberDrop,
    biteCooldown: 0,
    phase: rng.range(0, Math.PI * 2),
    state: 'hunt',
    flash: 0,
    dead: false,
    alpha: false,
  };
}

function edgeSpawn(rng, player) {
  // Spawn beyond the screen edge, on the side away from the player.
  const side = rng.int(0, 3);
  const margin = 120;
  let x;
  let y;
  if (side === 0) { x = rng.range(60, WORLD_WIDTH - 60); y = 60; }
  else if (side === 1) { x = rng.range(60, WORLD_WIDTH - 60); y = WORLD_HEIGHT - 60; }
  else if (side === 2) { x = 60; y = rng.range(60, WORLD_HEIGHT - 60); }
  else { x = WORLD_WIDTH - 60; y = rng.range(60, WORLD_HEIGHT - 60); }
  if (Math.hypot(x - player.x, y - player.y) < 500) {
    x = WORLD_WIDTH - x;
    y = WORLD_HEIGHT - y;
  }
  return { x, y };
}

export function stepWolves(pack, dt, rng, player, lights, night, day) {
  // Spawn a few wolves through the night, never during the day.
  if (night && pack.spawnedTonight < WOLF.spawnPerNight) {
    pack.spawnTimer -= dt;
    if (pack.spawnTimer <= 0) {
      const spot = edgeSpawn(rng, player);
      pack.wolves.push(makeWolf(rng, spot.x, spot.y));
      pack.spawnedTonight += 1;
      pack.spawnTimer = rng.range(7, 14);
    }
  } else if (!night) {
    pack.spawnedTonight = 0;
    pack.spawnTimer = 2;
  }
  // The alpha comes once a night, from night two on, at nightfall.
  if (night && day >= 2 && pack.alphaSpawnedNight !== day) {
    pack.alphaSpawnedNight = day;
    const spot = edgeSpawn(rng, player);
    pack.wolves.push(createAlpha(rng, spot.x, spot.y));
  }

  const events = [];
  for (const wolf of pack.wolves) {
    if (wolf.dead) continue;
    wolf.biteCooldown = Math.max(0, wolf.biteCooldown - dt);
    wolf.flash = Math.max(0, wolf.flash - dt);
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Firelight pushes them back: they circle the edge of the light.
    let blocked = false;
    for (const light of lights) {
      const ld = Math.hypot(wolf.x - light.x, wolf.y - light.y);
      if (ld < light.radius + WOLF.fireAvoid * 0.4) {
        blocked = true;
        // Slide sideways around the lit circle instead of charging in.
        const lx = (wolf.x - light.x) / (ld || 1);
        const ly = (wolf.y - light.y) / (ld || 1);
        wolf.x += (-ly * wolf.speed * 0.7 + lx * wolf.speed * 0.5) * dt;
        wolf.y += (lx * wolf.speed * 0.7 + ly * wolf.speed * 0.5) * dt;
        break;
      }
    }
    if (blocked) continue;
    if (!player.alive) {
      wolf.state = 'prowl';
      wolf.x += Math.cos(wolf.phase) * wolf.speed * 0.3 * dt;
      wolf.y += Math.sin(wolf.phase) * wolf.speed * 0.3 * dt;
      continue;
    }
    const speed = dist > 320 ? wolf.huntSpeed : wolf.speed;
    wolf.state = dist < 60 ? 'lunge' : 'hunt';
    wolf.x += (dx / dist) * speed * dt;
    wolf.y += (dy / dist) * speed * dt;
    if (dist < wolf.radius + 18 && wolf.biteCooldown <= 0) {
      wolf.biteCooldown = WOLF.biteCooldown;
      events.push({ type: 'bite', wolf, damage: wolf.biteDamage });
    }
  }
  pack.wolves = pack.wolves.filter((w) => !w.dead);
  return events;
}

// The spear (or axe) hits a wolf in front of the player; returns the wolf hit.
export function strikeWolf(pack, px, py, faceX, faceY, range) {
  let best = null;
  let bestScore = Infinity;
  for (const wolf of pack.wolves) {
    if (wolf.dead) continue;
    const dx = wolf.x - px;
    const dy = wolf.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist > range + wolf.radius) continue;
    const facing = (dx * faceX + dy * faceY) / (dist || 1);
    if (facing < 0.2) continue;
    const score = dist - facing * 20;
    if (score < bestScore) {
      best = wolf;
      bestScore = score;
    }
  }
  if (!best) return null;
  best.hp -= 1;
  best.flash = 0.35;
  // The hit lands hard: the wolf is knocked back off its feet.
  const kdx = best.x - px;
  const kdy = best.y - py;
  const kdist = Math.hypot(kdx, kdy) || 1;
  const shove = best.alpha ? 14 : 26;
  best.x += (kdx / kdist) * shove;
  best.y += (kdy / kdist) * shove;
  if (best.hp <= 0) {
    best.dead = true;
    return { wolf: best, slain: true };
  }
  return { wolf: best, slain: false };
}

export function wolvesAlive(pack) {
  return pack.wolves.filter((w) => !w.dead).length;
}
