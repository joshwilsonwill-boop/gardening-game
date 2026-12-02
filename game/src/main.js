// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and year summary.
//
// ?seed=N fixes the weather and the garden. ?shot=cover|play|harvest|summary
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  buySeed, createGarden, endDay, harvestBed, plantSeed, waterBed,
  yearRating, EVENT_RAIN, EVENT_SEASON, EVENT_YEAR_END,
} from './state.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE,
  createInput, TOOL_HARVEST, TOOL_SEED, TOOL_WATER,
} from './input.js';
import {
  createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';
import { soundCoin, soundHarvest, soundPlant, soundSeason, soundWater, toggleMute } from './sound.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, createRandom(seed));
  let painted = 0;
  function paint() {
    renderer.draw(scene.garden, scene.screen, scene.ui, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let garden = createGarden(createRandom(seed));
  const input = createInput(canvas, {
    selectTool(tool, crop) {
      ui.tool = tool;
      if (crop) ui.seed = crop;
    },
    bedClick(bedIndex) {
      if (screen !== SCREEN_PLAY) return;
      const bed = garden.beds[bedIndex];
      if (!bed) return;
      if (bed.ready) {
        if (harvestBed(garden, bedIndex) > 0) { soundHarvest(); soundCoin(); }
        return;
      }
      if (ui.tool === TOOL_SEED) {
        if (plantSeed(garden, bedIndex, ui.seed)) soundPlant();
      } else if (ui.tool === TOOL_WATER) {
        if (waterBed(garden, bedIndex)) soundWater();
      } else if (ui.tool === TOOL_HARVEST) {
        if (harvestBed(garden, bedIndex) > 0) { soundHarvest(); soundCoin(); }
      }
    },
    buySeed(crop) {
      if (screen === SCREEN_PLAY && buySeed(garden, crop)) soundCoin();
    },
  });
  const ui = { tool: TOOL_SEED, seed: 'carrot', mouse: { x: -100, y: -100, down: false } };
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden = createGarden(createRandom(seed));
    ui.tool = TOOL_SEED;
    ui.seed = 'carrot';
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest for coins.');
  }

  function finishYear() {
    garden.rating = yearRating(garden);
    screen = SCREEN_SUMMARY;
    if (garden.earned > best) {
      best = garden.earned;
      saveBest(best);
    }
    announce(`The year is done. You earned ${garden.earned} coins. ${garden.rating.title}.`);
  }

  function doEndDay() {
    const events = endDay(garden);
    if (events & EVENT_YEAR_END) { finishYear(); return; }
    if (events & EVENT_SEASON) soundSeason();
    if (events & EVENT_RAIN) soundWater();
    announce(`Day ${garden.day}. ${garden.log[0] || ''}`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_SUMMARY)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY) {
      doEndDay();
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) doEndDay();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    void elapsed;
    handleActions();
    ui.mouse = input.mouse();
    renderer.draw(garden, screen, ui, best);
  }

  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'r' && screen === SCREEN_SUMMARY) startGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
