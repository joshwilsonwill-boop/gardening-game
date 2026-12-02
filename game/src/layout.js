// One place for every rectangle on screen, so input hit-testing and the
// renderer always agree. Canvas is 1280 x 720.
import { BOTTOM_BAR, GRID_COLS, GRID_ROWS, LEFT_PANEL, TOP_BAR, VIEW } from './config.js';

export const GARDEN = {
  x: LEFT_PANEL + 16,
  y: TOP_BAR + 14,
  width: VIEW.width - LEFT_PANEL - 32,
  height: VIEW.height - TOP_BAR - BOTTOM_BAR - 28,
};

export function bedRect(index) {
  const gap = 12;
  const bedWidth = (GARDEN.width - gap * (GRID_COLS - 1)) / GRID_COLS;
  const bedHeight = (GARDEN.height - gap * (GRID_ROWS - 1)) / GRID_ROWS;
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GARDEN.x + col * (bedWidth + gap),
    y: GARDEN.y + row * (bedHeight + gap),
    width: bedWidth,
    height: bedHeight,
  };
}

export function bedAt(px, py) {
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) {
    const rect = bedRect(index);
    if (px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height) return index;
  }
  return -1;
}

/** The four seed packets and the watering can, stacked in the left panel. */
export function toolRects() {
  const rects = [];
  const x = 12;
  let y = TOP_BAR + 14;
  for (let index = 0; index < 4; index += 1) {
    rects.push({ kind: 'seed', cropIndex: index, x, y, width: LEFT_PANEL - 24, height: 62 });
    y += 70;
  }
  rects.push({ kind: 'water', x, y, width: LEFT_PANEL - 24, height: 62 });
  y += 70;
  rects.push({ kind: 'harvest', x, y, width: LEFT_PANEL - 24, height: 62 });
  return rects;
}

export function toolAt(px, py) {
  for (const rect of toolRects()) {
    if (px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height) return rect;
  }
  return null;
}

/** End Day button, bottom right of the garden area. */
export const END_DAY_BUTTON = {
  x: VIEW.width - 216,
  y: VIEW.height - BOTTOM_BAR + 12,
  width: 200,
  height: 50,
};

/** Buy buttons sit at the right edge of each seed packet. */
export function buyRect(packet) {
  return { x: packet.x + packet.width - 52, y: packet.y + 8, width: 44, height: 24 };
}

export function inRect(rect, px, py) {
  return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
}
