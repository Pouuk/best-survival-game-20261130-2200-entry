// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between five screens: title, play, paused, win and game over.
//
// ?seed=N fixes the valley. ?shot=day|night|craft|fight (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { DAY_LENGTH, NIGHT_LENGTH, PLAYER, RECIPES, SCORE, STEP, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { generateWorld } from './world.js';
import {
  ACTION_BUILD_FIRE, ACTION_BUILD_WALL, ACTION_CONFIRM, ACTION_COOK, ACTION_CRAFT_TORCH,
  ACTION_EAT, ACTION_INTERACT, ACTION_MUTE, ACTION_PAUSE, ACTION_ROLL,
  ACTION_TOOL_1, ACTION_TOOL_2, ACTION_TOOL_3, createInput,
} from './input.js';
import { createDayNight, hasWon, isNight, phaseOf, stepDayNight } from './daynight.js';
import { createPlayer, eatBerry, eatMeal, hurtPlayer, movePlayer, selectTool, startRoll, startSwing, stepVitals } from './player.js';
import { createWolfPack, stepWolves, strikeWolf, wolvesAlive } from './wolves.js';
import { canAfford, createInventory, hitNode } from './gather.js';
import { cancelBuild, cookMeal, craftTorch, createBuildState, flashMessage, placeStructure, placementValid, startBuild, stepBuild } from './craft.js';
import { nodeAt } from './world.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createHud } from './hud.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

function createGame(seedValue) {
  const rng = createRandom(seedValue);
  const world = generateWorld(rng);
  const shrine = world.shrine;
  const deer = [];
  for (let i = 0; i < 2; i += 1) {
    deer.push({
      x: shrine.x + rng.range(-300, 300),
      y: shrine.y + rng.range(-300, 300),
      dir: rng.range(0, Math.PI * 2),
      speed: rng.range(14, 26),
      turnTimer: rng.range(2, 6),
    });
  }
  return {
    seed: seedValue,
    rng,
    world,
    player: createPlayer(shrine.x + 60, shrine.y + 110),
    inventory: createInventory(),
    structures: [],
    pack: createWolfPack(),
    clock: createDayNight(rng),
    particles: [],
    floaters: [],
    deer,
    build: createBuildState(),
    mouseWorld: { x: shrine.x + 60, y: shrine.y + 110 },
    mouseScreen: { x: 640, y: 360 },
    camera: { x: 0, y: 0 },
    time: 0,
    screen: SCREEN_TITLE,
    score: 0,
    wolvesDriven: 0,
    gathered: 0,
    audioMuted: false,
    won: false,
  };
}

let state = createGame(seed);
const renderer = createRenderer(canvas);
const hud = createHud(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

function lightsOf(s) {
  const lights = [{ x: s.world.shrine.x, y: s.world.shrine.y, radius: 210 }];
  for (const structure of s.structures) {
    if (structure.kind === 'campfire') lights.push({ x: structure.x, y: structure.y, radius: RECIPES.campfire.light });
  }
  if (s.player.hasTorch) lights.push({ x: s.player.x, y: s.player.y, radius: RECIPES.torch.light });
  return lights;
}

function nearFire(s) {
  const p = s.player;
  for (const light of lightsOf(s)) {
    const warm = light.radius === RECIPES.torch.light ? 170 : 240;
    if (Math.hypot(p.x - light.x, p.y - light.y) < warm) return true;
  }
  return false;
}

function addFloater(s, x, y, text, color) {
  s.floaters.push({ x, y, text, color: color ?? '#ffe1a0', life: 1.4, maxLife: 1.4 });
}

function burst(s, x, y, count, colors, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = s.rng.range(0, Math.PI * 2);
    const v = s.rng.range(speed * 0.4, speed);
    s.particles.push({
      x: x + s.rng.range(-8, 8),
      y: y + s.rng.range(-8, 8),
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 20,
      life: s.rng.range(0.3, 0.8),
      maxLife: 0.8,
      color: s.rng.pick(colors),
      size: s.rng.range(2, 4.5),
    });
  }
}

function stepAmbient(s, dt) {
  // Deer wander and flee the player; birds are only weather here.
  for (const deer of s.deer) {
    deer.turnTimer -= dt;
    const dist = Math.hypot(deer.x - s.player.x, deer.y - s.player.y);
    if (dist < 130) {
      deer.dir = Math.atan2(deer.y - s.player.y, deer.x - s.player.x);
      deer.speed = 90;
    } else if (deer.turnTimer <= 0) {
      deer.dir = s.rng.range(0, Math.PI * 2);
      deer.speed = s.rng.range(14, 26);
      deer.turnTimer = s.rng.range(3, 8);
    }
    deer.x += Math.cos(deer.dir) * deer.speed * dt;
    deer.y += Math.sin(deer.dir) * deer.speed * dt;
    deer.x = Math.max(60, Math.min(WORLD_WIDTH - 60, deer.x));
    deer.y = Math.max(60, Math.min(WORLD_HEIGHT - 60, deer.y));
  }
  for (const pt of s.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  s.particles = s.particles.filter((pt) => pt.life > 0);
  for (const f of s.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  s.floaters = s.floaters.filter((f) => f.life > 0);
}

function stepSim(s, dt) {
  s.time += dt;
  const beforeDay = s.clock.day;
  stepDayNight(s.clock, dt, s.rng);
  if (s.clock.day !== beforeDay && s.screen === SCREEN_PLAY) {
    s.score += SCORE.perDay;
    flashMessage(s.build, `Dawn of day ${Math.min(s.clock.day, 5)} — you survived the night.`);
    announce(`Day ${s.clock.day}.`);
  }
  stepAmbient(s, dt);
  stepBuild(s.build, dt);
  const night = isNight(s.clock);
  const lights = lightsOf(s);
  const fireNear = nearFire(s);
  if (s.screen === SCREEN_PLAY) {
    stepVitals(s.player, dt, fireNear, night);
    // Walls shove wolves back.
    for (const wolf of s.pack.wolves) {
      if (wolf.dead) continue;
      for (const structure of s.structures) {
        if (structure.kind !== 'wall') continue;
        const dx = wolf.x - structure.x;
        const dy = wolf.y - structure.y;
        const d = Math.hypot(dx, dy);
        if (d < 44 && d > 0.01) {
          wolf.x = structure.x + (dx / d) * 44;
          wolf.y = structure.y + (dy / d) * 44;
        }
      }
    }
    const bites = stepWolves(s.pack, dt, s.rng, s.player, lights, night);
    for (const bite of bites) {
      if (hurtPlayer(s.player, bite.damage)) {
        audio.hurt();
        addFloater(s, s.player.x, s.player.y - 26, `-${bite.damage}`, '#ff8a7a');
        burst(s, s.player.x, s.player.y, 6, ['#e14b5a', '#ff8a7a'], 90);
      }
    }
    // Dawn sends the surviving wolves back to the treeline.
    if (phaseOf(s.clock) === 'dawn') {
      for (const wolf of s.pack.wolves) {
        const dx = wolf.x - s.player.x;
        const dy = wolf.y - s.player.y;
        const d = Math.hypot(dx, dy) || 1;
        wolf.x += (dx / d) * 60 * dt;
        wolf.y += (dy / d) * 60 * dt;
        if (d > 900) wolf.dead = true;
      }
      s.pack.wolves = s.pack.wolves.filter((w) => !w.dead);
    }
    audio.setNight(night);
    audio.setFire(fireNear);
    if (!s.player.alive) {
      s.screen = SCREEN_OVER;
      announce(`The ember died. Score ${s.score}.`);
    } else if (hasWon(s.clock)) {
      s.screen = SCREEN_WIN;
      s.won = true;
      audio.win();
      announce(`The vale endures. Score ${s.score}.`);
    }
  } else {
    // On the title screen the valley still breathes.
    stepWolves(s.pack, dt, s.rng, s.player, lights, false);
  }
}

// One click: build placement, a spear/axe swing at a wolf, or a swing at
// the nearest node toward the mouse. `click` is the canvas-pixel position
// where the mouse was pressed, so the action lands where the player aimed.
function handleClick(s, input, click) {
  const p = s.player;
  if (!p.alive) return;
  const mx = s.camera.x + click.x;
  const my = s.camera.y + click.y;
  if (s.build.mode) {
    s.build.valid = placementValid(s.build, mx, my, s.world, s.structures);
    if (!s.build.valid) {
      flashMessage(s.build, 'Cannot build there.');
      return;
    }
    const placed = placeStructure(s.build, s.inventory, s.structures, s.build.mode, mx, my);
    if (placed) {
      s.score += SCORE.perStructure;
      audio.build();
      burst(s, mx, my, 10, ['#c9a06a', '#8a6a42', '#e8dcc0'], 80);
      addFloater(s, mx, my - 24, s.build.mode === 'campfire' ? 'Campfire lit' : 'Wall raised', '#ffe1a0');
      flashMessage(s.build, s.build.mode === null ? '' : '');
    } else {
      flashMessage(s.build, 'Not enough gathered yet.');
    }
    return;
  }
  const faceX = mx - p.x;
  const faceY = my - p.y;
  const faceLen = Math.hypot(faceX, faceY) || 1;
  p.faceX = faceX / faceLen;
  p.faceY = faceY / faceLen;
  const range = p.tool === 'spear' ? PLAYER.attackRange + 14 : PLAYER.attackRange;
  const hit = strikeWolf(s.pack, p.x, p.y, p.faceX, p.faceY, range);
  if (hit) {
    if (!startSwing(p, hit.wolf)) return;
    burst(s, hit.wolf.x, hit.wolf.y, 8, ['#ff7a30', '#ffb347', '#2b2b36'], 110);
    if (hit.slain) {
      s.inventory.ember += 2;
      s.wolvesDriven += 1;
      s.score += SCORE.perWolf;
      addFloater(s, hit.wolf.x, hit.wolf.y - 24, '+2 ember', '#ffb347');
      audio.pickup();
    } else {
      audio.chop();
    }
    return;
  }
  const node = nodeAt(s.world.nodes, mx, my, PLAYER.gatherRange);
  if (node) {
    if (!startSwing(p, node)) return;
    const gained = hitNode(node, s.inventory);
    audio.chop();
    burst(s, node.x, node.y, node.kind === 'tree' ? 8 : 6, ['#8a6a42', '#5da244', '#c9a06a'], 80);
    if (gained) {
      s.gathered += 1;
      s.score += SCORE.perGather;
      const label = Object.entries(gained).map(([k, v]) => `+${v} ${k}`).join(' ');
      addFloater(s, node.x, node.y - 24, label, '#ffe1a0');
      audio.pickup();
    }
  } else if (startSwing(p, null)) {
    audio.chop();
  }
}

function handleActions(s, input) {
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    s.audioMuted = audio.toggleMute();
  }
  if (s.screen === SCREEN_TITLE || s.screen === SCREEN_OVER || s.screen === SCREEN_WIN) {
    if (actions & ACTION_CONFIRM) {
      state = createGame(seed);
      state.screen = SCREEN_PLAY;
      announce('Playing. Gather by day, build by dusk, hold the fire at night.');
    }
    return;
  }
  if (actions & ACTION_PAUSE) {
    if (s.screen === SCREEN_PLAY) {
      s.screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (s.screen === SCREEN_PAUSED) {
      s.screen = SCREEN_PLAY;
      announce('Playing.');
    }
    return;
  }
  if (s.screen !== SCREEN_PLAY) return;
  if (actions & ACTION_ROLL) {
    startRoll(s.player, input.move());
  }
  if (actions & ACTION_TOOL_1) selectTool(s.player, 0);
  if (actions & ACTION_TOOL_2) selectTool(s.player, 1);
  if (actions & ACTION_TOOL_3) selectTool(s.player, 2);
  if (actions & ACTION_INTERACT) {
    if (eatBerry(s.player, s.inventory)) {
      audio.pickup();
      addFloater(s, s.player.x, s.player.y - 26, '+14 hunger', '#8aff9a');
    } else if (eatMeal(s.player, s.inventory)) {
      audio.pickup();
      addFloater(s, s.player.x, s.player.y - 26, '+42 hunger', '#8aff9a');
    } else {
      flashMessage(s.build, 'Nothing to eat — gather berries first.');
    }
  }
  if (actions & ACTION_EAT) {
    if (eatMeal(s.player, s.inventory)) {
      audio.pickup();
      addFloater(s, s.player.x, s.player.y - 26, '+42 hunger', '#8aff9a');
    } else {
      flashMessage(s.build, 'No cooked meal yet — cook one at a fire (M).');
    }
  }
  if (actions & ACTION_BUILD_FIRE) {
    if (canAfford(s.inventory, RECIPES.campfire.cost)) startBuild(s.build, 'campfire');
    else flashMessage(s.build, 'Campfire needs 5 wood + 3 stone.');
  }
  if (actions & ACTION_BUILD_WALL) {
    if (canAfford(s.inventory, RECIPES.wall.cost)) startBuild(s.build, 'wall');
    else flashMessage(s.build, 'A wall needs 4 wood.');
  }
  if (actions & ACTION_CRAFT_TORCH) {
    if (s.player.hasTorch) flashMessage(s.build, 'You already carry a torch.');
    else if (craftTorch(s.player, s.inventory)) {
      audio.build();
      flashMessage(s.build, 'Torch crafted — press 3 to carry its light.');
    } else {
      flashMessage(s.build, 'A torch needs 2 wood + 1 ember.');
    }
  }
  if (actions & ACTION_COOK) {
    if (cookMeal(s.inventory, nearFire(s))) {
      audio.build();
      addFloater(s, s.player.x, s.player.y - 26, '+1 cooked meal', '#ffe1a0');
    } else if (!nearFire(s)) {
      flashMessage(s.build, 'Cook at a fire — build a campfire (F) first.');
    } else {
      flashMessage(s.build, 'A meal needs 2 berries.');
    }
  }
  const click = input.takeClick();
  if (click) {
    audio.unlock();
    handleClick(s, input, click);
  }
}

function runShot(name) {
  const sceneState = state;
  const step = (dt) => stepSim(sceneState, dt);
  stageShot(name, sceneState, step);
  // Staged frames are past the opening hints: the help bar stays off so
  // the screenshots show the game, not the tutorial.
  sceneState.time = 20;
  let painted = 0;
  function paint() {
    renderer.draw(sceneState, SCREEN_PLAY);
    hud.draw(sceneState, SCREEN_PLAY);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // The mouse lives in world coordinates for aiming and building.
    state.camera = renderer.cameraFor(state);
    const mouse = input.mouse();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    state.mouseScreen.x = mouse.x;
    state.mouseScreen.y = mouse.y;
    state.mouseWorld.x = state.camera.x + mouse.x;
    state.mouseWorld.y = state.camera.y + mouse.y;
    if (state.build.mode) {
      state.build.ghostX = state.mouseWorld.x;
      state.build.ghostY = state.mouseWorld.y;
      state.build.valid = placementValid(state.build, state.mouseWorld.x, state.mouseWorld.y, state.world, state.structures);
    }
    handleActions(state, input);
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_PLAY) {
      const move = state.screen === SCREEN_PLAY ? input.move() : { x: 0, y: 0 };
      while (accumulator >= STEP && (state.screen === SCREEN_TITLE || state.screen === SCREEN_PLAY)) {
        if (state.screen === SCREEN_PLAY) movePlayer(state.player, move, STEP);
        stepSim(state, STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // Keep the player inside the valley.
    state.player.x = Math.max(24, Math.min(WORLD_WIDTH - 24, state.player.x));
    state.player.y = Math.max(24, Math.min(WORLD_HEIGHT - 24, state.player.y));
    renderer.draw(state, state.screen);
    hud.draw(state, state.screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberkeep. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

// A handle for the headless playtest: window.__emberkeep exposes the live
// state (read-only use in tests; the game itself never calls the network).
window.__emberkeep = {
  get state() {
    return state;
  },
  wolvesAlive() {
    return wolvesAlive(state.pack);
  },
  screen() {
    return state.screen;
  },
};

if (shot) runShot(shot);
else runGame();
