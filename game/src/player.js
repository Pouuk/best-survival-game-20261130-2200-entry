// Wren, keeper of the ember-shrine: movement, the dodge-roll, tools,
// health and hunger. The player never reads the world directly; the
// game loop hands it the facts it needs (near fire, near node, wolves).
import { PLAYER, TOOLS } from './config.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    faceX: 0,
    faceY: 1,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    tool: 'axe',
    hasTorch: false,
    hasLantern: false,
    rollTime: 0,
    rollCooldown: 0,
    swingTime: 0,
    swingCooldown: 0,
    swingTarget: null,
    hurtFlash: 0,
    steps: 0,
    moving: false,
    alive: true,
  };
}

export function movePlayer(player, move, dt) {
  if (!player.alive) return;
  const len = Math.hypot(move.x, move.y);
  if (player.rollTime > 0) {
    player.rollTime -= dt;
    player.x += player.vx * PLAYER.rollSpeed * dt;
    player.y += player.vy * PLAYER.rollSpeed * dt;
    return;
  }
  if (len > 0) {
    const nx = move.x / len;
    const ny = move.y / len;
    player.x += nx * PLAYER.speed * dt;
    player.y += ny * PLAYER.speed * dt;
    player.faceX = nx;
    player.faceY = ny;
    player.steps += dt * 9;
    player.moving = true;
  } else {
    player.moving = false;
  }
  player.rollCooldown = Math.max(0, player.rollCooldown - dt);
  player.swingTime = Math.max(0, player.swingTime - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
}

export function startRoll(player, move) {
  if (player.rollCooldown > 0 || player.rollTime > 0 || !player.alive) return false;
  const len = Math.hypot(move.x, move.y);
  const dx = len > 0 ? move.x / len : player.faceX;
  const dy = len > 0 ? move.y / len : player.faceY;
  player.vx = dx;
  player.vy = dy;
  player.rollTime = PLAYER.rollTime;
  player.rollCooldown = PLAYER.rollCooldown;
  return true;
}

export function startSwing(player, target) {
  if (player.swingCooldown > 0 || !player.alive) return false;
  player.swingTime = PLAYER.swingTime;
  player.swingCooldown = PLAYER.swingCooldown;
  player.swingTarget = target;
  return true;
}

export function selectTool(player, index) {
  const tool = TOOLS[index];
  if (!tool) return;
  if (tool === 'torch' && !player.hasTorch) return;
  player.tool = tool;
}

// Hunger ticks down; an empty belly and a cold night away from fire eat health.
export function stepVitals(player, dt, nearFire, night) {
  if (!player.alive) return;
  player.hunger = Math.max(0, player.hunger - PLAYER.hungerDrain * dt);
  if (player.hunger <= 0) {
    player.health -= PLAYER.starveDamage * dt;
  }
  if (night && !nearFire) {
    player.health -= PLAYER.coldDamage * dt;
  }
  if (player.health <= 0) {
    player.health = 0;
    player.alive = false;
  }
}

export function eatBerry(player, inventory) {
  if (inventory.berries <= 0 || player.hunger >= PLAYER.maxHunger) return false;
  inventory.berries -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + PLAYER.berryHeal);
  return true;
}

export function eatMeal(player, inventory) {
  if (inventory.meals <= 0 || player.hunger >= PLAYER.maxHunger) return false;
  inventory.meals -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + PLAYER.mealHeal);
  return true;
}

export function eatRoast(player, inventory) {
  if (inventory.roast <= 0 || player.hunger >= PLAYER.maxHunger) return false;
  inventory.roast -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + PLAYER.roastHeal);
  return true;
}

export function eatGrilled(player, inventory) {
  if (inventory.grilled <= 0 || player.hunger >= PLAYER.maxHunger) return false;
  inventory.grilled -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + PLAYER.grilledHeal);
  return true;
}

// Eat the best food in the pack first: roast, then grilled fish, then
// a cooked meal, then a raw berry. Returns what was eaten, or null.
export function eatBestFood(player, inventory) {
  if (player.hunger >= PLAYER.maxHunger) return null;
  if (eatRoast(player, inventory)) return { key: 'roast', heal: PLAYER.roastHeal };
  if (eatGrilled(player, inventory)) return { key: 'grilled', heal: PLAYER.grilledHeal };
  if (eatMeal(player, inventory)) return { key: 'meal', heal: PLAYER.mealHeal };
  if (eatBerry(player, inventory)) return { key: 'berry', heal: PLAYER.berryHeal };
  return null;
}

export function hurtPlayer(player, damage) {
  if (!player.alive || player.rollTime > 0) return false;
  player.health = Math.max(0, player.health - damage);
  player.hurtFlash = 0.35;
  if (player.health <= 0) player.alive = false;
  return true;
}
