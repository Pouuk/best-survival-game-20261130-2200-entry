// Crafting and building: campfires and walls are placed in the world
// with a ghost preview that follows the mouse; torches are carried;
// meals are cooked at a fire. Every recipe spends what gathering earned.
import { RECIPES } from './config.js';
import { canAfford, payCost } from './gather.js';

export function createBuildState() {
  return {
    mode: null, // 'campfire' | 'wall' | null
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

// A wall or fire cannot be dropped on the shrine, the pond, a node or
// another structure, and it must stay inside the valley.
export function placementValid(build, x, y, world, structures) {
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

export function craftTorch(player, inventory) {
  if (player.hasTorch) return false;
  if (!payCost(inventory, RECIPES.torch.cost)) return false;
  player.hasTorch = true;
  player.tool = 'torch';
  return true;
}

export function cookMeal(inventory, nearFire) {
  if (!nearFire) return false;
  if (!payCost(inventory, RECIPES.meal.cost)) return false;
  inventory.meals += 1;
  return true;
}

export function flashMessage(build, message) {
  build.message = message;
  build.messageTime = 2.2;
}

export function stepBuild(build, dt) {
  build.messageTime = Math.max(0, build.messageTime - dt);
}
