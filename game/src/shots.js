// The screenshot scenes behind ?shot=day|night|craft|fight. Each one
// stages the real game — the same world, the same renderer — then plays
// it forward a few fixed steps, so the frame is what a real game looks
// like and the same seed always gives the same frame.
import { DAY_LENGTH, NIGHT_LENGTH, PLAYER, WOLF } from './config.js';
import { createAlpha } from './alpha.js';
import { placeTrap } from './traps.js';
import { SCREEN_PLAY } from './hud.js';

function nearestNodeOf(state, kind, nearX, nearY) {
  let best = null;
  let bestDist = Infinity;
  for (const node of state.world.nodes) {
    if (!node.alive || node.kind !== kind) continue;
    const d = Math.hypot(node.x - nearX, node.y - nearY);
    if (d < bestDist) {
      best = node;
      bestDist = d;
    }
  }
  return best;
}

function putPlayerNear(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.mouseWorld.x = x + 60;
  state.mouseWorld.y = y - 20;
}

function addCampfire(state, x, y) {
  state.structures.push({ kind: 'campfire', x, y, built: 0, hp: 999 });
}

function addWall(state, x, y) {
  state.structures.push({ kind: 'wall', x, y, built: 0, hp: 5 });
}

function addBrazier(state, x, y) {
  state.structures.push({ kind: 'brazier', x, y, built: 0, hp: 999 });
}

// A deer placed for the frame: grazing, full health, in view.
function addDeer(state, x, y) {
  state.deer.push({
    x, y, dir: state.rng.range(0, Math.PI * 2), speed: 18,
    turnTimer: 5, hp: 2, maxHp: 2, dead: false, respawnTimer: 0, flash: 0,
  });
}

function addWolf(state, x, y) {
  const wolf = {
    x, y, hp: WOLF.health, maxHp: WOLF.health, radius: WOLF.radius,
    speed: WOLF.speed, huntSpeed: WOLF.huntSpeed, biteDamage: WOLF.biteDamage,
    emberDrop: WOLF.emberDrop, biteCooldown: 0, phase: state.rng.range(0, 6),
    state: 'hunt', flash: 0, dead: false, alpha: false,
  };
  state.pack.wolves.push(wolf);
  return wolf;
}

// The alpha, staged in view with ember eyes and a health bar already showing.
function addAlpha(state, x, y) {
  const alpha = createAlpha(state.rng, x, y);
  state.pack.wolves.push(alpha);
  return alpha;
}

function addTrap(state, x, y) {
  return placeTrap(state.traps, x, y);
}

// A floating label, set after the settle so it is still bright when the
// frame is taken.
function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color ?? '#ffe1a0', life: 1.4, maxLife: 1.4 });
}

function burstEmbers(state, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: x + state.rng.range(-14, 14),
      y: y + state.rng.range(-14, 14),
      vx: state.rng.range(-60, 60),
      vy: state.rng.range(-90, -10),
      life: state.rng.range(0.4, 0.9),
      maxLife: 0.9,
      color: state.rng.pick(['#ffb347', '#ff7a30', '#ffd678', '#ff5a30']),
      size: state.rng.range(2, 4.5),
    });
  }
}

function burstChips(state, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x: x + state.rng.range(-10, 10),
      y: y + state.rng.range(-10, 10),
      vx: state.rng.range(-70, 70),
      vy: state.rng.range(-40, 40),
      life: state.rng.range(0.3, 0.7),
      maxLife: 0.7,
      color: state.rng.pick(['#8a6a42', '#c9a06a', '#5da244']),
      size: state.rng.range(2, 4),
    });
  }
}

function settle(state, step, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) step(1 / 60);
}

export function stageShot(name, state, step) {
  const shrine = state.world.shrine;
  state.screen = SCREEN_PLAY;
  state.time = 0;

  if (name === 'night') {
    // Deep night: the brazier blazing as the brightest light on the
    // map, the alpha closing in with two wolves behind it, rain soaking
    // the ground, fireflies out.
    state.clock.day = 2;
    state.clock.time = DAY_LENGTH + 14;
    state.clock.rain = 0.85;
    state.clock.rainTimer = 20;
    state.weather.wet = 0.8;
    state.player.health = 72;
    state.player.hunger = 58;
    state.player.hasTorch = true;
    state.player.hasLantern = true;
    state.player.tool = 'torch';
    state.deerHunted = 1; // day 2's quest reads as done in this frame
    Object.assign(state.inventory, { wood: 9, stone: 6, berries: 5, ember: 5, fiber: 2, meals: 1, bandages: 1, venison: 1, fish: 1 });
    putPlayerNear(state, shrine.x + 40, shrine.y + 90);
    addCampfire(state, shrine.x - 60, shrine.y + 60);
    addBrazier(state, shrine.x + 150, shrine.y - 40);
    addTrap(state, shrine.x + 60, shrine.y + 150);
    // The alpha in view, already hurt so its health bar shows; two
    // wolves off-screen so the red edge arrows point at them. The
    // alpha stands close to the brazier, so its ember-tipped fur
    // catches the firelight.
    const alpha = addAlpha(state, shrine.x + 200, shrine.y + 10);
    alpha.hp = 5;
    const hurt = addWolf(state, shrine.x + 130, shrine.y + 170);
    hurt.hp = 2;
    addWolf(state, shrine.x - 150, shrine.y + 170);
    addWolf(state, shrine.x + 900, shrine.y + 500);
    // Far to the left at mid-height, so its edge arrow lands clear of
    // the health bar at the top of the screen.
    addWolf(state, shrine.x - 850, shrine.y + 250);
    // The night's alpha is already in the scene, so the game must not
    // send a second one while the frame settles.
    state.pack.alphaSpawnedNight = 2;
    state.score = 140;
    state.wolvesDriven = 2;
    settle(state, step, 1.2);
    // Fresh embers, so the fire is still spitting when the frame is taken.
    burstEmbers(state, shrine.x - 60, shrine.y + 60, 10);
    return;
  }

  if (name === 'craft') {
    // Midday building: the brazier ghost at the mouse, a trap already
    // set by the wall, the panel open with the new recipes, a deer
    // grazing behind the keeper, gathered piles in the pack.
    state.clock.day = 1;
    state.clock.time = 46;
    state.player.health = 96;
    state.player.hunger = 81;
    Object.assign(state.inventory, { wood: 12, stone: 8, berries: 6, ember: 5, fiber: 4, meals: 0, bandages: 1, venison: 2, fish: 2, roast: 1 });
    addCampfire(state, shrine.x - 70, shrine.y + 40);
    addWall(state, shrine.x + 130, shrine.y + 120);
    addWall(state, shrine.x + 60, shrine.y + 160);
    addTrap(state, shrine.x + 190, shrine.y + 60);
    addDeer(state, shrine.x - 260, shrine.y + 30);
    putPlayerNear(state, shrine.x + 30, shrine.y + 130);
    state.build.mode = 'brazier';
    state.build.ghostX = shrine.x + 230;
    state.build.ghostY = shrine.y + 110;
    state.build.valid = true;
    state.mouseWorld.x = state.build.ghostX;
    state.mouseWorld.y = state.build.ghostY;
    state.score = 85;
    settle(state, step, 0.8);
    burstChips(state, shrine.x + 130, shrine.y + 120, 6);
    return;
  }

  if (name === 'fight') {
    // Dusk combat: spear out, the alpha at arm's length, embers flying,
    // health low and the red pulse closing in — and the hunt's pay-off
    // still showing: a fish just caught, a deer grazing behind the line.
    state.clock.day = 3;
    state.clock.time = DAY_LENGTH - 3;
    state.player.health = 26;
    state.player.hunger = 41;
    state.player.hasTorch = true;
    state.player.hasLantern = true;
    state.player.tool = 'spear';
    Object.assign(state.inventory, { wood: 7, stone: 5, berries: 2, ember: 4, fiber: 1, meals: 1, bandages: 1, venison: 2, fish: 1 });
    putPlayerNear(state, shrine.x - 40, shrine.y + 80);
    addCampfire(state, shrine.x - 130, shrine.y + 30);
    // Day 3's quest — a brazier already raised — reads as done here.
    addBrazier(state, shrine.x - 220, shrine.y - 80);
    addWall(state, shrine.x + 90, shrine.y + 140);
    addTrap(state, shrine.x + 40, shrine.y + 160);
    addDeer(state, shrine.x + 320, shrine.y - 60);
    const wolfX = state.player.x + 72;
    const wolfY = state.player.y - 10;
    const alpha = addAlpha(state, wolfX, wolfY);
    alpha.hp = 5;
    addWolf(state, shrine.x + 260, shrine.y + 200);
    // A second wolf closes in from the right, under the lantern light.
    addWolf(state, state.player.x + 150, state.player.y + 70);
    // The night's alpha is already in the scene, so the game must not
    // send a second one while the frame settles.
    state.pack.alphaSpawnedNight = 3;
    state.player.faceX = 1;
    state.player.faceY = 0;
    state.mouseWorld.x = wolfX;
    state.mouseWorld.y = wolfY;
    state.score = 260;
    state.wolvesDriven = 3;
    settle(state, step, 0.5);
    // The swing, the damage number and the embers are set after the
    // settle, so the frame catches the thrust mid-swing.
    state.player.swingTime = 0.2;
    state.player.swingCooldown = 0.1;
    addFloater(state, wolfX, wolfY - 26, '-1', '#ff5a4a');
    addFloater(state, state.player.x - 30, state.player.y + 46, '+1 fish', '#8aff9a');
    burstEmbers(state, wolfX, wolfY, 16);
    burstEmbers(state, shrine.x - 130, shrine.y + 30, 8);
    return;
  }

  // 'day' (and any unknown name): bright morning by the pond — the
  // keeper chopping a tree at the water's edge, a deer grazing nearby,
  // a fish leaping in the pond, a campfire, a wall and a spike trap
  // already up, a wolf watching from the treeline.
  state.clock.day = 1;
  state.clock.time = 38;
  state.player.health = 100;
  state.player.hunger = 88;
  state.player.hasLantern = true; // the cover: the keeper walks with a lantern
  Object.assign(state.inventory, { wood: 6, stone: 2, berries: 4, ember: 1, fiber: 2, meals: 0, bandages: 0, venison: 1, fish: 1 });
  const pond = state.world.pond;
  addCampfire(state, pond.x + 150, pond.y - 110);
  addWall(state, pond.x + 330, pond.y + 30);
  addTrap(state, pond.x + 380, pond.y - 90);
  addDeer(state, pond.x + 340, pond.y - 150);
  // A second deer drinks at the pond's far edge, under the reeds.
  addDeer(state, pond.x + 420, pond.y + 80);
  const tree = nearestNodeOf(state, 'tree', pond.x + 240, pond.y - 60);
  if (tree) {
    tree.hp = 2;
    putPlayerNear(state, tree.x - 46, tree.y + 26);
    state.player.faceX = 0.8;
    state.player.faceY = -0.6;
    state.player.tool = 'axe';
    state.mouseWorld.x = tree.x;
    state.mouseWorld.y = tree.y;
  } else {
    putPlayerNear(state, pond.x + 230, pond.y - 40);
  }
  // A wolf watches from the treeline, close enough to read as a threat —
  // already hurt, so its health bar shows.
  const watcher = addWolf(state, state.player.x + 310, state.player.y - 190);
  watcher.hp = 2;
  state.score = 12;
  settle(state, step, 1.0);
  // The line is in the water and a fish is leaping, set after the
  // settle so the frame catches both mid-action.
  state.fishing.mode = 'waiting';
  state.fishing.timer = 2.5;
  state.fishing.castX = pond.x + 40;
  state.fishing.castY = pond.y - 10;
  state.fishing.jumps.push({ x: pond.x - 60, y: pond.y + 20, t: 0.35, maxT: 0.7 });
  // A second fish leaps further out, so the pond reads alive.
  state.fishing.jumps.push({ x: pond.x + 90, y: pond.y + 40, t: 0.2, maxT: 0.7 });
  // The swing, the chips and the pickup label are set after the settle,
  // so the frame catches the chop mid-swing.
  state.player.swingTime = 0.2;
  state.player.swingCooldown = 0.1;
  addFloater(state, state.player.x + 30, state.player.y - 30, '+1 Wood', '#ffe1a0');
  if (tree) burstChips(state, tree.x, tree.y, 10);
}
