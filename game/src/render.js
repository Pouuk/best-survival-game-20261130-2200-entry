// The painter: ground, pond, shrine, trees and rocks, the keeper, the
// wolves, firelight and weather — all procedural canvas art, no images.
// The camera follows the player with a small look-ahead toward the mouse,
// so the danger stays on screen.
import { RECIPES, VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { darkness, isNight, phaseOf } from './daynight.js';
import { drawLowHealthVignette, drawThreatArrows } from './feedback.js';
import { drawWetSheen } from './weather.js';
import { drawDecorGround, drawLeaves, drawPondReeds } from './decor.js';
import { drawCoals, drawFlame, drawSmoke, flameFlicker } from './fire.js';
import { drawSky } from './sky.js';

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_WIDTH;
  lightCanvas.height = VIEW_HEIGHT;
  const lightCtx = lightCanvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
    canvas.width = VIEW_WIDTH;
    canvas.height = VIEW_HEIGHT;
    canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  function cameraFor(state) {
    // Look-ahead from the mouse's position on the SCREEN, not its world
    // point: chasing the world point would slide the target away from the
    // cursor every frame. Screen-relative look is stable.
    const lookX = (state.mouseScreen.x - VIEW_WIDTH / 2) * 0.08;
    const lookY = (state.mouseScreen.y - VIEW_HEIGHT / 2) * 0.08;
    const cx = Math.max(VIEW_WIDTH / 2, Math.min(WORLD_WIDTH - VIEW_WIDTH / 2, state.player.x + lookX));
    const cy = Math.max(VIEW_HEIGHT / 2, Math.min(WORLD_HEIGHT - VIEW_HEIGHT / 2, state.player.y + lookY));
    return { x: cx - VIEW_WIDTH / 2, y: cy - VIEW_HEIGHT / 2 };
  }

  function drawGround(cam, state) {
    const night = isNight(state.clock);
    ctx.fillStyle = night ? '#47683c' : '#7fb25a';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const tile = 120;
    const x0 = Math.max(0, Math.floor(cam.x / tile));
    const y0 = Math.max(0, Math.floor(cam.y / tile));
    const x1 = Math.min(Math.ceil(WORLD_WIDTH / tile), Math.ceil((cam.x + VIEW_WIDTH) / tile));
    const y1 = Math.min(Math.ceil(WORLD_HEIGHT / tile), Math.ceil((cam.y + VIEW_HEIGHT) / tile));
    for (let ty = y0; ty < y1; ty += 1) {
      for (let tx = x0; tx < x1; tx += 1) {
        const h = hash2(tx, ty);
        if (h < 0.22) {
          ctx.fillStyle = night ? '#4f7044' : '#8cb964';
          ctx.beginPath();
          ctx.ellipse(tx * tile + 60 - cam.x, ty * tile + 60 - cam.y, 46 + h * 40, 30 + h * 26, h * 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (h > 0.9) {
          ctx.fillStyle = night ? '#5d7d48' : '#99c76e';
          for (let b = 0; b < 4; b += 1) {
            const bx = tx * tile + hash2(tx * 7 + b, ty) * tile;
            const by = ty * tile + hash2(tx, ty * 5 + b) * tile;
            ctx.fillRect(bx - cam.x, by - cam.y, 3, 7);
          }
        }
      }
    }
    // Worn dirt around the shrine.
    const shrine = state.world.shrine;
    ctx.fillStyle = night ? '#75644a' : '#bfa474';
    ctx.beginPath();
    ctx.ellipse(shrine.x - cam.x, shrine.y - cam.y, 150, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ground dressing: grass tufts, wildflowers and mushrooms, placed
    // by the same tile hash so the valley never changes between visits.
    const dtile = 90;
    const dx0 = Math.max(0, Math.floor(cam.x / dtile));
    const dy0 = Math.max(0, Math.floor(cam.y / dtile));
    const dx1 = Math.min(Math.ceil(WORLD_WIDTH / dtile), Math.ceil((cam.x + VIEW_WIDTH) / dtile));
    const dy1 = Math.min(Math.ceil(WORLD_HEIGHT / dtile), Math.ceil((cam.y + VIEW_HEIGHT) / dtile));
    for (let ty = dy0; ty < dy1; ty += 1) {
      for (let tx = dx0; tx < dx1; tx += 1) {
        const h = hash2(tx * 3 + 11, ty * 5 + 7);
        const px = tx * dtile + hash2(tx, ty * 3) * dtile - cam.x;
        const py = ty * dtile + hash2(tx * 7, ty) * dtile - cam.y;
        if (h < 0.34) {
          // A grass tuft: three blades leaning with the wind.
          ctx.strokeStyle = night ? '#557540' : '#63a94a';
          ctx.lineWidth = 2;
          for (let b = -1; b <= 1; b += 1) {
            ctx.beginPath();
            ctx.moveTo(px + b * 4, py);
            ctx.quadraticCurveTo(px + b * 5, py - 6, px + b * 7, py - 10);
            ctx.stroke();
          }
        } else if (h < 0.42) {
          // A wildflower: a dot of colour on a thin stem.
          ctx.strokeStyle = night ? '#648450' : '#529640';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py - 8);
          ctx.stroke();
          ctx.fillStyle = h < 0.38 ? '#e8e4f5' : '#f2c14e';
          ctx.beginPath();
          ctx.arc(px, py - 10, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (h < 0.46) {
          // A mushroom under the trees: a red cap on a pale stem.
          ctx.fillStyle = '#e8e4d8';
          ctx.fillRect(px - 2, py - 6, 4, 7);
          ctx.fillStyle = '#c65b3c';
          ctx.beginPath();
          ctx.arc(px, py - 6, 6, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(px - 2, py - 8, 1.4, 0, Math.PI * 2);
          ctx.arc(px + 2, py - 9, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // The valley's small things: dirt paths, pebbles, puddle glints
    // and fallen logs, placed once by the seeded generator.
    drawDecorGround(ctx, cam, state, night);
  }

  function drawPond(cam, state) {
    const pond = state.world.pond;
    const night = isNight(state.clock);
    ctx.fillStyle = night ? '#23435e' : '#5397bd';
    ctx.beginPath();
    ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#31597a' : '#77b8dc';
    ctx.beginPath();
    ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx * 0.78, pond.ry * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const wob = Math.sin(state.time * 1.4 + i * 2.1) * 6;
      ctx.beginPath();
      ctx.ellipse(pond.x - cam.x, pond.y - cam.y + (i - 1) * 34, pond.rx * (0.3 + i * 0.18) + wob, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Fish shadows gliding under the surface: the pond is alive even
    // when nothing leaps. Three slow orbits, pure function of time.
    for (let i = 0; i < 3; i += 1) {
      const a = state.time * 0.05 + i * 2.1;
      const fx = pond.x - cam.x + Math.cos(a) * pond.rx * 0.55;
      const fy = pond.y - cam.y + Math.sin(a) * pond.ry * 0.55;
      ctx.fillStyle = night ? 'rgba(10,30,50,0.5)' : 'rgba(20,60,90,0.35)';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 11, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Reeds on the rim, lily pads on the water.
    drawPondReeds(ctx, cam, state, night);
    // Sunlight shimmering across the water.
    const shim = Math.sin(state.time * 0.9) * 0.5 + 0.5;
    ctx.strokeStyle = `rgba(255,240,180,${night ? 0.08 : 0.16 + shim * 0.1})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const sx = pond.x - cam.x - pond.rx * 0.5 + i * pond.rx * 0.33;
      const sy = pond.y - cam.y - pond.ry * 0.3 + Math.sin(state.time * 1.2 + i * 1.7) * 8;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy);
      ctx.lineTo(sx + 18, sy);
      ctx.stroke();
    }
    // The bobber, while a line is in the water.
    if (state.fishing && state.fishing.mode !== 'idle') {
      const bob = state.fishing.mode === 'bite' ? Math.sin(state.time * 18) * 3 : 0;
      ctx.fillStyle = '#e14b5a';
      ctx.beginPath();
      ctx.arc(state.fishing.castX - cam.x, state.fishing.castY - cam.y + bob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(state.fishing.castX - cam.x, state.fishing.castY - cam.y + bob - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(state.fishing.castX - cam.x, state.fishing.castY - cam.y, 12 + Math.sin(state.time * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Fish leaping out of the pond, mid-arc.
    if (state.fishing) {
      for (const jump of state.fishing.jumps) {
        const arc = Math.sin((jump.t / jump.maxT) * Math.PI);
        const jx = jump.x - cam.x;
        const jy = jump.y - cam.y - arc * 34;
        ctx.fillStyle = night ? '#5a7a8a' : '#3f6d8a';
        ctx.beginPath();
        ctx.ellipse(jx, jy, 12, 5, -0.5 + arc * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(jx - 10, jy);
        ctx.lineTo(jx - 18, jy - 6);
        ctx.lineTo(jx - 18, jy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(jump.x - cam.x, jump.y - cam.y, 6 + (jump.t / jump.maxT) * 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawShrine(cam, state) {
    const s = state.world.shrine;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    // Stone ring.
    ctx.fillStyle = '#8d8d94';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 58, y + Math.sin(a) * 44, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    // The ember brazier at the centre.
    ctx.fillStyle = '#5c5648';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    // Layered flame, glowing coals, and smoke rising off the shrine.
    drawFlame(ctx, x, y, 1, state.time, s.x);
    drawCoals(ctx, x, y + 4, state.time, s.x);
    drawSmoke(ctx, x, y - 8, 1, state.time, s.x);
  }

  function drawNode(cam, state, node) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (x < -80 || x > VIEW_WIDTH + 80 || y < -80 || y > VIEW_HEIGHT + 80) return;
    const wob = Math.sin(node.wobble) * (node.maxHp - node.hp) * 2;
    const s = node.size;
    if (node.kind === 'tree') {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 5 * s, y - 10, 10 * s, 22);
      // A darker under-canopy, then the layered crown: deep green,
      // mid green, and a sunlit top, with a few bright leaf dots.
      ctx.fillStyle = '#2a5a26';
      ctx.beginPath();
      ctx.arc(x + wob, y - 20 * s, 27 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f7a34';
      ctx.beginPath();
      ctx.arc(x + wob, y - 26 * s, 26 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c8a3a';
      ctx.beginPath();
      ctx.arc(x - 10 * s + wob, y - 38 * s, 18 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5da244';
      ctx.beginPath();
      ctx.arc(x + 8 * s + wob, y - 42 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#79c25f';
      ctx.beginPath();
      ctx.arc(x - 2 * s + wob, y - 46 * s, 5 * s, 0, Math.PI * 2);
      ctx.arc(x + 14 * s + wob, y - 34 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
      if (node.hp < node.maxHp) {
        ctx.strokeStyle = '#e8dcc0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 12, y - 6);
        ctx.lineTo(x + 4, y + 8);
        ctx.stroke();
      }
    } else if (node.kind === 'rock') {
      ctx.fillStyle = '#8a8d94';
      ctx.beginPath();
      ctx.ellipse(x, y, 24 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a9adb6';
      ctx.beginPath();
      ctx.ellipse(x - 6 * s, y - 6 * s, 12 * s, 8 * s, -0.4, 0, Math.PI * 2);
      ctx.fill();
      if (node.hp < node.maxHp) {
        ctx.strokeStyle = '#4a4a52';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 8, y - 10);
        ctx.lineTo(x + 2, y + 4);
        ctx.lineTo(x + 10, y - 2);
        ctx.stroke();
      }
    } else if (node.kind === 'bush') {
      ctx.fillStyle = '#2f6b2a';
      ctx.beginPath();
      ctx.arc(x, y, 20 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f8a34';
      ctx.beginPath();
      ctx.arc(x - 10 * s, y - 6 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c8a3a';
      ctx.beginPath();
      ctx.arc(x + 9 * s, y - 8 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
      // Berries, fat and visible: seven red dots with a pale shine.
      ctx.fillStyle = '#e14b5a';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2 + node.wobble;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 12 * s, y + Math.sin(a) * 9 * s - 4, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2 + node.wobble;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 12 * s - 1.2, y + Math.sin(a) * 9 * s - 5.2, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (node.kind === 'shard') {
      const glow = 0.6 + Math.sin(state.time * 3 + node.wobble) * 0.25;
      ctx.fillStyle = `rgba(255,150,60,${glow})`;
      ctx.beginPath();
      ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(x, y - 16 * s);
      ctx.lineTo(x + 9 * s, y + 6);
      ctx.lineTo(x - 9 * s, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe1a0';
      ctx.beginPath();
      ctx.moveTo(x, y - 10 * s);
      ctx.lineTo(x + 4 * s, y + 2);
      ctx.lineTo(x - 4 * s, y + 2);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'flax') {
      ctx.strokeStyle = '#7fae4e';
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 6, y + 8);
        ctx.quadraticCurveTo(x + i * 6 + Math.sin(state.time * 2 + i) * 3, y - 8, x + i * 7, y - 16);
        ctx.stroke();
      }
      ctx.fillStyle = '#d9c26a';
      ctx.beginPath();
      ctx.arc(x, y - 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStructure(cam, state, s) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#7a7568';
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c5648';
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      // Layered flame over glowing coals, smoke curling up.
      drawFlame(ctx, x, y, 1.15, state.time, s.x);
      drawCoals(ctx, x, y + 2, state.time, s.x);
      drawSmoke(ctx, x, y - 10, 1, state.time, s.x);
      // Crossed logs.
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 2);
      ctx.lineTo(x + 14, y - 4);
      ctx.moveTo(x + 14, y + 2);
      ctx.lineTo(x - 14, y - 4);
      ctx.stroke();
    } else if (s.kind === 'brazier') {
      // A brazier: a stone pedestal, a wide iron bowl, and a flame
      // twice the campfire's — the brightest thing on the night map.
      ctx.fillStyle = '#7a7568';
      ctx.beginPath();
      ctx.ellipse(x, y + 16, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8d8d94';
      ctx.fillRect(x - 10, y - 8, 20, 24);
      ctx.fillStyle = '#6b6b72';
      ctx.fillRect(x - 14, y - 12, 28, 7);
      ctx.fillStyle = '#4a4640';
      ctx.beginPath();
      ctx.ellipse(x, y - 12, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // A tall layered flame over coals, smoke curling up.
      drawFlame(ctx, x, y - 6, 1.9, state.time, s.x);
      drawCoals(ctx, x, y - 10, state.time, s.x);
      drawSmoke(ctx, x, y - 26, 1.4, state.time, s.x);
      ctx.strokeStyle = '#3a2c1c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 10);
      ctx.lineTo(x + 18, y - 14);
      ctx.moveTo(x + 18, y - 10);
      ctx.lineTo(x - 18, y - 14);
      ctx.stroke();
    } else if (s.kind === 'wall') {
      ctx.fillStyle = '#8a6a42';
      ctx.fillRect(x - 26, y - 30, 52, 14);
      ctx.fillStyle = '#a07f52';
      ctx.fillRect(x - 26, y - 16, 52, 14);
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 26, y - 30, 6, 30);
      ctx.fillRect(x + 20, y - 30, 6, 30);
      if (s.hp < 5) {
        ctx.strokeStyle = '#3a2c1c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 28);
        ctx.lineTo(x + 6, y - 4);
        ctx.stroke();
      }
    }
  }

  function drawTrap(cam, state, t) {
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    // A ring of sharpened stakes, half-buried in the dirt.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d7c9a8';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 9);
      ctx.lineTo(x + Math.cos(a + 0.3) * 16, y + Math.sin(a + 0.3) * 9);
      ctx.lineTo(x + Math.cos(a + 0.15) * 5, y + Math.sin(a + 0.15) * 3 - 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWolf(cam, state, wolf) {
    const x = wolf.x - cam.x;
    const y = wolf.y - cam.y;
    const scale = wolf.alpha ? 1.45 : 1;
    const flash = wolf.flash > 0;
    // A shade-wolf is dark, but moonlight rims it so the silhouette reads.
    // The alpha is bigger still, its fur near-black, its eyes ember.
    ctx.fillStyle = flash ? '#5a3a3a' : wolf.alpha ? '#241d26' : '#3a3a48';
    ctx.strokeStyle = wolf.alpha ? 'rgba(255,122,48,0.5)' : 'rgba(170,180,210,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 22 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head toward the player.
    const dx = state.player.x - wolf.x;
    const dy = state.player.y - wolf.y;
    const d = Math.hypot(dx, dy) || 1;
    const hx = x + (dx / d) * 20 * scale;
    const hy = y + (dy / d) * 10 * scale;
    ctx.beginPath();
    ctx.arc(hx, hy, 10 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(hx - 7 * scale, hy - 6 * scale);
    ctx.lineTo(hx - 4 * scale, hy - 14 * scale);
    ctx.lineTo(hx - 1 * scale, hy - 6 * scale);
    ctx.moveTo(hx + 7 * scale, hy - 6 * scale);
    ctx.lineTo(hx + 4 * scale, hy - 14 * scale);
    ctx.lineTo(hx + 1 * scale, hy - 6 * scale);
    ctx.fill();
    // Tail.
    ctx.strokeStyle = flash ? '#5a3a3a' : wolf.alpha ? '#1c151c' : '#2b2b36';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 20 * scale, y);
    ctx.quadraticCurveTo(x - 34 * scale, y - 6 * scale + Math.sin(state.time * 6 + wolf.phase) * 4, x - 38 * scale, y + 2);
    ctx.stroke();
    // Glowing eyes — the thing you see first in the dark. The alpha's
    // burn ember-orange and throw a wider glow.
    const eyeGlow = 0.7 + Math.sin(state.time * 4 + wolf.phase) * 0.3;
    const eye = wolf.alpha ? '255,122,48' : '255,211,77';
    // At night the eyes burn bigger and throw a wider glow.
    const nightEyes = darkness(state.clock) > 0.3;
    const eyeR = wolf.alpha ? 10 : 8;
    ctx.fillStyle = `rgba(${eye},${eyeGlow * 0.25})`;
    ctx.beginPath();
    ctx.arc(hx + (dx / d) * 4, hy - 2, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(${eye},${eyeGlow})`;
    ctx.beginPath();
    ctx.arc(hx + (dx / d) * 4 - 3.5 * scale, hy - 2, 3.4 * scale, 0, Math.PI * 2);
    ctx.arc(hx + (dx / d) * 4 + 3.5 * scale, hy - 2, 3.4 * scale, 0, Math.PI * 2);
    ctx.fill();
    if (nightEyes) {
      ctx.fillStyle = `rgba(${eye},${eyeGlow * 0.5})`;
      ctx.beginPath();
      ctx.arc(hx + (dx / d) * 4 - 3.5 * scale, hy - 2, 1.6 * scale, 0, Math.PI * 2);
      ctx.arc(hx + (dx / d) * 4 + 3.5 * scale, hy - 2, 1.6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fur shading: a darker stripe down the back, a pale belly, and
    // short leg hints under the body.
    ctx.strokeStyle = flash ? '#5a3a3a' : wolf.alpha ? '#120d12' : '#23232e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 14 * scale, y - 8 * scale);
    ctx.quadraticCurveTo(x, y - 13 * scale, x + 14 * scale, y - 8 * scale);
    ctx.stroke();
    ctx.fillStyle = flash ? '#6b4a4a' : wolf.alpha ? '#3a2c30' : '#4e4e60';
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * scale, 12 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = flash ? '#5a3a3a' : wolf.alpha ? '#1c151c' : '#2b2b36';
    ctx.lineWidth = 3;
    for (const lx of [-12, -4, 5, 12]) {
      ctx.beginPath();
      ctx.moveTo(x + lx * scale, y + 9 * scale);
      ctx.lineTo(x + lx * scale, y + 15 * scale);
      ctx.stroke();
    }
    // The alpha's fur is tipped with ember: orange strokes along the
    // back and ears, so the big one reads even in silhouette.
    if (wolf.alpha) {
      ctx.strokeStyle = 'rgba(255,122,48,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 12 * scale, y - 11 * scale);
      ctx.lineTo(x - 8 * scale, y - 15 * scale);
      ctx.moveTo(x - 2 * scale, y - 13 * scale);
      ctx.lineTo(x + 2 * scale, y - 17 * scale);
      ctx.moveTo(x + 9 * scale, y - 11 * scale);
      ctx.lineTo(x + 13 * scale, y - 15 * scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx - 4 * scale, hy - 14 * scale);
      ctx.lineTo(hx - 4 * scale, hy - 17 * scale);
      ctx.moveTo(hx + 4 * scale, hy - 14 * scale);
      ctx.lineTo(hx + 4 * scale, hy - 17 * scale);
      ctx.stroke();
    }
    if (wolf.state === 'lunge') {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - (dx / d) * 26 * scale, y - (dy / d) * 14 * scale);
      ctx.lineTo(x - (dx / d) * 14 * scale, y - (dy / d) * 8 * scale);
      ctx.stroke();
    }
    // A health bar over any wolf that has taken a hit.
    if (wolf.hp < wolf.maxHp) {
      const w = wolf.alpha ? 48 : 34;
      const by = y - 36 * scale;
      ctx.fillStyle = 'rgba(10,14,24,0.75)';
      ctx.fillRect(x - w / 2, by, w, 5);
      ctx.fillStyle = wolf.alpha ? '#ff7a30' : '#e14b5a';
      ctx.fillRect(x - w / 2 + 1, by + 1, (w - 2) * Math.max(0, wolf.hp) / wolf.maxHp, 3);
    }
  }

  function drawDeer(cam, state, deer) {
    const x = deer.x - cam.x;
    const y = deer.y - cam.y;
    // A white tail that flicks as the deer grazes.
    const tailFlick = Math.sin(state.time * 3 + deer.x * 0.01) * 0.35;
    ctx.fillStyle = '#e8e4d8';
    ctx.save();
    ctx.translate(x - 15, y - 2);
    ctx.rotate(-0.6 + tailFlick);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, -4);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = deer.flash > 0 ? '#d8c9a8' : '#a07a4e';
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // A pale belly and a white rump patch.
    ctx.fillStyle = deer.flash > 0 ? '#e8dcc0' : '#c9a06a';
    ctx.beginPath();
    ctx.ellipse(x - 2, y + 5, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 14, y - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.fillStyle = deer.flash > 0 ? '#d8c9a8' : '#8a6a42';
    ctx.beginPath();
    ctx.ellipse(x + 9, y - 16, 4, 2.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 19, y - 16, 4, 2.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Branched antlers: a main beam with two tines on each side.
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    for (const side of [1, -1]) {
      const bx = x + 14 + side * 2;
      const by = y - 16;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + side * 2, by - 10, bx + side * 5, by - 16);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + side * 2, by - 8);
      ctx.lineTo(bx + side * 6, by - 12);
      ctx.moveTo(bx + side * 4, by - 13);
      ctx.lineTo(bx + side * 8, by - 18);
      ctx.stroke();
      ctx.lineWidth = 3;
    }
    // Legs, mid-step.
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 2.5;
    const stepSwing = Math.sin(state.time * 2 + deer.x * 0.02) * 3;
    for (const lx of [-9, -3, 4, 10]) {
      ctx.beginPath();
      ctx.moveTo(x + lx, y + 6);
      ctx.lineTo(x + lx + stepSwing * (lx % 2 === 0 ? 1 : -1) * 0.4, y + 13);
      ctx.stroke();
    }
    // A health bar over a deer that has taken a hit.
    if (deer.hp < deer.maxHp) {
      ctx.fillStyle = 'rgba(10,14,24,0.75)';
      ctx.fillRect(x - 17, y - 34, 34, 5);
      ctx.fillStyle = '#e0a03c';
      ctx.fillRect(x - 16, y - 33, 32 * Math.max(0, deer.hp) / deer.maxHp, 3);
    }
  }

  function drawPlayer(cam, state) {
    const p = state.player;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const rolling = p.rollTime > 0;
    const bob = Math.sin(p.steps) * (rolling ? 0 : 1.5);
    // Idle breathing: when the keeper stands still, the cloak rises
    // and falls slowly; walking keeps the step bob instead.
    const breathe = p.moving ? 0 : Math.sin(state.time * 2.2) * 1.1;
    ctx.save();
    ctx.translate(x, y + bob * 0.4);
    if (rolling) ctx.rotate(Math.PI * 2 * (1 - p.rollTime / 0.22));
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // At night the keeper carries a faint ember halo, so the player
    // always pops against the dark ground instead of sinking into it.
    if (darkness(state.clock) > 0.35) {
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 36);
      halo.addColorStop(0, 'rgba(255,190,100,0.32)');
      halo.addColorStop(1, 'rgba(255,190,100,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
    }
    // Two-tone cloak: rust-red outside, a darker lining showing at
    // the hem and the shoulders, breathing with the keeper.
    const cloakH = 20 + breathe;
    ctx.fillStyle = p.hurtFlash > 0 ? '#e8e8e8' : '#c65b3c';
    ctx.beginPath();
    ctx.moveTo(0, -cloakH);
    ctx.quadraticCurveTo(13, -6, 11, 12);
    ctx.quadraticCurveTo(0, 16, -11, 12);
    ctx.quadraticCurveTo(-13, -6, 0, -cloakH);
    ctx.fill();
    ctx.fillStyle = p.hurtFlash > 0 ? '#e8e8e8' : '#8a3a26';
    ctx.beginPath();
    ctx.moveTo(-9, 8);
    ctx.quadraticCurveTo(0, 13, 9, 8);
    ctx.quadraticCurveTo(0, 16, -9, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, -cloakH + 4);
    ctx.quadraticCurveTo(0, -cloakH + 8, 8, -cloakH + 4);
    ctx.quadraticCurveTo(0, -cloakH, -8, -cloakH + 4);
    ctx.fill();
    // A gold scarf at the neck, its end fluttering behind.
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, -13, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const flutter = Math.sin(state.time * 3.2) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.quadraticCurveTo(-12, -10 + flutter, -16, -6 + flutter);
    ctx.lineTo(-13, -3 + flutter);
    ctx.quadraticCurveTo(-9, -7, -4, -10);
    ctx.closePath();
    ctx.fill();
    // Hood + face.
    ctx.fillStyle = p.hurtFlash > 0 ? '#e8e8e8' : '#a84a30';
    ctx.beginPath();
    ctx.arc(0, -16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.faceX * 3, -15 + p.faceY * 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // A satchel on the right hip, opposite the lantern, with its
    // strap across the chest.
    ctx.strokeStyle = '#5c4426';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(13, 4);
    ctx.stroke();
    ctx.fillStyle = '#8a6a42';
    ctx.beginPath();
    ctx.roundRect(12, 2, 9, 11, 2);
    ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath();
    ctx.roundRect(12, 2, 9, 4, 2);
    ctx.fill();
    // The tool in hand, swung toward the mouse.
    const aim = Math.atan2(state.mouseWorld.y - p.y, state.mouseWorld.x - p.x);
    const swing = p.swingTime > 0 ? Math.sin((1 - p.swingTime / 0.34) * Math.PI) * 1.1 : 0;
    const armAngle = aim + (p.swingTime > 0 ? swing - 0.55 : 0);
    ctx.save();
    ctx.rotate(armAngle);
    ctx.translate(10, 0);
    if (p.tool === 'axe') {
      ctx.strokeStyle = '#7a5a38';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
      ctx.fillStyle = '#b9bec8';
      ctx.beginPath();
      ctx.moveTo(20, -6);
      ctx.lineTo(28, 0);
      ctx.lineTo(20, 6);
      ctx.closePath();
      ctx.fill();
    } else if (p.tool === 'spear') {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(26, 0);
      ctx.stroke();
      ctx.fillStyle = '#d7dce4';
      ctx.beginPath();
      ctx.moveTo(26, -4);
      ctx.lineTo(36, 0);
      ctx.lineTo(26, 4);
      ctx.closePath();
      ctx.fill();
    } else {
      // Torch: a small flame in hand, two layers flickering with the
      // wind — orange outside, white-hot at the core.
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      const tf = flameFlicker(state.time, p.x);
      const fl = 5.5 * tf;
      const lean = Math.sin(state.time * 7) * 1.5;
      ctx.fillStyle = 'rgba(255,140,50,0.55)';
      ctx.beginPath();
      ctx.arc(16 + lean, -1, fl * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(16 + lean, -1, fl, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe1a0';
      ctx.beginPath();
      ctx.arc(16 + lean, -1, fl * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // The lantern hangs at the belt: a storm-glass lamp with a warm
    // core, swaying gently as the keeper walks.
    if (p.hasLantern) {
      const swayX = Math.sin(p.steps * 1.2) * 2.5;
      const swayRot = Math.sin(state.time * 1.6) * 0.08;
      ctx.save();
      ctx.translate(-16.5 + swayX, 2);
      ctx.rotate(swayRot);
      ctx.translate(16.5 - swayX, -2);
      ctx.fillStyle = '#3a2c18';
      ctx.beginPath();
      ctx.roundRect(-21, 2, 9, 12, 2);
      ctx.fill();
      const lfl = 3 + Math.sin(state.time * 9 + 1) * 0.8;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(-16.5, 8, lfl, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe1a0';
      ctx.beginPath();
      ctx.arc(-16.5, 8, lfl * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawParticles(cam, state) {
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of state.floaters) {
      const a = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawGhost(cam, state) {
    const build = state.build;
    if (!build.mode) return;
    const x = build.ghostX - cam.x;
    const y = build.ghostY - cam.y;
    ctx.save();
    ctx.globalAlpha = 0.65;
    if (build.mode === 'campfire') {
      ctx.fillStyle = build.valid ? '#ffb347' : '#e14b5a';
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (build.mode === 'brazier') {
      ctx.fillStyle = build.valid ? '#ffb347' : '#e14b5a';
      ctx.beginPath();
      ctx.ellipse(x, y - 14, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 8, y - 14, 16, 22);
      ctx.beginPath();
      ctx.arc(x, y - 22, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (build.mode === 'trap') {
      ctx.fillStyle = build.valid ? '#d7c9a8' : '#e14b5a';
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 16, y + Math.sin(a) * 9);
        ctx.lineTo(x + Math.cos(a + 0.3) * 16, y + Math.sin(a + 0.3) * 9);
        ctx.lineTo(x + Math.cos(a + 0.15) * 5, y + Math.sin(a + 0.15) * 3 - 14);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = build.valid ? '#a07f52' : '#e14b5a';
      ctx.fillRect(x - 26, y - 30, 52, 30);
    }
    ctx.restore();
    ctx.strokeStyle = build.valid ? 'rgba(255,255,255,0.8)' : 'rgba(225,75,90,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawLights(cam, state) {
    const dark = darkness(state.clock);
    lightCtx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    lightCtx.fillStyle = `rgba(8,12,34,${dark})`;
    lightCtx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    lightCtx.globalCompositeOperation = 'destination-out';
    const holes = [];
    holes.push({ x: state.world.shrine.x - cam.x, y: state.world.shrine.y - cam.y, r: 210 });
    for (const s of state.structures) {
      if (s.kind === 'campfire') holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: RECIPES.campfire.light });
      else if (s.kind === 'brazier') holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: RECIPES.brazier.light });
    }
    if (state.player.hasTorch) {
      holes.push({ x: state.player.x - cam.x, y: state.player.y - cam.y, r: 190 });
    }
    if (state.player.hasLantern) {
      holes.push({ x: state.player.x - cam.x, y: state.player.y - cam.y, r: RECIPES.lantern.light });
    }
    for (const hole of holes) {
      const flick = flameFlicker(state.time, hole.x);
      const grad = lightCtx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r * flick);
      grad.addColorStop(0, 'rgba(0,0,0,0.94)');
      grad.addColorStop(0.6, 'rgba(0,0,0,0.48)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = grad;
      lightCtx.beginPath();
      lightCtx.arc(hole.x, hole.y, hole.r * flick, 0, Math.PI * 2);
      lightCtx.fill();
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm tint pooled around each fire.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const hole of holes) {
      const grad = ctx.createRadialGradient(hole.x, hole.y, 8, hole.x, hole.y, hole.r * 0.7);
      grad.addColorStop(0, 'rgba(255,160,60,0.26)');
      grad.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWeather(cam, state) {
    const clock = state.clock;
    const phase = phaseOf(clock);
    // The sky first: sun glare by day, moon + stars + shooting star
    // at night, dusk/dawn tints as the light changes hands.
    drawSky(ctx, state);
    // Drifting clouds soften the light.
    ctx.save();
    ctx.globalAlpha = phase === 'day' ? 0.16 : 0.08;
    ctx.fillStyle = '#ffffff';
    for (const cloud of state.world.clouds) {
      const cx = ((cloud.x + state.time * cloud.speed) % (WORLD_WIDTH + 400)) - 200 - cam.x;
      const cy = cloud.y - cam.y;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cloud.s, cloud.s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // The wet sheen rain leaves on the ground.
    drawWetSheen(ctx, state, cam);
    // Fireflies after dark.
    if (phase === 'night' || phase === 'dusk') {
      for (const fly of state.world.fireflies) {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.6 + fly.phase));
        ctx.fillStyle = `rgba(190,255,140,${tw * 0.8})`;
        ctx.beginPath();
        ctx.arc(fly.x - cam.x + Math.sin(state.time + fly.phase) * 8, fly.y - cam.y + Math.cos(state.time * 0.8 + fly.phase) * 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Rain showers.
    if (clock.rain > 0.3) {
      ctx.strokeStyle = 'rgba(180,200,230,0.45)';
      ctx.lineWidth = 1.5;
      const drops = 90;
      for (let i = 0; i < drops; i += 1) {
        const hx = hash2(i, 7);
        const hy = hash2(i, 13);
        const x = (hx * (VIEW_WIDTH + 200) + state.time * 60) % (VIEW_WIDTH + 100) - 50;
        const y = (hy * (VIEW_HEIGHT + 200) + state.time * 520) % (VIEW_HEIGHT + 100) - 50;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 16);
        ctx.stroke();
      }
    }
    // God rays at dawn and dusk: low sun shafts slanting across the
    // valley, the moment the light changes hands.
    if (phase === 'dawn' || phase === 'dusk') {
      ctx.save();
      ctx.globalAlpha = phase === 'dawn' ? 0.10 : 0.13;
      ctx.fillStyle = '#ffd678';
      for (let i = 0; i < 5; i += 1) {
        const rx = ((i * 271 + state.time * 6) % (VIEW_WIDTH + 400)) - 200;
        ctx.beginPath();
        ctx.moveTo(rx, -40);
        ctx.lineTo(rx + 90, -40);
        ctx.lineTo(rx + 260, VIEW_HEIGHT + 40);
        ctx.lineTo(rx + 170, VIEW_HEIGHT + 40);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    // Fog at the edges.
    if (clock.fog > 0.12) {
      const fogGrad = ctx.createRadialGradient(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.32, VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.85);
      fogGrad.addColorStop(0, 'rgba(200,210,220,0)');
      fogGrad.addColorStop(1, `rgba(200,210,220,${clock.fog * 0.5})`);
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
    // Vignette (softened in the v5-fix: 0.20, was 0.28).
    const vig = ctx.createRadialGradient(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.42, VIEW_WIDTH / 2, VIEW_HEIGHT / 2, VIEW_HEIGHT * 0.95);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.20)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  function draw(state, screen) {
    const cam = cameraFor(state);
    drawGround(cam, state);
    drawPond(cam, state);
    drawShrine(cam, state);
    // Y-sorted entities so nearer things overlap farther ones.
    const drawables = [];
    for (const node of state.world.nodes) if (node.alive) drawables.push({ y: node.y, draw: () => drawNode(cam, state, node) });
    for (const s of state.structures) drawables.push({ y: s.y, draw: () => drawStructure(cam, state, s) });
    for (const t of state.traps.traps) drawables.push({ y: t.y, draw: () => drawTrap(cam, state, t) });
    for (const deer of state.deer) if (!deer.dead) drawables.push({ y: deer.y, draw: () => drawDeer(cam, state, deer) });
    for (const wolf of state.pack.wolves) if (!wolf.dead) drawables.push({ y: wolf.y, draw: () => drawWolf(cam, state, wolf) });
    drawables.push({ y: state.player.y, draw: () => drawPlayer(cam, state) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    // Leaves falling from the trees drift down in front of the world.
    drawLeaves(ctx, cam, state);
    drawParticles(cam, state);
    drawGhost(cam, state);
    drawLights(cam, state);
    drawWeather(cam, state);
    // Screen-space warnings, on top of everything else.
    drawThreatArrows(ctx, state, cam);
    drawLowHealthVignette(ctx, state);
    return cam;
  }

  return { draw, resize, cameraFor };
}
