// The valley's small things: fallen logs, dirt paths, pebbles, puddle
// glints, reeds and lily pads at the pond, and leaves falling from the
// trees. All of it is placed once by the seeded world generator, and
// everything animated here is a pure function of state.time — the same
// seed and the same frame always paint the same valley.
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function inPond(pond, x, y, pad) {
  const nx = (x - pond.x) / (pond.rx + pad);
  const ny = (y - pond.y) / (pond.ry + pad);
  return nx * nx + ny * ny < 1;
}

export function generateDecor(rng, world) {
  const { pond, shrine } = world;
  const farFromShrine = (x, y, d) => Math.hypot(x - shrine.x, y - shrine.y) >= d;
  const spot = (minShrine) => {
    for (let tries = 0; tries < 40; tries += 1) {
      const x = rng.range(80, WORLD_WIDTH - 80);
      const y = rng.range(80, WORLD_HEIGHT - 80);
      if (!farFromShrine(x, y, minShrine)) continue;
      if (inPond(pond, x, y, 60)) continue;
      return { x, y };
    }
    return null;
  };

  // Fallen logs: old trunks lying where they dropped, bark and cut rings.
  const logs = [];
  for (let i = 0; i < 5; i += 1) {
    const s = spot(210);
    if (!s) continue;
    logs.push({ x: s.x, y: s.y, angle: rng.range(0, Math.PI), len: rng.range(46, 72) });
  }
  // Dirt paths: worn patches where feet keep going — shrine to pond,
  // shrine to the east treeline, and two wanderers' trails.
  const paths = [];
  const pathSpots = [
    { x: shrine.x - 260, y: shrine.y + 215, rx: 110, ry: 42, rot: 0.6 },
    { x: shrine.x + 300, y: shrine.y - 60, rx: 96, ry: 36, rot: -0.3 },
    { x: shrine.x - 60, y: shrine.y - 300, rx: 88, ry: 34, rot: 1.2 },
    { x: shrine.x + 180, y: shrine.y + 330, rx: 78, ry: 30, rot: 0.9 },
  ];
  for (const p of pathSpots) {
    paths.push({ x: p.x + rng.range(-30, 30), y: p.y + rng.range(-30, 30), rx: p.rx, ry: p.ry, rot: p.rot });
  }
  // Pebbles: small grey stones catching the light.
  const pebbles = [];
  for (let i = 0; i < 24; i += 1) {
    const s = spot(190);
    if (!s) continue;
    pebbles.push({ x: s.x, y: s.y, r: rng.range(2.5, 5) });
  }
  // Puddle glints: shallow rain pools that shine after a shower.
  const puddles = [];
  for (let i = 0; i < 5; i += 1) {
    const s = spot(220);
    if (!s) continue;
    puddles.push({ x: s.x, y: s.y, rx: rng.range(18, 34), ry: rng.range(10, 18) });
  }
  // Reeds: tall green stalks ringing the pond's edge, swaying.
  const reeds = [];
  for (let i = 0; i < 10; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    reeds.push({
      x: pond.x + Math.cos(a) * (pond.rx + 8),
      y: pond.y + Math.sin(a) * (pond.ry + 8),
      h: rng.range(22, 36),
      phase: rng.range(0, Math.PI * 2),
    });
  }
  // Lily pads: flat green discs floating on the pond, one with a flower.
  const lilies = [];
  for (let i = 0; i < 6; i += 1) {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(0.15, 0.62);
    lilies.push({
      x: pond.x + Math.cos(a) * pond.rx * r,
      y: pond.y + Math.sin(a) * pond.ry * r,
      r: rng.range(9, 15),
      flower: i === 2,
    });
  }
  return { logs, paths, pebbles, puddles, reeds, lilies };
}

export function decorCounts(state) {
  const d = state.world.decor;
  if (!d) return { logs: 0, paths: 0, pebbles: 0, puddles: 0, reeds: 0, lilies: 0 };
  return {
    logs: d.logs.length,
    paths: d.paths.length,
    pebbles: d.pebbles.length,
    puddles: d.puddles.length,
    reeds: d.reeds.length,
    lilies: d.lilies.length,
  };
}

export function drawDecorGround(ctx, cam, state, night) {
  const d = state.world.decor;
  if (!d) return;
  // Dirt paths first, under everything else on the ground.
  for (const p of d.paths) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x < -160 || x > 1440 || y < -120 || y > 840) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.rot);
    ctx.fillStyle = night ? '#75644a' : '#bfa474';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#87764f' : '#c4ab7d';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.rx * 0.62, p.ry * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Pebbles.
  for (const p of d.pebbles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x < -20 || x > 1300 || y < -20 || y > 740) continue;
    ctx.fillStyle = night ? '#686c74' : '#9a9da6';
    ctx.beginPath();
    ctx.ellipse(x, y, p.r, p.r * 0.7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = night ? '#868a94' : '#c2c5cc';
    ctx.beginPath();
    ctx.ellipse(x - p.r * 0.25, y - p.r * 0.3, p.r * 0.45, p.r * 0.3, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Puddle glints: a pale pool with a white shine line.
  for (const p of d.puddles) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x < -60 || x > 1340 || y < -40 || y > 760) continue;
    ctx.fillStyle = night ? 'rgba(100,140,180,0.5)' : 'rgba(160,200,230,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - p.rx * 0.5, y - 1);
    ctx.lineTo(x + p.rx * 0.3, y - 1);
    ctx.stroke();
  }
  // Fallen logs, with bark stripes and a cut ring at each end.
  for (const log of d.logs) {
    const x = log.x - cam.x;
    const y = log.y - cam.y;
    if (x < -90 || x > 1370 || y < -90 || y > 810) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(log.angle);
    ctx.fillStyle = night ? '#54432c' : '#7a5a38';
    ctx.beginPath();
    ctx.roundRect(-log.len / 2, -8, log.len, 16, 7);
    ctx.fill();
    ctx.strokeStyle = night ? '#443522' : '#5c4426';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-log.len / 2 + 6, i * 5);
      ctx.lineTo(log.len / 2 - 6, i * 5);
      ctx.stroke();
    }
    ctx.fillStyle = night ? '#948468' : '#d9c49a';
    ctx.beginPath();
    ctx.arc(-log.len / 2, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = night ? '#75644a' : '#a8895f';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-log.len / 2, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-log.len / 2, 0, 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPondReeds(ctx, cam, state, night) {
  const d = state.world.decor;
  if (!d) return;
  // Reeds sway in the wind; lily pads float still, one in flower.
  for (const r of d.reeds) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -20 || x > 1300 || y < -60 || y > 760) continue;
    const sway = Math.sin(state.time * 1.4 + r.phase) * 3;
    ctx.strokeStyle = night ? '#446638' : '#4c8a3a';
    ctx.lineWidth = 2.5;
    for (let b = -1; b <= 1; b += 1) {
      ctx.beginPath();
      ctx.moveTo(x + b * 4, y);
      ctx.quadraticCurveTo(x + b * 5 + sway * 0.4, y - r.h * 0.6, x + b * 6 + sway, y - r.h);
      ctx.stroke();
    }
    ctx.fillStyle = night ? '#75644a' : '#8a6a42';
    ctx.beginPath();
    ctx.ellipse(x + sway, y - r.h - 3, 3, 6, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const l of d.lilies) {
    const x = l.x - cam.x;
    const y = l.y - cam.y;
    if (x < -30 || x > 1310 || y < -30 || y > 750) continue;
    ctx.fillStyle = night ? '#3a7834' : '#3f8a34';
    ctx.beginPath();
    ctx.ellipse(x, y, l.r, l.r * 0.62, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // The notch cut out of every pad.
    ctx.fillStyle = night ? '#23435e' : '#4d8fb5';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + l.r * 0.9, y - l.r * 0.35);
    ctx.lineTo(x + l.r * 0.9, y + l.r * 0.35);
    ctx.closePath();
    ctx.fill();
    if (l.flower) {
      ctx.fillStyle = '#f2a0c0';
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 4, y - 4 + Math.sin(a) * 4, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd678';
      ctx.beginPath();
      ctx.arc(x, y - 4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Leaves falling from the trees: each tree sheds one leaf on a slow
// loop, drifting down and sideways. Pure function of state.time, so
// the same frame always shows the same leaves.
export function drawLeaves(ctx, cam, state) {
  for (const node of state.world.nodes) {
    if (!node.alive || node.kind !== 'tree') continue;
    const x0 = node.x - cam.x;
    const y0 = node.y - cam.y;
    if (x0 < -40 || x0 > 1320 || y0 < -120 || y0 > 800) continue;
    const seed = hash2(node.id * 13 + 5, 3);
    const prog = (state.time * 0.14 + seed) % 1;
    const lx = x0 + Math.sin(state.time * 1.5 + seed * 9) * 10 + prog * 14 - 7;
    const ly = y0 - 30 + prog * 84;
    const fade = prog > 0.85 ? (1 - prog) / 0.15 : 1;
    ctx.save();
    ctx.globalAlpha = 0.85 * fade;
    ctx.translate(lx, ly);
    ctx.rotate(seed * Math.PI * 2 + state.time * 0.8);
    ctx.fillStyle = seed < 0.5 ? '#e0a03c' : '#7fae4e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
