// Mouse and keyboard. The player picks a tool (a seed, the watering can, or
// the harvest glove) and clicks beds; Space ends the day, P pauses, M mutes.
import { CROP_ORDER } from './config.js';
import { bedAt, buyRect, END_DAY_BUTTON, inRect, toolAt, toolRects } from './layout.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

export function createInput(canvas, hooks) {
  let actions = 0;
  let direction = 0;
  let mouseX = -100;
  let mouseY = -100;
  let mouseDown = false;

  const scale = () => canvas.getBoundingClientRect();

  function position(event) {
    const rect = scale();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function clickAt(px, py) {
    if (inRect(END_DAY_BUTTON, px, py)) {
      actions |= ACTION_END_DAY;
      return;
    }
    const tool = toolAt(px, py);
    if (tool) {
      if (tool.kind === 'seed') {
        const packet = toolRects()[tool.cropIndex];
        if (inRect(buyRect(packet), px, py)) {
          hooks.buySeed(CROP_ORDER[tool.cropIndex]);
          return;
        }
        hooks.selectTool(TOOL_SEED, CROP_ORDER[tool.cropIndex]);
      } else if (tool.kind === 'water') hooks.selectTool(TOOL_WATER, null);
      else hooks.selectTool(TOOL_HARVEST, null);
      return;
    }
    const bed = bedAt(px, py);
    if (bed >= 0) hooks.bedClick(bed);
  }

  canvas.addEventListener('mousemove', (event) => {
    const pos = position(event);
    mouseX = pos.x;
    mouseY = pos.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    mouseDown = true;
    const pos = position(event);
    mouseX = pos.x;
    mouseY = pos.y;
    clickAt(pos.x, pos.y);
  });
  canvas.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('mouseleave', () => { mouseX = -100; mouseY = -100; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    else if (key === 'e') actions |= ACTION_END_DAY;
    else if (key === 'm') actions |= ACTION_MUTE;
    else if (key === 'w') hooks.selectTool(TOOL_WATER, null);
    else if (key === 'h') hooks.selectTool(TOOL_HARVEST, null);
    else if (key >= '1' && key <= '4') hooks.selectTool(TOOL_SEED, CROP_ORDER[Number(key) - 1]);
    else if (key === 'arrowleft') direction = -1;
    else if (key === 'arrowright') direction = 1;
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if ((key === 'arrowleft' && direction === -1) || (key === 'arrowright' && direction === 1)) direction = 0;
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    mouse() { return { x: mouseX, y: mouseY, down: mouseDown }; },
  };
}
