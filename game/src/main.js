// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between five screens: title, play, paused, win and game over.
//
// ?seed=N fixes the valley. ?shot=day|night|craft|fight (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { DAY_LENGTH, DEER, NIGHT_LENGTH, PLAYER, RECIPES, SCORE, STEP, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { createRandom } from './random.js';
import { generateWorld } from './world.js';
import {
  ACTION_BUILD_BRAZIER, ACTION_BUILD_FIRE, ACTION_BUILD_TRAP, ACTION_BUILD_WALL, ACTION_CONFIRM, ACTION_COOK,
  ACTION_CRAFT_BANDAGE, ACTION_CRAFT_LANTERN, ACTION_CRAFT_TORCH, ACTION_EAT, ACTION_INTERACT, ACTION_MUTE,
  ACTION_PAUSE, ACTION_ROLL, ACTION_TOOL_1, ACTION_TOOL_2, ACTION_TOOL_3, ACTION_USE_BANDAGE,
  createInput,
} from './input.js';
import { createDayNight, hasWon, isNight, phaseOf, stepDayNight } from './daynight.js';
import { createPlayer, eatBestFood, hurtPlayer, movePlayer, selectTool, startRoll, startSwing, stepVitals } from './player.js';
import { createWolfPack, stepWolves, strikeWolf, wolvesAlive } from './wolves.js';
import { createDeerSet, deerInRange, stepDeerSet, strikeDeer } from './deer.js';
import { catchFish, createFishing, nearPondEdge, startCast, stepFishing } from './fishing.js';
import { canAfford, createInventory, hitNode } from './gather.js';
import {
  cancelBuild, cookMeal, craftBandage, craftTorch, createBuildState, flashMessage,
  placeStructure, placeTrapBuild, placementValid, startBuild, stepBuild, useBandage,
} from './craft.js';
import { createTraps, stepTraps } from './traps.js';
import { createFeedback, showBanner, stepFeedback } from './feedback.js';
import { createWeather, stepWeather } from './weather.js';
import { nodeAt } from './world.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createHud } from './hud.js';
import { objectiveLine } from './objective.js';
import { QUEST_REWARD_EMBER, createQuests, questLine, stepQuests } from './quests.js';
import { craftLantern, lanternLight } from './lantern.js';
import { stageShot } from './shots.js';
import { decorCounts } from './decor.js';
import { fireInfo } from './fire.js';
import { skyInfo } from './sky.js';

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
    deer: createDeerSet(rng, shrine),
    fishing: createFishing(),
    build: createBuildState(),
    traps: createTraps(),
    quests: createQuests(),
    feedback: createFeedback(),
    weather: createWeather(),
    prevPhase: 'day',
    mouseWorld: { x: shrine.x + 60, y: shrine.y + 110 },
    mouseScreen: { x: 640, y: 360 },
    camera: { x: 0, y: 0 },
    time: 0,
    screen: SCREEN_TITLE,
    score: 0,
    wolvesDriven: 0,
    deerHunted: 0,
    fishCaught: 0,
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
  const lights = [{ x: s.world.shrine.x, y: s.world.shrine.y, radius: 210, warm: 240 }];
  for (const structure of s.structures) {
    if (structure.kind === 'campfire') lights.push({ x: structure.x, y: structure.y, radius: RECIPES.campfire.light, warm: RECIPES.campfire.warm });
    else if (structure.kind === 'brazier') lights.push({ x: structure.x, y: structure.y, radius: RECIPES.brazier.light, warm: RECIPES.brazier.warm });
  }
  if (s.player.hasTorch) lights.push({ x: s.player.x, y: s.player.y, radius: RECIPES.torch.light, warm: RECIPES.torch.warm });
  if (s.player.hasLantern) {
    const lantern = lanternLight();
    lights.push({ x: s.player.x, y: s.player.y, radius: lantern.light, warm: lantern.warm });
  }
  return lights;
}

function nearFire(s) {
  const p = s.player;
  for (const light of lightsOf(s)) {
    if (Math.hypot(p.x - light.x, p.y - light.y) < light.warm) return true;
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
  // Deer graze, flee and come back; fish leap and bite in the pond.
  stepDeerSet(s.deer, s.player, dt, s.rng);
  for (const event of stepFishing(s.fishing, s.world.pond, dt, s.rng)) {
    if (event.type === 'bite') {
      audio.splash();
      addFloater(s, event.x, event.y - 24, '!', '#8aff9a');
    } else if (event.type === 'escaped') {
      addFloater(s, s.player.x, s.player.y - 26, 'It got away…', '#e8dcc0');
    }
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
  // Nightfall gets a banner and a howl; dawn gets a banner of its own.
  const phase = phaseOf(s.clock);
  if (phase !== s.prevPhase) {
    if (phase === 'night' && s.screen === SCREEN_PLAY) {
      showBanner(s.feedback, `Night ${s.clock.day} — the wolves come`);
      audio.howl();
    } else if (phase === 'day' && s.screen === SCREEN_PLAY) {
      showBanner(s.feedback, `Day ${s.clock.day} — gather while the sun holds`);
    }
    s.prevPhase = phase;
  }
  stepAmbient(s, dt);
  stepBuild(s.build, dt);
  stepFeedback(s.feedback, dt);
  stepWeather(s.weather, s, dt);
  const night = isNight(s.clock);
  const lights = lightsOf(s);
  const fireNear = nearFire(s);
  if (s.screen === SCREEN_PLAY) {
    stepVitals(s.player, dt, fireNear, night);
    // A finished quest pays its ember the moment it reads as done.
    // The reward rides a plain ember floater (same as wolf ember
    // drops); the done state itself lives in the HUD quest pill.
    if (stepQuests(s)) {
      audio.pickup();
      addFloater(s, s.player.x, s.player.y - 26, `+${QUEST_REWARD_EMBER} ember`, '#ffb347');
      flashMessage(s.build, 'Quest complete · +2 ember.');
    }
    // Walls shove wolves back.
    for (const wolf of s.pack.wolves) {
      if (wolf.dead) continue;
      for (const structure of s.structures) {
        if (structure.kind !== 'wall') continue;
        const dx = wolf.x - structure.x;
        const dy = wolf.y - structure.y;
        const d = Math.hypot(dx, dy);
        if (d < wolf.radius + 29 && d > 0.01) {
          wolf.x = structure.x + (dx / d) * (wolf.radius + 29);
          wolf.y = structure.y + (dy / d) * (wolf.radius + 29);
        }
      }
    }
    const bites = stepWolves(s.pack, dt, s.rng, s.player, lights, night, s.clock.day);
    for (const bite of bites) {
      if (hurtPlayer(s.player, bite.damage)) {
        audio.hurt();
        addFloater(s, s.player.x, s.player.y - 26, `-${bite.damage}`, '#ff8a7a');
        burst(s, s.player.x, s.player.y, 6, ['#e14b5a', '#ff8a7a'], 90);
      }
    }
    // Traps bite back at anything that steps on them.
    const trapHits = stepTraps(s.traps, s.pack);
    for (const hit of trapHits) {
      audio.trapSnap();
      addFloater(s, hit.wolf.x, hit.wolf.y - 26, `-${hit.damage}`, '#ff5a4a');
      burst(s, hit.wolf.x, hit.wolf.y, 5, ['#c9a06a', '#8a6a42'], 70);
      if (hit.slain) {
        s.inventory.ember += hit.wolf.emberDrop;
        s.wolvesDriven += 1;
        s.score += SCORE.perWolf;
        addFloater(s, hit.wolf.x, hit.wolf.y - 44, `+${hit.wolf.emberDrop} ember`, '#ffb347');
        audio.pickup();
      }
      if (hit.broke) {
        burst(s, hit.trap.x, hit.trap.y, 8, ['#8a6a42', '#c9a06a'], 80);
        addFloater(s, hit.trap.x, hit.trap.y - 24, 'Trap broken', '#e8dcc0');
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
    stepWolves(s.pack, dt, s.rng, s.player, lights, false, s.clock.day);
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
    s.build.valid = placementValid(s.build, mx, my, s.world, s.structures, s.traps);
    if (!s.build.valid) {
      flashMessage(s.build, 'Cannot build there.');
      return;
    }
    const mode = s.build.mode;
    if (mode === 'trap') {
      const trap = placeTrapBuild(s.build, s.inventory, s.traps, mx, my, s.world, s.structures);
      if (trap) {
        s.score += SCORE.perStructure;
        audio.build();
        burst(s, mx, my, 10, ['#c9a06a', '#8a6a42', '#e8dcc0'], 80);
        addFloater(s, mx, my - 24, 'Spike trap set', '#ffe1a0');
        flashMessage(s.build, '');
      } else {
        flashMessage(s.build, 'A spike trap needs 3 wood + 2 stone.');
      }
      return;
    }
    const placed = placeStructure(s.build, s.inventory, s.structures, mode, mx, my);
    if (placed) {
      s.score += SCORE.perStructure;
      audio.build();
      burst(s, mx, my, 10, ['#c9a06a', '#8a6a42', '#e8dcc0'], 80);
      addFloater(s, mx, my - 24, mode === 'campfire' ? 'Campfire lit' : mode === 'brazier' ? 'Brazier lit' : 'Wall raised', '#ffe1a0');
      flashMessage(s.build, '');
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
    addFloater(s, hit.wolf.x, hit.wolf.y - 26, '-1', '#ff5a4a');
    if (hit.slain) {
      s.inventory.ember += hit.wolf.emberDrop;
      s.wolvesDriven += 1;
      s.score += SCORE.perWolf;
      addFloater(s, hit.wolf.x, hit.wolf.y - 44, `+${hit.wolf.emberDrop} ember`, '#ffb347');
      audio.pickup();
    } else {
      audio.chop();
    }
    return;
  }
  // The hunt: a spear brings a deer down for venison. An axe can only
  // scare it — the game says so, once, instead of whiffing silently.
  const deerRange = p.tool === 'spear' ? PLAYER.attackRange + 14 : PLAYER.attackRange;
  if (p.tool === 'spear') {
    const deerHit = strikeDeer(s.deer, p.x, p.y, p.faceX, p.faceY, deerRange);
    if (deerHit) {
      if (!startSwing(p, deerHit.deer)) return;
      burst(s, deerHit.deer.x, deerHit.deer.y, 8, ['#a07a4e', '#c9a06a', '#8a3a2a'], 100);
      addFloater(s, deerHit.deer.x, deerHit.deer.y - 26, '-1', '#ff5a4a');
      if (deerHit.slain) {
        s.inventory.venison += DEER.venisonDrop;
        s.deerHunted += 1;
        s.score += SCORE.perDeer;
        addFloater(s, deerHit.deer.x, deerHit.deer.y - 44, `+${DEER.venisonDrop} venison`, '#ffe1a0');
        audio.pickup();
      } else {
        audio.chop();
      }
      return;
    }
  } else if (deerInRange(s.deer, p.x, p.y, p.faceX, p.faceY, deerRange)) {
    if (startSwing(p, null)) {
      flashMessage(s.build, 'Deer are hunted with the spear — press 2.');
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
    // On the shore the line comes first: cast, strike on the bite, or
    // eat the best food in the pack when there is no line to mind.
    if (nearPondEdge(s.player, s.world.pond)) {
      if (s.fishing.mode === 'bite') {
        if (catchFish(s.fishing)) {
          s.inventory.fish += 1;
          s.fishCaught += 1;
          s.score += SCORE.perFish;
          audio.pickup();
          addFloater(s, s.player.x, s.player.y - 26, '+1 fish', '#8aff9a');
          burst(s, s.fishing.castX, s.fishing.castY, 8, ['#6fb0d4', '#b8d4e8', '#fff'], 70);
        }
      } else if (s.fishing.mode === 'waiting') {
        flashMessage(s.build, 'Line in the water — wait for the tug…');
      } else if (startCast(s.fishing, s.player, s.world.pond, s.rng)) {
        audio.splash();
        flashMessage(s.build, 'Cast! Watch the bobber…');
      }
    } else if (s.fishing.mode !== 'idle') {
      flashMessage(s.build, 'The line is in the pond — get back to the shore.');
    } else {
      const eaten = eatBestFood(s.player, s.inventory);
      if (eaten) {
        audio.pickup();
        addFloater(s, s.player.x, s.player.y - 26, `+${eaten.heal} hunger`, '#8aff9a');
      } else {
        flashMessage(s.build, 'Nothing to eat — gather berries first.');
      }
    }
  }
  if (actions & ACTION_EAT) {
    const eaten = eatBestFood(s.player, s.inventory);
    if (eaten) {
      audio.pickup();
      addFloater(s, s.player.x, s.player.y - 26, `+${eaten.heal} hunger`, '#8aff9a');
    } else {
      flashMessage(s.build, 'No cooked food yet — cook one at a fire (M).');
    }
  }
  if (actions & ACTION_BUILD_FIRE) {
    if (canAfford(s.inventory, RECIPES.campfire.cost)) startBuild(s.build, 'campfire');
    else flashMessage(s.build, 'Campfire needs 5 wood + 3 stone.');
  }
  if (actions & ACTION_BUILD_BRAZIER) {
    if (canAfford(s.inventory, RECIPES.brazier.cost)) startBuild(s.build, 'brazier');
    else flashMessage(s.build, 'A brazier needs 5 stone + 3 ember.');
  }
  if (actions & ACTION_BUILD_WALL) {
    if (canAfford(s.inventory, RECIPES.wall.cost)) startBuild(s.build, 'wall');
    else flashMessage(s.build, 'A wall needs 4 wood.');
  }
  if (actions & ACTION_BUILD_TRAP) {
    if (canAfford(s.inventory, RECIPES.trap.cost)) startBuild(s.build, 'trap');
    else flashMessage(s.build, 'A spike trap needs 3 wood + 2 stone.');
  }
  if (actions & ACTION_CRAFT_BANDAGE) {
    if (craftBandage(s.inventory)) {
      audio.build();
      addFloater(s, s.player.x, s.player.y - 26, '+1 bandage', '#ffe1a0');
    } else {
      flashMessage(s.build, 'A bandage needs 2 fiber.');
    }
  }
  if (actions & ACTION_USE_BANDAGE) {
    if (useBandage(s.player, s.inventory)) {
      audio.heal();
      addFloater(s, s.player.x, s.player.y - 26, '+25 HP', '#8aff9a');
    } else if (s.inventory.bandages <= 0) {
      flashMessage(s.build, 'No bandage yet — weave one from fiber (B).');
    } else {
      flashMessage(s.build, 'Already at full health.');
    }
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
  if (actions & ACTION_CRAFT_LANTERN) {
    if (s.player.hasLantern) flashMessage(s.build, 'You already carry a lantern.');
    else if (craftLantern(s.player, s.inventory)) {
      audio.build();
      flashMessage(s.build, 'Lantern crafted — its light walks with you.');
    } else {
      flashMessage(s.build, 'A lantern needs 2 wood + 1 ember.');
    }
  }
  if (actions & ACTION_COOK) {
    const cooked = cookMeal(s.inventory, nearFire(s));
    if (cooked) {
      audio.build();
      addFloater(s, s.player.x, s.player.y - 26, `+1 ${cooked.label.toLowerCase()}`, '#ffe1a0');
    } else if (!nearFire(s)) {
      flashMessage(s.build, 'Cook at a fire — build a campfire (F) first.');
    } else {
      flashMessage(s.build, 'Nothing to cook — gather berries, or hunt and fish.');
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
      state.build.valid = placementValid(state.build, state.mouseWorld.x, state.mouseWorld.y, state.world, state.structures, state.traps);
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
  objective() {
    return objectiveLine(state);
  },
  quest() {
    return questLine(state);
  },
  lantern() {
    return state.player.hasLantern;
  },
  decor() {
    return decorCounts(state);
  },
  sky() {
    return skyInfo(state);
  },
  fire() {
    return fireInfo(state.time, state.player.x);
  },
  player() {
    // The keeper's look: two-tone cloak, gold scarf, satchel.
    return { cloak: 'two-tone', scarf: true, satchel: true, moving: state.player.moving };
  },
};

if (shot) runShot(shot);
else runGame();
