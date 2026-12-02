// Screenshot scenes for ?shot=cover|play|harvest|summary. Each one plays the
// real rules forward from a fresh garden with a simple autopilot, so the frame
// is what a real game looks like and the same seed always gives the same frame.
// The autopilot plants a mix of crops on different days, so the beds show
// several crops at several stages of growth.
import { CROPS, CROP_ORDER } from './config.js';
import { bedRect } from './layout.js';
import {
  buySeed, createGarden, endDay, favoriteCrop, harvestBed,
  plantSeed, waterBed, yearRating, EVENT_YEAR_END,
} from './state.js';
import { SCREEN_PLAY, SCREEN_SUMMARY } from './render.js';

/** One morning of chores: harvest what is ripe, plant empty beds with a mix of crops, water all. */
const PLANT_SEQUENCE = ['favorite', 'carrot', 'tomato', 'kale', 'pumpkin', 'favorite', 'kale', 'pumpkin'];

function autopilotDay(garden, plan) {
  for (let i = 0; i < garden.beds.length; i += 1) {
    if (garden.beds[i].ready) harvestBed(garden, i);
  }
  for (let i = 0; i < garden.beds.length; i += 1) {
    if (garden.beds[i].crop) continue;
    const slot = PLANT_SEQUENCE[plan.next % PLANT_SEQUENCE.length];
    plan.next += 1;
    const wanted = slot === 'favorite' ? favoriteCrop(garden.day) : slot;
    let crop = null;
    if (garden.seeds[wanted] > 0) crop = wanted;
    else {
      for (const key of CROP_ORDER) {
        if (garden.seeds[key] > 0) { crop = key; break; }
      }
    }
    if (!crop && garden.coins >= CROPS[wanted].seedCost) {
      if (buySeed(garden, wanted)) crop = wanted;
    }
    if (crop) plantSeed(garden, i, crop);
  }
  for (let i = 0; i < garden.beds.length; i += 1) waterBed(garden, i);
}

/** A quiet morning: water only, so ripe crops stay on the beds for the shot. */
function waterOnlyMorning(garden) {
  for (let i = 0; i < garden.beds.length; i += 1) waterBed(garden, i);
}

/** Keep a few seeds in the pouch so the inventory reads as a real garden. */
function topUpSeeds(garden) {
  for (const key of CROP_ORDER) {
    while (garden.seeds[key] < 2 && garden.coins >= CROPS[key].seedCost) buySeed(garden, key);
  }
}

function runDays(garden, days, plan) {
  for (let day = 0; day < days; day += 1) {
    autopilotDay(garden, plan);
    const events = endDay(garden);
    if (events & EVENT_YEAR_END) return true;
  }
  return false;
}

function bedCentre(index) {
  const rect = bedRect(index);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, down: false };
}

function firstBed(garden, wanted) {
  for (let i = 0; i < garden.beds.length; i += 1) {
    const bed = garden.beds[i];
    if (wanted === 'thirsty' && bed.crop && !bed.ready && bed.moisture === 0) return i;
    if (wanted === 'ready' && bed.ready) return i;
    if (wanted === 'empty' && !bed.crop) return i;
    if (wanted === 'planted' && bed.crop) return i;
  }
  return -1;
}

/**
 * Stage the named scene in a fresh garden and return the screen to draw,
 * the best score to show, and the UI state (tool in hand, cursor spot).
 */
export function stageShot(name, random) {
  const garden = createGarden(random);
  const plan = { next: 0 };
  const ui = { tool: 'seed', seed: 'carrot', mouse: { x: -100, y: -100, down: false } };
  if (name === 'play') {
    runDays(garden, 2, plan);
    autopilotDay(garden, plan);
    topUpSeeds(garden);
    ui.tool = 'seed';
    ui.seed = 'tomato';
    const planted = firstBed(garden, 'planted');
    ui.mouse = planted >= 0 ? bedCentre(planted) : { x: -100, y: -100, down: false };
    return { garden, screen: SCREEN_PLAY, best: 0, ui };
  }
  if (name === 'harvest') {
    runDays(garden, 7, plan);
    waterOnlyMorning(garden);
    topUpSeeds(garden);
    ui.tool = 'harvest';
    const ready = firstBed(garden, 'ready');
    ui.mouse = ready >= 0 ? bedCentre(ready) : { x: -100, y: -100, down: false };
    return { garden, screen: SCREEN_PLAY, best: garden.earned, ui };
  }
  if (name === 'summary') {
    runDays(garden, 40, plan);
    autopilotDay(garden, plan);
    for (let i = 0; i < garden.beds.length; i += 1) {
      if (garden.beds[i].ready) harvestBed(garden, i);
    }
    garden.rating = yearRating(garden);
    return { garden, screen: SCREEN_SUMMARY, best: garden.earned, ui };
  }
  // Cover: a rich mid-summer garden, beds at every stage, can in hand.
  // The last morning only waters, so ripe crops stay on the beds.
  runDays(garden, 13, plan);
  waterOnlyMorning(garden);
  topUpSeeds(garden);
  ui.tool = 'water';
  const thirsty = firstBed(garden, 'thirsty');
  const planted = firstBed(garden, 'planted');
  const target = thirsty >= 0 ? thirsty : planted;
  ui.mouse = target >= 0 ? bedCentre(target) : { x: -100, y: -100, down: false };
  return { garden, screen: SCREEN_PLAY, best: garden.earned, ui };
}
