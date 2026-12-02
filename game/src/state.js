// The garden itself: beds, seeds, water, coins and the calendar.
// One bed holds one crop; a crop grows only on days its soil is wet.
// Plant in the crop's favourite season and it grows twice as fast.
import {
  CROPS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS, SEASON_COUNT, SEASONS,
  START_COINS, START_SEEDS, TOTAL_DAYS, WEATHERS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HARVEST = 1;
export const EVENT_SEASON = 2;
export const EVENT_YEAR_END = 4;
export const EVENT_RAIN = 8;

export function seasonOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function createGarden(random) {
  const beds = [];
  for (let index = 0; index < GRID_COLS * GRID_ROWS; index += 1) {
    beds.push({ crop: null, growth: 0, moisture: 0, wilt: 0, ready: false });
  }
  return {
    day: 1,
    coins: START_COINS,
    earned: 0,
    spent: 0,
    seeds: { ...START_SEEDS },
    harvested: { carrot: 0, tomato: 0, kale: 0, pumpkin: 0 },
    planted: 0,
    watered: 0,
    beds,
    weather: random.pick(WEATHERS),
    log: ['Welcome to Sunny Acres. Plant seeds, water them, harvest for coins.'],
    random,
  };
}

/** A crop's growth stage, 0 to 3, from its growth points and need. */
export function growthStage(bed) {
  if (!bed.crop) return -1;
  const need = CROPS[bed.crop].growth;
  if (bed.growth >= need) return 3;
  return Math.min(2, Math.floor((bed.growth / need) * 3));
}

export function favoriteCrop(day) {
  return SEASONS[seasonOf(day)].favorite;
}

export function plantSeed(garden, bedIndex, crop) {
  const bed = garden.beds[bedIndex];
  if (!bed || bed.crop || garden.seeds[crop] <= 0) return false;
  garden.seeds[crop] -= 1;
  bed.crop = crop;
  bed.growth = 0;
  bed.moisture = 0;
  bed.wilt = 0;
  bed.ready = false;
  garden.planted += 1;
  return true;
}

export function waterBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed || !bed.crop || bed.ready) return false;
  if (bed.moisture >= 2) return false;
  bed.moisture = 2;
  if (bed.wilt > 0) bed.wilt = 0;
  garden.watered += 1;
  return true;
}

export function harvestBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed || !bed.crop || !bed.ready) return 0;
  const crop = CROPS[bed.crop];
  let pay = crop.sell;
  if (bed.wilt > 0) pay = Math.floor(pay / 2);
  garden.coins += pay;
  garden.earned += pay;
  garden.harvested[bed.crop] += 1;
  garden.log.unshift(`Harvested ${crop.name} for ${pay} coins.`);
  garden.beds[bedIndex] = { crop: null, growth: 0, moisture: 0, wilt: 0, ready: false };
  return pay;
}

export function buySeed(garden, crop) {
  const cost = CROPS[crop].seedCost;
  if (garden.coins < cost) return false;
  garden.coins -= cost;
  garden.spent += cost;
  garden.seeds[crop] += 1;
  return true;
}

/** Run one day: wet soil grows crops, dry soil wilts them, rain waters everything. */
export function endDay(garden) {
  let events = EVENT_NONE;
  const favorite = favoriteCrop(garden.day);
  for (const bed of garden.beds) {
    if (!bed.crop || bed.ready) continue;
    if (bed.moisture > 0) {
      bed.growth += bed.crop === favorite ? 2 : 1;
      bed.moisture -= 1;
      if (bed.growth >= CROPS[bed.crop].growth) {
        bed.ready = true;
        bed.growth = CROPS[bed.crop].growth;
      }
    } else {
      bed.wilt += 1;
    }
  }
  garden.day += 1;
  if (garden.day > TOTAL_DAYS) {
    return events | EVENT_YEAR_END;
  }
  const seasonBefore = seasonOf(garden.day - 1);
  if (seasonOf(garden.day) !== seasonBefore) events |= EVENT_SEASON;
  garden.weather = garden.random.pick(WEATHERS);
  if (garden.weather.rain) {
    events |= EVENT_RAIN;
    for (const bed of garden.beds) {
      if (bed.crop && !bed.ready) {
        bed.moisture = 2;
        if (bed.wilt > 0) bed.wilt = 0;
      }
    }
    garden.log.unshift('Rain fell overnight. Every bed is soaked.');
  } else {
    garden.log.unshift(`Day ${garden.day} dawns ${garden.weather.name.toLowerCase()}.`);
  }
  return events;
}

/** End of year rating, from coins earned against the goal. */
export function yearRating(garden) {
  if (garden.earned >= 500) return { title: 'Master Gardener', stars: 3 };
  if (garden.earned >= 300) return { title: 'Green Thumb', stars: 2 };
  if (garden.earned >= 150) return { title: 'Keen Gardener', stars: 1 };
  return { title: 'Sprouting Gardener', stars: 0 };
}
