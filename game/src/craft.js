// Crafting and building: campfires, walls and spike traps are placed
// in the world with a ghost preview that follows the mouse; torches
// are carried; meals are cooked at a fire; bandages are woven from
// fiber. Every recipe spends what gathering earned.
import { BANDAGE, RECIPES } from './config.js';
import { canAfford, payCost } from './gather.js';
import { placeTrap } from './traps.js';

export function createBuildState() {
  return {
    mode: null, // 'campfire' | 'wall' | 'trap' | null
    ghostX: 0,
    ghostY: 0,
    valid: false,
    message: '',
    messageTime: 0,
  };
}

export function startBuild(build, mode) {
  build.mode = build.mode === mode ? null : mode;
}

export function cancelBuild(build) {
  build.mode = null;
}

// A wall, fire or trap cannot be dropped on the shrine, the pond, a
// node, another structure or a trap, and it must stay inside the valley.
export function placementValid(build, x, y, world, structures, traps) {
  if (x < 60 || y < 60 || x > 2340 || y > 1740) return false;
  const shrine = world.shrine;
  if (Math.hypot(x - shrine.x, y - shrine.y) < 120) return false;
  const pond = world.pond;
  if (Math.abs(x - pond.x) / (pond.rx + 40) < 1 && Math.abs(y - pond.y) / (pond.ry + 40) < 1) return false;
  for (const node of world.nodes) {
    if (node.alive && Math.hypot(x - node.x, y - node.y) < 70) return false;
  }
  for (const s of structures) {
    if (Math.hypot(x - s.x, y - s.y) < 64) return false;
  }
  if (traps) {
    for (const t of traps.traps) {
      if (Math.hypot(x - t.x, y - t.y) < 64) return false;
    }
  }
  return true;
}

export function placeStructure(build, inventory, structures, kind, x, y) {
  const recipe = RECIPES[kind];
  if (!recipe || !canAfford(inventory, recipe.cost)) return null;
  if (!payCost(inventory, recipe.cost)) return null;
  const structure = { kind, x, y, built: 0, hp: kind === 'wall' ? 5 : 999 };
  structures.push(structure);
  build.mode = null;
  return structure;
}

// A spike trap is paid for and placed like a wall, but it lives in the
// trap set, not among the structures.
export function placeTrapBuild(build, inventory, traps, x, y, world, structures) {
  if (!canAfford(inventory, RECIPES.trap.cost)) return null;
  if (!placementValid(build, x, y, world, structures, traps)) return null;
  if (!payCost(inventory, RECIPES.trap.cost)) return null;
  const trap = placeTrap(traps, x, y);
  build.mode = null;
  return trap;
}

// Weave fiber into a bandage, and use one to close a wound on the spot.
export function craftBandage(inventory) {
  if (!payCost(inventory, RECIPES.bandage.cost)) return false;
  inventory.bandages += 1;
  return true;
}

export function useBandage(player, inventory) {
  if (inventory.bandages <= 0) return false;
  if (player.health >= 100) return false;
  inventory.bandages -= 1;
  player.health = Math.min(100, player.health + BANDAGE.heal);
  return true;
}

export function craftTorch(player, inventory) {
  if (player.hasTorch) return false;
  if (!payCost(inventory, RECIPES.torch.cost)) return false;
  player.hasTorch = true;
  player.tool = 'torch';
  return true;
}

export function cookMeal(inventory, nearFire) {
  if (!nearFire) return null;
  // The fire cooks the best thing in the pack first: venison roasts,
  // then fish grills, then berries cook into a meal.
  if (inventory.venison >= 1) {
    inventory.venison -= 1;
    inventory.roast += 1;
    return { key: 'roast', label: 'Roast meal' };
  }
  if (inventory.fish >= 1) {
    inventory.fish -= 1;
    inventory.grilled += 1;
    return { key: 'grilled', label: 'Grilled fish' };
  }
  if (!payCost(inventory, RECIPES.meal.cost)) return null;
  inventory.meals += 1;
  return { key: 'meal', label: 'Cooked meal' };
}

export function flashMessage(build, message) {
  build.message = message;
  build.messageTime = 2.2;
}

export function stepBuild(build, dt) {
  build.messageTime = Math.max(0, build.messageTime - dt);
}
