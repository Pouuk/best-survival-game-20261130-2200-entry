// Emberkeep tuning: every number the game balances on lives here, so a
// playtest tweak never means hunting through the simulation.
export const STEP = 1 / 60;
export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1800;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// One full day is a long warm gathering stretch and a short cold night.
export const DAY_LENGTH = 90;
export const NIGHT_LENGTH = 45;
export const DAYS_TO_WIN = 5;

export const PLAYER = {
  radius: 16,
  speed: 175,
  rollSpeed: 430,
  rollTime: 0.22,
  rollCooldown: 0.9,
  maxHealth: 100,
  maxHunger: 100,
  // Hunger falls slowly all day; an empty belly starts eating health.
  hungerDrain: 0.5,
  starveDamage: 1.2,
  // Cold bites at night, but only outside any firelight.
  coldDamage: 1.6,
  gatherRange: 92,
  attackRange: 78,
  swingTime: 0.34,
  swingCooldown: 0.34,
  berryHeal: 14,
  mealHeal: 42,
  roastHeal: 60,
  grilledHeal: 50,
};

export const TOOLS = ['axe', 'spear', 'torch'];
export const TOOL_NAMES = { axe: 'Axe', spear: 'Spear', torch: 'Torch' };

// What a node gives up, and how many hits it takes.
export const NODES = {
  tree: { hits: 3, yield: { wood: 2 }, radius: 26 },
  rock: { hits: 4, yield: { stone: 2 }, radius: 24 },
  bush: { hits: 1, yield: { berries: 3 }, radius: 20 },
  shard: { hits: 1, yield: { ember: 1 }, radius: 14 },
  flax: { hits: 1, yield: { fiber: 2 }, radius: 16 },
};
export const NODE_COUNTS = { tree: 46, rock: 26, bush: 20, shard: 16, flax: 18 };

// Recipes: gathering pays for the things that answer the night.
export const RECIPES = {
  campfire: { cost: { wood: 5, stone: 3 }, light: 260, warm: 240, label: 'Campfire' },
  wall: { cost: { wood: 4 }, label: 'Wooden wall' },
  trap: { cost: { wood: 3, stone: 2 }, label: 'Spike trap' },
  torch: { cost: { wood: 2, ember: 1 }, light: 190, warm: 170, label: 'Torch' },
  meal: { cost: { berries: 2 }, label: 'Cooked meal' },
  bandage: { cost: { fiber: 2 }, label: 'Bandage' },
  // A brazier is the mid-game fire: a tall stone bowl that throws a
  // much wider circle of light and warmth than a campfire.
  brazier: { cost: { stone: 5, ember: 3 }, light: 430, warm: 380, label: 'Brazier' },
  roast: { cost: { venison: 1 }, label: 'Roast meal' },
  grilled: { cost: { fish: 1 }, label: 'Grilled fish' },
  // A lantern is the mid-game portable light: a storm-glass lamp that
  // walks with the keeper, brighter and warmer than a torch.
  lantern: { cost: { wood: 2, ember: 1 }, light: 260, warm: 230, label: 'Lantern' },
};

// A deer: grazes by day, flees when approached, and a spear brings it
// down for venison. Two live in the valley; a slain one is replaced.
export const DEER = {
  radius: 14,
  health: 2,
  grazeSpeed: 20,
  fleeSpeed: 95,
  fleeDistance: 130,
  venisonDrop: 2,
  respawnAfter: 22,
};

// A fish in the pond: cast from the shore, wait for the bite, and
// strike while it splashes. One fish grills into a fine meal.
export const FISH = {
  castWaitMin: 2.5,
  castWaitMax: 4.5,
  biteWindow: 1.3,
  jumpEveryMin: 2,
  jumpEveryMax: 5,
};

export const WOLF = {
  radius: 15,
  speed: 132,
  huntSpeed: 168,
  health: 3,
  biteDamage: 12,
  biteCooldown: 1.1,
  // Wolves will not step into lit ground; fire is the player's wall.
  fireAvoid: 150,
  spawnPerNight: 5,
  emberDrop: 2,
};

// The alpha: one per night from night two. Bigger, tougher, its eyes
// burning ember-orange — the pack's answer to a keeper who holds.
export const ALPHA = {
  radius: 22,
  speed: 118,
  huntSpeed: 150,
  health: 8,
  biteDamage: 18,
  biteCooldown: 1.1,
  emberDrop: 2,
};

// A spike trap: sharpened stakes that bite any wolf walking over them.
export const TRAP = {
  charges: 3,
  damage: 1,
  radius: 34,
};

// A bandage: woven fiber that closes a wound on the spot.
export const BANDAGE = {
  heal: 25,
};

export const FIRE = {
  campfireWarm: 240,
  torchWarm: 170,
  brazierWarm: 380,
  emberFuelPerNight: 0,
};

export const SCORE = {
  perDay: 100,
  perStructure: 25,
  perWolf: 40,
  perGather: 2,
  perDeer: 30,
  perFish: 15,
  perQuest: 30,
};
