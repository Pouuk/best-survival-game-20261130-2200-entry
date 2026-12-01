// The lantern: the mid-game portable light. A storm-glass lantern
// hung at the keeper's belt — 2 wood and 1 ember — that walks with
// the keeper and throws a warm circle the night cannot push through.
// It is carried, like the torch, but brighter and warmer; the torch
// stays as the cheap early light, and the brazier stays the big static
// fire. The light code treats it as a fire that follows the player.
import { RECIPES } from './config.js';
import { canAfford, payCost } from './gather.js';

export const LANTERN_KIND = 'lantern';

export function lanternLight() {
  return { light: RECIPES.lantern.light, warm: RECIPES.lantern.warm };
}

export function craftLantern(player, inventory) {
  if (player.hasLantern) return false;
  if (!canAfford(inventory, RECIPES.lantern.cost)) return false;
  if (!payCost(inventory, RECIPES.lantern.cost)) return false;
  player.hasLantern = true;
  return true;
}
