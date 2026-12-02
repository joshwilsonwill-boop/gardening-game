// Everything the player sees, drawn procedurally on one canvas: the sky and
// garden, the beds with crops at four growth stages, the watering can in the
// player's hand, the seed and harvest inventory, and the season calendar.
import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_COINS, SEASONS, TOTAL_DAYS, VIEW,
} from './config.js';
import { bedAt, bedRect, buyRect, END_DAY_BUTTON, GARDEN, toolRects } from './layout.js';
import { dayInSeason, favoriteCrop, growthStage, seasonOf } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

const INK = '#2d2a1e';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c48f';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Verdana, Geneva, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at its stage, rooted at (x, y) on the soil line. */
function drawCrop(ctx, cropKey, stage, x, y, scale) {
  const crop = CROPS[cropKey];
  const s = scale;
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  if (stage === 0) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 10 * s);
    ctx.stroke();
    leaf(ctx, x - 4 * s, y - 10 * s, 9 * s, -0.7, crop.sprout);
    leaf(ctx, x + 4 * s, y - 10 * s, 9 * s, 0.7, crop.sprout);
    return;
  }
  const height = stage === 1 ? 22 : stage === 2 ? 34 : 44;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - height * s);
  ctx.stroke();
  const leaves = stage === 1 ? 3 : stage === 2 ? 5 : 6;
  for (let i = 0; i < leaves; i += 1) {
    const angle = -1.1 + (i / (leaves - 1)) * 2.2;
    const ly = y - (8 + (i % 3) * 11) * s;
    leaf(ctx, x, ly, 12 * s, angle, crop.sprout);
  }
  if (stage === 2) {
    ctx.fillStyle = '#fff176';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + (-12 + i * 12) * s, y - (height - 2) * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 3) {
    ctx.fillStyle = crop.fruit;
    if (cropKey === 'carrot') {
      for (let i = 0; i < 3; i += 1) {
        const fx = x + (-14 + i * 14) * s;
        ctx.beginPath();
        ctx.moveTo(fx - 5 * s, y - 2 * s);
        ctx.lineTo(fx + 5 * s, y - 2 * s);
        ctx.lineTo(fx, y + 8 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (cropKey === 'pumpkin') {
      ctx.beginPath();
      ctx.arc(x - 10 * s, y - 6 * s, 10 * s, 0, Math.PI * 2);
      ctx.arc(x + 10 * s, y - 6 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f9a825';
      ctx.beginPath();
      ctx.arc(x - 10 * s, y - 9 * s, 4 * s, 0, Math.PI * 2);
      ctx.arc(x + 10 * s, y - 9 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (cropKey === 'kale') {
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(x + (-15 + i * 10) * s, y - (10 + (i % 2) * 8) * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(x + (-14 + i * 9) * s, y - (12 + (i % 2) * 10) * s, 6.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** The watering can, drawn at the cursor when the water tool is in hand. */
function drawWateringCan(ctx, x, y, scale) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#4a90d9';
  ctx.strokeStyle = '#2f6db3';
  ctx.lineWidth = 2 * s;
  roundRect(ctx, -16 * s, -8 * s, 34 * s, 22 * s, 5 * s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6db3f2';
  ctx.beginPath();
  ctx.moveTo(18 * s, -2 * s);
  ctx.lineTo(38 * s, -14 * s);
  ctx.lineTo(40 * s, -8 * s);
  ctx.lineTo(20 * s, 4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8ec6f5';
  ctx.beginPath();
  ctx.arc(40 * s, -12 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2f6db3';
  ctx.beginPath();
  ctx.arc(-20 * s, 2 * s, 9 * s, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#9fd8ff';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc((46 + i * 3) * s, (-4 + i * 6) * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, season) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, season.sky);
  gradient.addColorStop(0.55, '#e8f3d8');
  gradient.addColorStop(1, '#cfe8b0');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTopBar(ctx, garden) {
  ctx.fillStyle = '#3d6b35';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#2c4f27';
  ctx.fillRect(0, 60, VIEW.width, 4);
  text(ctx, 'Sunny Acres', 16, 26, 24, '#fff8e7', 'left');
  text(ctx, 'a little garden game', 16, 48, 11, '#cfe8b0', 'left');
  // Season calendar: four seasons, ten day dots each, today lit up.
  const calX = 268;
  const calW = 470;
  const seasonW = calW / 4;
  for (let s = 0; s < 4; s += 1) {
    const sx = calX + s * seasonW;
    const season = SEASONS[s];
    const active = seasonOf(garden.day) === s;
    ctx.fillStyle = active ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, sx + 2, 8, seasonW - 4, 48, 8);
    ctx.fill();
    text(ctx, season.name, sx + seasonW / 2, 20, 11, active ? '#ffffff' : '#d8e6c8', 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNumber = s * DAYS_PER_SEASON + d + 1;
      const dx = sx + 14 + d * ((seasonW - 28) / (DAYS_PER_SEASON - 1));
      const isToday = dayNumber === garden.day;
      const isPast = dayNumber < garden.day;
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? season.color : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(dx, 42, isToday ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#fff8e7';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  const rightX = 768;
  const shownDay = Math.min(garden.day, TOTAL_DAYS);
  text(ctx, `Day ${shownDay} of ${TOTAL_DAYS}`, rightX, 22, 15, '#fff8e7', 'left');
  text(ctx, `${SEASONS[seasonOf(shownDay)].name} ${dayInSeason(shownDay)}`, rightX, 44, 12, '#cfe8b0', 'left');
  text(ctx, `Weather: ${garden.weather.name}`, 920, 22, 13, '#fff8e7', 'left');
  text(ctx, `${favoriteCrop(garden.day) === 'kale' ? 'Winter Kale' : CROPS[favoriteCrop(garden.day)].name} grows fast now`, 920, 44, 11, '#ffe9a8', 'left');
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1130, 32, 13, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'C', 1130, 33, 13, '#7a5b00', 'center');
  text(ctx, `${garden.coins} coins`, 1150, 32, 16, '#fff8e7', 'left');
}

function drawLeftPanel(ctx, garden, ui) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, 8, 72, 180, 560, 10);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SEED POUCH', 18, 92, 12, '#8a6d3b', 'left');
  const rects = toolRects();
  for (let i = 0; i < 4; i += 1) {
    const cropKey = CROP_ORDER[i];
    const crop = CROPS[cropKey];
    const rect = rects[i];
    const selected = ui.tool === 'seed' && ui.seed === cropKey;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf3d8';
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e07b39' : PANEL_EDGE;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawCrop(ctx, cropKey, 3, rect.x + 26, rect.y + 48, 0.8);
    text(ctx, crop.name, rect.x + 48, rect.y + 18, 13, INK, 'left');
    const fav = favoriteCrop(garden.day) === cropKey;
    text(ctx, fav ? 'in season x2' : `${crop.growth} days`, rect.x + 48, rect.y + 36, 11, fav ? '#2e7d32' : '#8a6d3b', 'left');
    text(ctx, `have ${garden.seeds[cropKey]}`, rect.x + 48, rect.y + 52, 11, INK, 'left');
    const buy = buyRect(rect);
    ctx.fillStyle = garden.coins >= crop.seedCost ? '#4caf50' : '#b0a58a';
    roundRect(ctx, buy.x, buy.y, buy.width, buy.height, 5);
    ctx.fill();
    text(ctx, `+ ${crop.seedCost}`, buy.x + buy.width / 2, buy.y + buy.height / 2 + 1, 11, '#ffffff', 'center');
  }
  const waterRect = rects[4];
  const waterSelected = ui.tool === 'water';
  ctx.fillStyle = waterSelected ? '#d6e9ff' : '#e8f2fd';
  roundRect(ctx, waterRect.x, waterRect.y, waterRect.width, waterRect.height, 8);
  ctx.fill();
  ctx.strokeStyle = waterSelected ? '#2f6db3' : PANEL_EDGE;
  ctx.lineWidth = waterSelected ? 3 : 1.5;
  ctx.stroke();
  drawWateringCan(ctx, waterRect.x + 34, waterRect.y + 34, 0.85);
  text(ctx, 'Watering can', waterRect.x + 62, waterRect.y + 26, 13, INK, 'left');
  text(ctx, 'key W, click a bed', waterRect.x + 62, waterRect.y + 44, 11, '#8a6d3b', 'left');
  const harvestRect = rects[5];
  const harvestSelected = ui.tool === 'harvest';
  ctx.fillStyle = harvestSelected ? '#ffe9a8' : '#fdf3d8';
  roundRect(ctx, harvestRect.x, harvestRect.y, harvestRect.width, harvestRect.height, 8);
  ctx.fill();
  ctx.strokeStyle = harvestSelected ? '#e07b39' : PANEL_EDGE;
  ctx.lineWidth = harvestSelected ? 3 : 1.5;
  ctx.stroke();
  text(ctx, 'Harvest glove', harvestRect.x + 62, harvestRect.y + 26, 13, INK, 'left');
  text(ctx, 'key H, click ripe crops', harvestRect.x + 62, harvestRect.y + 44, 11, '#8a6d3b', 'left');
  ctx.fillStyle = '#8a6d3b';
  ctx.beginPath();
  ctx.arc(harvestRect.x + 34, harvestRect.y + 32, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath();
  ctx.arc(harvestRect.x + 34, harvestRect.y + 32, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'How to play', 18, 508, 12, '#8a6d3b', 'left');
  const tips = ['1 to 4 pick a seed,', 'click a bed to plant.', 'Water daily or crops wilt.', 'Click ripe crops to harvest.', 'Space ends the day.'];
  tips.forEach((line, i) => text(ctx, line, 18, 528 + i * 16, 12, INK, 'left'));
  text(ctx, `Goal: earn ${GOAL_COINS} coins`, 18, 606, 12, '#2e7d32', 'left');
  text(ctx, `by Day ${TOTAL_DAYS}.`, 18, 624, 12, '#2e7d32', 'left');
}

function drawBeds(ctx, garden, ui) {
  const hovered = ui.mouse.x >= 0 ? bedAt(ui.mouse.x, ui.mouse.y) : -1;
  for (let i = 0; i < garden.beds.length; i += 1) {
    const bed = garden.beds[i];
    const rect = bedRect(i);
    const wet = bed.moisture > 0;
    ctx.fillStyle = wet ? '#5d3a1a' : '#8a5a2b';
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
    ctx.fill();
    ctx.strokeStyle = wet ? '#4a2d14' : '#6b4423';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = wet ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let row = 1; row <= 3; row += 1) {
      const fy = rect.y + (row * rect.height) / 4;
      ctx.beginPath();
      ctx.moveTo(rect.x + 10, fy);
      ctx.lineTo(rect.x + rect.width - 10, fy);
      ctx.stroke();
    }
    const cx = rect.x + rect.width / 2;
    const soilY = rect.y + rect.height - 34;
    if (!bed.crop) {
      text(ctx, 'empty bed', cx, rect.y + rect.height / 2, 13, 'rgba(255,248,231,0.75)', 'center');
    } else {
      const stage = growthStage(bed);
      drawCrop(ctx, bed.crop, stage, cx, soilY, 1.5);
      const crop = CROPS[bed.crop];
      text(ctx, crop.name, cx, rect.y + 18, 13, '#fff8e7', 'center');
      if (bed.ready) {
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.arc(rect.x + rect.width - 22, rect.y + 20, 13, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, '!', rect.x + rect.width - 22, rect.y + 21, 15, '#7a5b00', 'center');
        text(ctx, 'READY', cx, rect.y + rect.height - 12, 12, '#ffd94d', 'center');
      } else if (bed.wilt > 0) {
        text(ctx, 'WILTED, water me', cx, rect.y + rect.height - 12, 12, '#ffb74d', 'center');
      } else if (bed.moisture > 0) {
        text(ctx, 'watered', cx, rect.y + rect.height - 12, 12, '#9fd8ff', 'center');
      } else {
        text(ctx, 'thirsty', cx, rect.y + rect.height - 12, 12, '#ffccbc', 'center');
      }
      const need = crop.growth;
      const pct = Math.min(1, bed.growth / need);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, rect.x + 16, rect.y + rect.height - 26, rect.width - 32, 6, 3);
      ctx.fill();
      ctx.fillStyle = bed.ready ? '#ffd94d' : '#8bc34a';
      roundRect(ctx, rect.x + 16, rect.y + rect.height - 26, (rect.width - 32) * pct, 6, 3);
      ctx.fill();
    }
    if (i === hovered) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x - 2, rect.y - 2, rect.width + 4, rect.height + 4, 14);
      ctx.stroke();
    }
  }
}

function drawBottomBar(ctx, garden) {
  const y = VIEW.height - 74;
  ctx.fillStyle = '#3d6b35';
  ctx.fillRect(0, y, VIEW.width, 74);
  ctx.fillStyle = '#2c4f27';
  ctx.fillRect(0, y, VIEW.width, 4);
  text(ctx, 'HARVEST', 16, y + 20, 12, '#cfe8b0', 'left');
  let hx = 16;
  for (const cropKey of CROP_ORDER) {
    const crop = CROPS[cropKey];
    drawCrop(ctx, cropKey, 3, hx + 12, y + 56, 0.7);
    text(ctx, `${crop.name} x${garden.harvested[cropKey]}`, hx + 26, y + 52, 12, '#fff8e7', 'left');
    hx += 150;
  }
  text(ctx, `Earned ${garden.earned} coins  |  Spent ${garden.spent}  |  Planted ${garden.planted}  |  Watered ${garden.watered}`, 640, y + 30, 12, '#cfe8b0', 'left');
  const latest = garden.log[0] || '';
  text(ctx, latest, 640, y + 54, 12, '#fff8e7', 'left');
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.width, END_DAY_BUTTON.height, 10);
  ctx.fill();
  text(ctx, 'End Day  (Space)', END_DAY_BUTTON.x + END_DAY_BUTTON.width / 2, END_DAY_BUTTON.y + 26, 15, '#4a3200', 'center');
}

function drawCursorTool(ctx, garden, ui) {
  if (ui.mouse.x < 0) return;
  if (ui.tool === 'water') {
    drawWateringCan(ctx, ui.mouse.x + 8, ui.mouse.y - 6, 1);
    if (ui.mouse.down) {
      ctx.fillStyle = 'rgba(159, 216, 255, 0.7)';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(ui.mouse.x + 44 + i * 4, ui.mouse.y + 6 + i * 7, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (ui.tool === 'harvest') {
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.arc(ui.mouse.x + 10, ui.mouse.y + 10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf3d8';
    ctx.beginPath();
    ctx.arc(ui.mouse.x + 10, ui.mouse.y + 10, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOverlay(ctx, title, lines, button) {
  ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 120 + lines.length * 30;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, title, VIEW.width / 2, y + 44, 30, INK, 'center');
  lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, y + 88 + i * 30, 16, '#5d5340', 'center'));
  if (button) text(ctx, button, VIEW.width / 2, y + h - 26, 14, '#2e7d32', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(garden, screen, ui, best) {
    const season = SEASONS[seasonOf(Math.min(garden.day, TOTAL_DAYS))];
    drawSky(ctx, season);
    drawTopBar(ctx, garden);
    drawLeftPanel(ctx, garden, ui);
    drawBeds(ctx, garden, ui);
    drawBottomBar(ctx, garden);
    drawCursorTool(ctx, garden, ui);
    if (screen === SCREEN_TITLE) {
      drawOverlay(ctx, 'Sunny Acres', [
        'Plant seeds, water them every day, harvest for coins.',
        'Crops planted in their favourite season grow twice as fast.',
        `Rain waters every bed for free. Reach ${GOAL_COINS} coins by Day 40.`,
        `Best harvest so far: ${best} coins.`,
      ], 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay(ctx, 'Paused', ['The garden waits for you.'], 'Press P or Space to keep playing');
    } else if (screen === SCREEN_SUMMARY) {
      const { title, stars } = garden.rating;
      const starLine = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'No stars yet, the soil forgives.';
      drawOverlay(ctx, 'The year is done', [
        `${title} ${starLine}`,
        `You earned ${garden.earned} coins in ${TOTAL_DAYS} days.`,
        `You planted ${garden.planted} seeds and picked ${Object.values(garden.harvested).reduce((a, b) => a + b, 0)} crops.`,
        `Carrots ${garden.harvested.carrot}, Tomatoes ${garden.harvested.tomato}, Kale ${garden.harvested.kale}, Pumpkins ${garden.harvested.pumpkin}.`,
        `Best harvest so far: ${best} coins.`,
      ], 'Press R to plant a new year');
    }
  }
  return { draw };
}
