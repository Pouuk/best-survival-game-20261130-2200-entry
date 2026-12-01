// The valley itself: where the trees, rocks, bushes, ember shards and
// flax grow, the pond, and the ember-shrine at the centre that the player
// keeps. Generation is seeded, so seed 1 is always the same valley.
import { NODE_COUNTS, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { generateDecor } from './decor.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_SHARD = 'shard';
export const KIND_FLAX = 'flax';

const SHRINE_X = WORLD_WIDTH / 2;
const SHRINE_Y = WORLD_HEIGHT / 2;
const CLEAR_RADIUS = 170;

function farFromCentre(rng, x, y, minDist) {
  const dx = x - SHRINE_X;
  const dy = y - SHRINE_Y;
  return Math.hypot(dx, dy) >= minDist;
}

function scatter(rng, count, minDist) {
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard < count * 40) {
    guard += 1;
    const x = rng.range(70, WORLD_WIDTH - 70);
    const y = rng.range(70, WORLD_HEIGHT - 70);
    if (!farFromCentre(rng, x, y, minDist)) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < 46)) continue;
    placed.push({ x, y });
  }
  return placed;
}

export function generateWorld(rng) {
  const nodes = [];
  const kinds = [
    [KIND_TREE, NODE_COUNTS.tree, 190],
    [KIND_ROCK, NODE_COUNTS.rock, 180],
    [KIND_BUSH, NODE_COUNTS.bush, 175],
    [KIND_SHARD, NODE_COUNTS.shard, 175],
    [KIND_FLAX, NODE_COUNTS.flax, 175],
  ];
  let id = 0;
  for (const [kind, count, clear] of kinds) {
    for (const spot of scatter(rng, count, clear)) {
      nodes.push({
        id: id++,
        kind,
        x: spot.x,
        y: spot.y,
        hp: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 4 : 1,
        maxHp: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 4 : 1,
        wobble: rng.range(0, Math.PI * 2),
        size: rng.range(0.85, 1.2),
        alive: true,
      });
    }
  }
  // The pond, south-west of the shrine; the deer drink there at dawn.
  const pond = { x: SHRINE_X - 520, y: SHRINE_Y + 430, rx: 190, ry: 120 };
  // Fireflies, clouds and rain are weather dressing, placed once per world.
  const fireflies = [];
  for (let i = 0; i < 40; i += 1) {
    fireflies.push({ x: rng.range(0, WORLD_WIDTH), y: rng.range(0, WORLD_HEIGHT), phase: rng.range(0, Math.PI * 2) });
  }
  const clouds = [];
  for (let i = 0; i < 9; i += 1) {
    clouds.push({ x: rng.range(0, WORLD_WIDTH), y: rng.range(0, WORLD_HEIGHT), s: rng.range(90, 210), speed: rng.range(4, 11) });
  }
  // The small things — logs, paths, pebbles, puddles, reeds, lilies —
  // are generated last, so the nodes, fireflies and clouds above keep
  // the exact layout earlier versions had.
  const world = { nodes, pond, fireflies, clouds, shrine: { x: SHRINE_X, y: SHRINE_Y } };
  world.decor = generateDecor(rng, world);
  return world;
}

export function nodeAt(nodes, x, y, radius) {
  let best = null;
  let bestDist = Infinity;
  for (const node of nodes) {
    if (!node.alive) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < radius + 26 && d < bestDist) {
      best = node;
      bestDist = d;
    }
  }
  return best;
}
