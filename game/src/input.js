// Keyboard and mouse, read fresh every frame. The game asks this module
// what is held down and which one-shot actions happened since last frame;
// it never touches the DOM itself.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ROLL = 4;
export const ACTION_INTERACT = 8;
export const ACTION_BUILD_FIRE = 16;
export const ACTION_BUILD_WALL = 32;
export const ACTION_CRAFT_TORCH = 64;
export const ACTION_COOK = 128;
export const ACTION_EAT = 256;
export const ACTION_TOOL_1 = 512;
export const ACTION_TOOL_2 = 1024;
export const ACTION_TOOL_3 = 2048;
export const ACTION_MUTE = 4096;
export const ACTION_BUILD_TRAP = 8192;
export const ACTION_CRAFT_BANDAGE = 16384;
export const ACTION_USE_BANDAGE = 32768;
export const ACTION_BUILD_BRAZIER = 65536;
export const ACTION_CRAFT_LANTERN = 131072;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM | ACTION_ROLL,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_INTERACT,
  KeyF: ACTION_BUILD_FIRE,
  KeyG: ACTION_BUILD_WALL,
  KeyT: ACTION_CRAFT_TORCH,
  KeyM: ACTION_COOK,
  KeyQ: ACTION_EAT,
  KeyR: ACTION_BUILD_TRAP,
  KeyB: ACTION_CRAFT_BANDAGE,
  KeyH: ACTION_USE_BANDAGE,
  KeyU: ACTION_BUILD_BRAZIER,
  KeyL: ACTION_CRAFT_LANTERN,
  Digit1: ACTION_TOOL_1,
  Digit2: ACTION_TOOL_2,
  Digit3: ACTION_TOOL_3,
  KeyN: ACTION_MUTE,
};

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = 640;
  let mouseY = 360;
  let mouseDown = false;
  let clickPos = null;

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(codeOf(event));
    keys.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / Math.max(1, rect.width);
    mouseX = (event.clientX - rect.left) * scale;
    mouseY = (event.clientY - rect.top) * scale;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    mouseDown = true;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / Math.max(1, rect.width);
    mouseX = (event.clientX - rect.left) * scale;
    mouseY = (event.clientY - rect.top) * scale;
    // The click keeps its own position: a swing or a build lands where the
    // mouse was pressed, not where the camera has drifted to since.
    clickPos = { x: mouseX, y: mouseY };
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    // Held movement, -1/0/1 on each axis (WASD or arrows).
    move() {
      const left = keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0;
      const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
      const up = keys.has('KeyW') || keys.has('ArrowUp') ? -1 : 0;
      const down = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
      return { x: left + right, y: up + down };
    },
    mouse() {
      return { x: mouseX, y: mouseY, down: mouseDown };
    },
    takeClick() {
      const was = clickPos;
      clickPos = null;
      return was;
    },
    takeActions() {
      let actions = 0;
      for (const code of pressed) {
        const flag = KEY_ACTIONS[code];
        if (flag !== undefined) actions |= flag;
      }
      pressed.clear();
      return actions;
    },
  };
}
