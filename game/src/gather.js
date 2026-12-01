// Harvesting: one swing at a node takes a hit off it; a felled node pays
// its yield into the inventory and puffs up a little burst of particles.
import { NODES } from './config.js';

export function createInventory() {
  return { wood: 0, stone: 0, berries: 0, ember: 0, fiber: 0, meals: 0, bandages: 0, venison: 0, fish: 0, roast: 0, grilled: 0 };
}

export const INVENTORY_SLOTS = [
  { key: 'wood', label: 'Wood' },
  { key: 'stone', label: 'Stone' },
  { key: 'berries', label: 'Berries' },
  { key: 'ember', label: 'Ember' },
  { key: 'fiber', label: 'Fiber' },
  { key: 'meals', label: 'Meal' },
  { key: 'bandages', label: 'Bandage' },
  { key: 'venison', label: 'Venison' },
  { key: 'fish', label: 'Fish' },
  { key: 'roast', label: 'Roast' },
  { key: 'grilled', label: 'Grilled' },
];

export function inventoryTotal(inventory) {
  return Object.values(inventory).reduce((sum, v) => sum + v, 0);
}

// Hit a node once. Returns the yield when the node is felled, else null.
export function hitNode(node, inventory) {
  if (!node || !node.alive) return null;
  node.hp -= 1;
  node.wobble += 1.2;
  if (node.hp > 0) return null;
  node.alive = false;
  const spec = NODES[node.kind];
  const gained = {};
  for (const [key, amount] of Object.entries(spec.yield)) {
    inventory[key] += amount;
    gained[key] = amount;
  }
  return gained;
}

export function canAfford(inventory, cost) {
  return Object.entries(cost).every(([key, amount]) => (inventory[key] ?? 0) >= amount);
}

export function payCost(inventory, cost) {
  if (!canAfford(inventory, cost)) return false;
  for (const [key, amount] of Object.entries(cost)) inventory[key] -= amount;
  return true;
}
