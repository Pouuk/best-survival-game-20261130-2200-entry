// Feel: what the player sees the moment something happens — the
// night banner, the red arrows that point at wolves beyond the screen
// edge, and the red pulse while the keeper is nearly dead. Damage
// numbers ride the floaters the game loop already draws.
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

export function createFeedback() {
  return { banner: '', bannerTime: 0 };
}

export function showBanner(feedback, text) {
  feedback.banner = text;
  feedback.bannerTime = 3.2;
}

export function stepFeedback(feedback, dt) {
  feedback.bannerTime = Math.max(0, feedback.bannerTime - dt);
}

export function drawBanner(ctx, feedback) {
  if (feedback.bannerTime <= 0 || !feedback.banner) return;
  const a = Math.min(1, feedback.bannerTime);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,14,24,0.78)';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const w = ctx.measureText(feedback.banner).width + 44;
  ctx.beginPath();
  // Below the HUD pills (objective at 116–150, quest at 156–186):
  // the banner used to sit on top of them and hide the goal.
  ctx.roundRect((VIEW_WIDTH - w) / 2, 200, w, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(feedback.banner, VIEW_WIDTH / 2, 223);
  ctx.restore();
}

// A red arrow at the screen edge for every living wolf outside the
// camera's view, pointing outward toward it. The alpha's arrow burns
// ember-orange so the big one reads before it arrives.
export function drawThreatArrows(ctx, state, cam) {
  for (const wolf of state.pack.wolves) {
    if (wolf.dead) continue;
    const sx = wolf.x - cam.x;
    const sy = wolf.y - cam.y;
    if (sx > -20 && sx < VIEW_WIDTH + 20 && sy > -20 && sy < VIEW_HEIGHT + 20) continue;
    const cx = Math.max(28, Math.min(VIEW_WIDTH - 28, sx));
    const cy = Math.max(28, Math.min(VIEW_HEIGHT - 28, sy));
    const angle = Math.atan2(sy - cy, sx - cx);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 6);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = wolf.alpha ? '#ff7a30' : '#e14b5a';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// A red vignette that throbs while the keeper's health is low.
export function drawLowHealthVignette(ctx, state) {
  const p = state.player;
  if (!p.alive || p.health >= 30) return;
  const strength = (1 - p.health / 30) * (0.28 + 0.14 * Math.sin(state.time * 5));
  const grad = ctx.createRadialGradient(
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.36,
    VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.85,
  );
  grad.addColorStop(0, 'rgba(180,20,30,0)');
  grad.addColorStop(1, `rgba(180,20,30,${strength})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}
