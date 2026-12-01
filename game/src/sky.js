// The sky over the valley: the sun's glare washing the ground by day,
// the moon and its halo at night, stars that twinkle after dark, a
// shooting star every half-minute, and the orange dusk / pink dawn tint
// as the light changes hands. Everything is a pure function of the
// clock and state.time, so the same frame always paints the same sky.
import { DAY_LENGTH, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { darkness, phaseOf } from './daynight.js';

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

const STAR_COUNT = 70;

// Is a shooting star crossing right now? One every 26 seconds of game
// time, visible for 1.4 seconds. `time` is state.time.
export function shootingStarAt(time) {
  return (time % 26) < 1.4;
}

export function skyInfo(state) {
  const dark = darkness(state.clock);
  return {
    stars: dark > 0.4 ? STAR_COUNT : 0,
    shooting: dark > 0.4 && shootingStarAt(state.time),
    tint: phaseOf(state.clock),
    moon: dark > 0.4,
  };
}

export function drawSky(ctx, state) {
  const clock = state.clock;
  const phase = phaseOf(clock);
  const dark = darkness(clock);
  const t = state.time;

  // The sun's glare: a warm wash that rides across the top of the
  // valley as the day passes.
  if (phase === 'day' || phase === 'dusk') {
    const prog = Math.min(1, Math.max(0, clock.time / DAY_LENGTH));
    const sx = 140 + prog * 1000;
    const sy = 92 - Math.sin(prog * Math.PI) * 34;
    const glare = ctx.createRadialGradient(sx, sy, 10, sx, sy, 300);
    glare.addColorStop(0, 'rgba(255,230,150,0.16)');
    glare.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Dusk burns orange, dawn blushes pink — a thin tint over the world.
  if (phase === 'dusk') {
    ctx.fillStyle = 'rgba(255,120,40,0.07)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else if (phase === 'dawn') {
    ctx.fillStyle = 'rgba(255,150,180,0.06)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  if (dark <= 0.4) return;

  // Stars: tiny white-blue points twinkling in the dark.
  const starAlpha = Math.min(1, (dark - 0.4) / 0.4);
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const sx = hash2(i, 11) * VIEW_WIDTH;
    const sy = hash2(i, 23) * VIEW_HEIGHT;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + i * 1.7));
    ctx.fillStyle = `rgba(232,236,245,${(tw * starAlpha * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1 + hash2(i, 37) * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // The moon: a pale disc with a halo, low in the top-left under the
  // health bars — the one corner of the screen the HUD leaves open,
  // so it never hides behind the craft panel.
  const mx = 105;
  const my = 130;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 100);
  halo.addColorStop(0, 'rgba(220,228,245,0.20)');
  halo.addColorStop(1, 'rgba(220,228,245,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ecf5';
  ctx.beginPath();
  ctx.arc(mx, my, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d2e8';
  ctx.beginPath();
  ctx.arc(mx - 8, my - 5, 5, 0, Math.PI * 2);
  ctx.arc(mx + 7, my + 8, 4, 0, Math.PI * 2);
  ctx.arc(mx + 10, my - 9, 3, 0, Math.PI * 2);
  ctx.fill();

  // A shooting star, when the window is open: a bright head with a
  // fading tail, streaking down-left across the dark.
  if (shootingStarAt(t)) {
    const prog = (t % 26) / 1.4;
    const hx = 1060 - prog * 760;
    const hy = 56 + prog * 250;
    const grad = ctx.createLinearGradient(hx, hy, hx + 110, hy - 48);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 110, hy - 48);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(hx, hy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
