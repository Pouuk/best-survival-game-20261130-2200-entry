// The HUD and the screens, drawn in the same art as the world: health
// and hunger bars, the day clock, the six-slot inventory, the craft
// panel, and the title / win / game-over screens.
import { RECIPES, TOOL_NAMES, TOOLS } from './config.js';
import { INVENTORY_SLOTS } from './gather.js';
import { dayLabel, phaseOf, skyDial } from './daynight.js';
import { drawBanner } from './feedback.js';
import { objectiveLine } from './objective.js';
import { questLine, QUEST_REWARD_EMBER, questDone, questForDay } from './quests.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const SLOT_ICONS = {
  wood: { draw: drawWoodIcon },
  stone: { draw: drawStoneIcon },
  berries: { draw: drawBerryIcon },
  ember: { draw: drawEmberIcon },
  fiber: { draw: drawFiberIcon },
  meals: { draw: drawMealIcon },
  bandages: { draw: drawBandageIcon },
  venison: { draw: drawVenisonIcon },
  fish: { draw: drawFishIcon },
  roast: { draw: drawRoastIcon },
  grilled: { draw: drawGrilledIcon },
};

function drawWoodIcon(ctx, x, y) {
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(x - 8, y - 3, 16, 6);
  ctx.fillStyle = '#c9a06a';
  ctx.beginPath();
  ctx.arc(x + 8, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
}
function drawStoneIcon(ctx, x, y) {
  ctx.fillStyle = '#8a8d94';
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9bdc8';
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 2, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}
function drawBerryIcon(ctx, x, y) {
  ctx.fillStyle = '#e14b5a';
  ctx.beginPath();
  ctx.arc(x - 4, y + 2, 4.5, 0, Math.PI * 2);
  ctx.arc(x + 4, y + 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8a34';
  ctx.fillRect(x - 1, y - 7, 2, 5);
}
function drawEmberIcon(ctx, x, y) {
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x + 6, y + 5);
  ctx.lineTo(x - 6, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe1a0';
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x + 3, y + 3);
  ctx.lineTo(x - 3, y + 3);
  ctx.closePath();
  ctx.fill();
}
function drawFiberIcon(ctx, x, y) {
  ctx.strokeStyle = '#d9c26a';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 5, y + 7);
    ctx.lineTo(x + i * 6, y - 7);
    ctx.stroke();
  }
}
function drawMealIcon(ctx, x, y) {
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.arc(x, y + 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b06a';
  ctx.beginPath();
  ctx.arc(x, y, 6, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x - 5, y - 1, 10, 2);
}
function drawBandageIcon(ctx, x, y) {
  ctx.fillStyle = '#e8e4d8';
  ctx.beginPath();
  ctx.roundRect(x - 9, y - 6, 18, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#e14b5a';
  ctx.fillRect(x - 2, y - 4, 4, 8);
  ctx.fillRect(x - 5, y - 2, 10, 4);
}
function drawVenisonIcon(ctx, x, y) {
  // A haunch of venison: dark red meat with a bone.
  ctx.fillStyle = '#8a3a2a';
  ctx.beginPath();
  ctx.ellipse(x - 1, y + 1, 8, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c65b3c';
  ctx.beginPath();
  ctx.ellipse(x - 2, y, 5, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8e4d8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 4);
  ctx.lineTo(x + 10, y - 8);
  ctx.stroke();
  ctx.fillStyle = '#e8e4d8';
  ctx.beginPath();
  ctx.arc(x + 10, y - 8, 2.5, 0, Math.PI * 2);
  ctx.fill();
}
function drawFishIcon(ctx, x, y) {
  ctx.fillStyle = '#3f6d8a';
  ctx.beginPath();
  ctx.ellipse(x - 1, y, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 9, y);
  ctx.lineTo(x - 15, y - 5);
  ctx.lineTo(x - 15, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8ecf5';
  ctx.beginPath();
  ctx.arc(x + 3, y - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
}
function drawRoastIcon(ctx, x, y) {
  // A roast on the bone, browned over the fire.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.ellipse(x - 1, y + 1, 9, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.ellipse(x - 2, y, 6, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8e4d8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 7, y - 4);
  ctx.lineTo(x + 11, y - 9);
  ctx.stroke();
  ctx.fillStyle = '#e8e4d8';
  ctx.beginPath();
  ctx.arc(x + 11, y - 9, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 8);
  ctx.lineTo(x + 1, y - 13);
  ctx.lineTo(x + 4, y - 8);
  ctx.closePath();
  ctx.fill();
}
function drawGrilledIcon(ctx, x, y) {
  // A grilled fish: golden, scored with char lines.
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.ellipse(x - 1, y, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 9, y);
  ctx.lineTo(x - 15, y - 5);
  ctx.lineTo(x - 15, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 4);
  ctx.lineTo(x - 2, y + 4);
  ctx.moveTo(x - 1, y - 4);
  ctx.lineTo(x + 2, y + 4);
  ctx.stroke();
  ctx.fillStyle = '#20160a';
  ctx.beginPath();
  ctx.arc(x + 3, y - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function bar(ctx, x, y, w, h, value, max, fill, label, icon) {
  // A soft shadow grounds the panel, so it reads as a framed card
  // over the world instead of a flat box.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(10,14,24,0.72)';
  ctx.beginPath();
  ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, (w * value) / max), h, 4);
  ctx.fill();
  if (icon === 'heart') {
    ctx.fillStyle = '#ffd9de';
    ctx.beginPath();
    ctx.moveTo(x + 13, y + h / 2 + 5);
    ctx.bezierCurveTo(x + 5, y + h / 2 - 3, x + 8, y + h / 2 - 9, x + 13, y + h / 2 - 4);
    ctx.bezierCurveTo(x + 18, y + h / 2 - 9, x + 21, y + h / 2 - 3, x + 13, y + h / 2 + 5);
    ctx.fill();
  } else if (icon === 'berry') {
    ctx.fillStyle = '#e14b5a';
    ctx.beginPath();
    ctx.arc(x + 11, y + h / 2 + 2, 4.5, 0, Math.PI * 2);
    ctx.arc(x + 17, y + h / 2 + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f8a34';
    ctx.fillRect(x + 12, y + h / 2 - 7, 2, 5);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + (icon ? 26 : 8), y + h / 2 + 0.5);
}

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');

  function drawClock(state, x, y) {
    const r = 30;
    const phase = phaseOf(state.clock);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(x + 3, y + 4, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,24,0.72)';
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.fill();
    // Sky: gold by day, deep blue by night.
    const night = phase === 'night' || phase === 'dusk';
    ctx.fillStyle = night ? '#16233f' : '#f2c14e';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (!night) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    // The sun/moon rides the dial; a small arc shows the day passing.
    const dial = skyDial(state.clock);
    const angle = -Math.PI / 2 + dial * Math.PI * 2;
    const ox = x + Math.cos(angle) * r * 0.62;
    const oy = y + Math.sin(angle) * r * 0.62;
    ctx.fillStyle = night ? '#e8ecf5' : '#ffdf6b';
    ctx.beginPath();
    ctx.arc(ox, oy, 7, 0, Math.PI * 2);
    ctx.fill();
    if (night) {
      ctx.fillStyle = '#16233f';
      ctx.beginPath();
      ctx.arc(ox + 3, oy - 2, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + dial * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dayLabel(state.clock), x, y + r + 16);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = phase === 'night' ? '#ffb3a0' : 'rgba(255,255,255,0.85)';
    const phaseText = phase === 'day' ? 'Day — gather' : phase === 'dusk' ? 'Dusk — get to fire' : phase === 'night' ? 'Night — wolves hunt' : 'Dawn — you made it';
    ctx.fillText(phaseText, x, y + r + 32);
  }

  function drawInventory(state) {
    const slots = INVENTORY_SLOTS;
    const w = 62;
    const gap = 8;
    const total = slots.length * w + (slots.length - 1) * gap;
    let x = (1280 - total) / 2;
    const y = 720 - 78;
    ctx.font = 'bold 14px system-ui, sans-serif';
    for (const slot of slots) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 3, w, 66, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(10,14,24,0.72)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, 66, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      SLOT_ICONS[slot.key].draw(ctx, x + w / 2, y + 22);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(String(state.inventory[slot.key]), x + w / 2, y + 44);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(slot.label, x + w / 2, y + 58);
      x += w + gap;
    }
    // Tools above the inventory.
    const ty = y - 34;
    ctx.textAlign = 'left';
    TOOLS.forEach((tool, i) => {
      const tx = (1280 - total) / 2 + i * 92;
      const active = state.player.tool === tool;
      const locked = tool === 'torch' && !state.player.hasTorch;
      ctx.fillStyle = active ? 'rgba(255,180,80,0.9)' : 'rgba(10,14,24,0.72)';
      ctx.beginPath();
      ctx.roundRect(tx, ty, 84, 24, 6);
      ctx.fill();
      ctx.fillStyle = active ? '#20160a' : locked ? 'rgba(255,255,255,0.4)' : '#fff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(`${i + 1} ${TOOL_NAMES[tool]}${locked ? ' 🔒' : ''}`, tx + 8, ty + 13);
    });
  }

  function drawCraftPanel(state) {
    const x = 1280 - 238;
    const y = 108;
    const rows = [
      { key: 'campfire', hotkey: 'F', cost: '5 wood · 3 stone', desc: 'light + cooking' },
      { key: 'brazier', hotkey: 'U', cost: '5 stone · 3 ember', desc: 'big light + warmth' },
      { key: 'wall', hotkey: 'G', cost: '4 wood', desc: 'blocks wolves' },
      { key: 'trap', hotkey: 'R', cost: '3 wood · 2 stone', desc: 'hurts wolves' },
      { key: 'torch', hotkey: 'T', cost: '2 wood · 1 ember', desc: 'portable light' },
      { key: 'lantern', hotkey: 'L', cost: '2 wood · 1 ember', desc: 'walks with you' },
      { key: 'meal', hotkey: 'M', cost: '2 berries · near fire', desc: '+42 hunger' },
      { key: 'roast', hotkey: 'M', cost: '1 venison · near fire', desc: '+60 hunger' },
      { key: 'grilled', hotkey: 'M', cost: '1 fish · near fire', desc: '+50 hunger' },
      { key: 'bandage', hotkey: 'B', cost: '2 fiber', desc: 'heals 25 HP' },
    ];
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 4, 222, 30 + rows.length * 46, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,24,0.78)';
    ctx.beginPath();
    ctx.roundRect(x, y, 222, 30 + rows.length * 46, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Craft & build', x + 14, y + 16);
    rows.forEach((row, i) => {
      const ry = y + 30 + i * 46;
      const recipe = RECIPES[row.key];
      const affordable = row.key === 'torch'
        ? !state.player.hasTorch && state.inventory.wood >= 2 && state.inventory.ember >= 1
        : row.key === 'lantern'
          ? !state.player.hasLantern && state.inventory.wood >= 2 && state.inventory.ember >= 1
          : row.key === 'meal'
          ? state.inventory.berries >= 2
          : row.key === 'roast'
            ? state.inventory.venison >= 1
            : row.key === 'grilled'
              ? state.inventory.fish >= 1
              : Object.entries(recipe.cost).every(([k, v]) => state.inventory[k] >= v);
      ctx.fillStyle = affordable ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.03)';
      ctx.beginPath();
      ctx.roundRect(x + 8, ry, 206, 40, 6);
      ctx.fill();
      ctx.fillStyle = affordable ? '#fff' : 'rgba(255,255,255,0.55)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`[${row.hotkey}] ${recipe.label}`, x + 16, ry + 13);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`${row.cost} — ${row.desc}`, x + 16, ry + 29);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('F/U/G/R place · B bandage · H heal · M cook', x + 14, y + 30 + rows.length * 46 - 6);
  }

  function drawTopBar(state) {
    const p = state.player;
    bar(ctx, 16, 16, 300, 26, p.health, 100, p.health < 30 ? '#e14b5a' : '#5ec96a', `HP ${Math.ceil(p.health)}`, 'heart');
    bar(ctx, 16, 48, 300, 26, p.hunger, 100, p.hunger < 30 ? '#e0a03c' : '#e0b13c', `HUNGER ${Math.ceil(p.hunger)}`, 'berry');
    drawClock(state, 640, 46);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Score ${state.score}`, 1264, 26);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(`Wolves driven off ${state.wolvesDriven} · Built ${state.structures.length}`, 1264, 46);
    ctx.fillText(state.audioMuted ? 'Sound off (N)' : 'Sound on (N)', 1264, 64);
    // The objective line, centred under the clock: the goal of the
    // game, readable at a glance from any screenshot. Bigger and
    // bolder than before, with the day's quest on its own line under it.
    const objective = objectiveLine(state);
    ctx.font = 'bold 18px system-ui, sans-serif';
    const ow = ctx.measureText(objective).width + 32;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect((1280 - ow) / 2 + 3, 120, ow, 34, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,24,0.78)';
    ctx.beginPath();
    ctx.roundRect((1280 - ow) / 2, 116, ow, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.textAlign = 'center';
    ctx.fillText(objective, 640, 134);
    const quest = questLine(state);
    ctx.font = 'bold 15px system-ui, sans-serif';
    const qw = ctx.measureText(quest).width + 32;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect((1280 - qw) / 2 + 3, 160, qw, 30, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,24,0.78)';
    ctx.beginPath();
    ctx.roundRect((1280 - qw) / 2, 156, qw, 30, 8);
    ctx.fill();
    // The done state lives INSIDE the pill, in the same dark panel +
    // cream text as the objective: a small soft-green check, the quest
    // label dimmed and struck through, the reward in cream. Never a
    // bright floating line over the world.
    if (questDone(state)) {
      const q = questForDay(state.clock.day);
      const check = '✓ ';
      const label = q.label;
      const tail = ` — done · +${QUEST_REWARD_EMBER} ember`;
      const cw = ctx.measureText(check).width;
      const lw = ctx.measureText(label).width;
      const tw = ctx.measureText(tail).width;
      const x0 = 640 - (cw + lw + tw) / 2;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7cc98a';
      ctx.fillText(check, x0, 172);
      ctx.fillStyle = 'rgba(255,225,160,0.6)';
      ctx.fillText(label, x0 + cw, 172);
      ctx.strokeStyle = 'rgba(255,225,160,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0 + cw, 172);
      ctx.lineTo(x0 + cw + lw, 172);
      ctx.stroke();
      ctx.fillStyle = '#ffe1a0';
      ctx.fillText(tail, x0 + cw + lw, 172);
      ctx.textAlign = 'center';
    } else {
      ctx.fillStyle = '#ffe1a0';
      ctx.fillText(quest, 640, 172);
    }
  }

  function drawMessage(state) {
    const build = state.build;
    if (build.messageTime > 0 && build.message) {
      ctx.globalAlpha = Math.min(1, build.messageTime);
      ctx.fillStyle = 'rgba(10,14,24,0.8)';
      ctx.font = 'bold 15px system-ui, sans-serif';
      const w = ctx.measureText(build.message).width + 28;
      ctx.beginPath();
      ctx.roundRect((1280 - w) / 2, 84, w, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe1a0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(build.message, 640, 100);
      ctx.globalAlpha = 1;
    }
  }

  function drawHint(state) {
    if (state.time < 14 && state.screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(10,14,24,0.7)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const text = 'WASD move · Click to chop / gather / fight · E eat or fish at the pond · F campfire · U brazier · G wall · R trap · B bandage · L lantern · H heal · Space roll';
      const w = ctx.measureText(text).width + 24;
      ctx.beginPath();
      ctx.roundRect((1280 - w) / 2, 720 - 146, w, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(text, 640, 720 - 133);
    }
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(8,12,26,0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(title, 640, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '18px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, 640, 310 + i * 30);
    });
  }

  function draw(state, screen) {
    ctx.textBaseline = 'middle';
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawTopBar(state);
      drawInventory(state);
      drawCraftPanel(state);
      drawMessage(state);
      drawBanner(ctx, state.feedback);
      drawHint(state);
      if (screen === SCREEN_PAUSED) {
        overlay('Paused', ['Press P or Esc to keep playing.'], '#ffd678');
      }
      return;
    }
    if (screen === SCREEN_TITLE) {
      overlay('EMBERKEEP', [
        'You are Wren, keeper of the last ember-shrine.',
        'Gather by day. Build by dusk. Hold the fire at night.',
        'Survive 5 days — the vale endures, or it goes dark.',
        '',
        'WASD move · Click chop / gather / fight · E eat · F campfire · G wall · R trap · B bandage · L lantern · Space roll',
        'Press Space or click to begin.',
      ], '#ffb347');
      return;
    }
    if (screen === SCREEN_WIN) {
      overlay('THE VALE ENDURES', [
        `Five days survived. Score ${state.score} · Wolves driven off ${state.wolvesDriven} · Built ${state.structures.length}.`,
        'The ember never went out. Thank you, keeper.',
        'Press Space to play again.',
      ], '#ffd678');
      return;
    }
    if (screen === SCREEN_OVER) {
      overlay('THE EMBER DIED', [
        `You survived ${Math.min(state.clock.day, 5)} day${state.clock.day === 1 ? '' : 's'}. Score ${state.score}.`,
        'The wolves own the valley now — until the next keeper tries.',
        'Press Space to try again.',
      ], '#e14b5a');
    }
  }

  return { draw };
}
