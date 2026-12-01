// The weather that moves while you play: daytime rain showers that
// soak the ground, ember sparks rising off every fire, and the wet
// sheen the rain leaves behind. Fireflies already live in the world;
// this is the part of the sky that changes under your feet.
import { VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export function createWeather() {
  return {
    wet: 0, // 0..1 how soaked the ground is
    emberTimer: 0,
  };
}

export function stepWeather(weather, state, dt) {
  const clock = state.clock;
  // Rain soaks the ground; the sun dries it again.
  if (clock.rain > 0.3) weather.wet = Math.min(1, weather.wet + dt * 0.25);
  else weather.wet = Math.max(0, weather.wet - dt * 0.03);
  // Embers rise off the shrine and every fire — braziers throw the
  // biggest sparks of all.
  weather.emberTimer -= dt;
  if (weather.emberTimer <= 0) {
    weather.emberTimer = 0.12;
    const fires = [{ x: state.world.shrine.x, y: state.world.shrine.y, big: false }];
    for (const s of state.structures) {
      if (s.kind === 'campfire') fires.push({ x: s.x, y: s.y, big: false });
      else if (s.kind === 'brazier') fires.push({ x: s.x, y: s.y, big: true });
    }
    const fire = fires[Math.floor(state.rng.next() * fires.length)];
    state.particles.push({
      x: fire.x + state.rng.range(-10, 10),
      y: fire.y - 8,
      vx: state.rng.range(-6, 6),
      vy: state.rng.range(-34, -16) * (fire.big ? 1.5 : 1),
      life: state.rng.range(0.7, 1.4),
      maxLife: 1.4,
      color: state.rng.pick(['#ffb347', '#ff7a30', '#ffd678']),
      size: state.rng.range(1.5, 3) * (fire.big ? 1.4 : 1),
    });
  }
}

// The wet sheen: pale glossy patches where the rain has soaked in.
export function drawWetSheen(ctx, state, cam) {
  const wet = state.weather.wet;
  if (wet <= 0.05) return;
  ctx.save();
  ctx.globalAlpha = wet * 0.16;
  ctx.fillStyle = '#b8d4e8';
  const tile = 240;
  const x0 = Math.max(0, Math.floor(cam.x / tile));
  const y0 = Math.max(0, Math.floor(cam.y / tile));
  const x1 = Math.min(Math.ceil(WORLD_WIDTH / tile), Math.ceil((cam.x + VIEW_WIDTH) / tile));
  const y1 = Math.min(Math.ceil(WORLD_HEIGHT / tile), Math.ceil((cam.y + VIEW_HEIGHT) / tile));
  for (let ty = y0; ty < y1; ty += 1) {
    for (let tx = x0; tx < x1; tx += 1) {
      if ((tx * 31 + ty * 57) % 3 !== 0) continue;
      ctx.beginPath();
      ctx.ellipse(tx * tile + 120 - cam.x, ty * tile + 120 - cam.y, 90, 50, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
