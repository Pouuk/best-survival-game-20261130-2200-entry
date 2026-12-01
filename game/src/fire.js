// Fire, drawn properly: layered flames (outer, inner, core), glowing
// coals at the base, smoke wisps rising off the top, and a light that
// flickers instead of sitting still. Every wisp and flicker is a pure
// function of time and the fire's position, so the same frame always
// paints the same fire.
import { DAY_LENGTH } from './config.js';

// 0.85..1.15: how big the flame and its light are right now.
export function flameFlicker(time, seed) {
  return 1 + Math.sin(time * 9 + seed) * 0.07 + Math.sin(time * 15.3 + seed * 2.7) * 0.05;
}

export function fireInfo(time, seed) {
  return { flicker: flameFlicker(time, seed ?? 0), coals: 3, smoke: 3 };
}

// A teardrop flame in three layers, swaying with the heat.
export function drawFlame(ctx, x, y, scale, time, seed) {
  const flick = flameFlicker(time, seed);
  const sway = Math.sin(time * 3.1 + seed) * 2 * scale;
  const h = 22 * scale * flick;
  // Outer flame: wide orange glow.
  const outer = ctx.createRadialGradient(x + sway * 0.4, y - h * 0.4, 2, x + sway * 0.4, y - h * 0.4, h * 1.5);
  outer.addColorStop(0, 'rgba(255,190,90,0.9)');
  outer.addColorStop(0.5, 'rgba(255,130,40,0.6)');
  outer.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(x + sway * 0.4, y - h * 0.4, h * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Inner flame: the yellow tongue.
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.ellipse(x + sway * 0.6, y - h * 0.55, 8 * scale * flick, h * 0.72, sway * 0.02, 0, Math.PI * 2);
  ctx.fill();
  // Core: the white-hot heart.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(x + sway * 0.6, y - h * 0.45, 4.5 * scale * flick, h * 0.42, sway * 0.02, 0, Math.PI * 2);
  ctx.fill();
}

// Glowing coals: three dark-red embers at the base, pulsing with heat.
export function drawCoals(ctx, x, y, time, seed) {
  for (let i = -1; i <= 1; i += 1) {
    const pulse = 0.55 + 0.45 * Math.sin(time * 4 + seed + i * 2.1);
    ctx.fillStyle = `rgba(255,${Math.round(90 + pulse * 60)},30,${0.35 + pulse * 0.45})`;
    ctx.beginPath();
    ctx.arc(x + i * 9, y + 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a1c10';
    ctx.beginPath();
    ctx.arc(x + i * 9, y + 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Smoke wisps: three grey puffs that rise, widen and fade, on a loop.
export function drawSmoke(ctx, x, y, scale, time, seed) {
  for (let i = 0; i < 3; i += 1) {
    const cycle = ((time * 0.35 + seed * 0.13 + i / 3) % 1);
    const sy = y - 18 * scale - cycle * 56 * scale;
    const sx = x + Math.sin(time * 1.2 + seed + i * 2.4) * 6 + cycle * 10;
    const r = (5 + cycle * 14) * scale;
    ctx.fillStyle = `rgba(190,190,200,${0.22 * (1 - cycle)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function dayProgress(clock) {
  return clock.time / DAY_LENGTH;
}
