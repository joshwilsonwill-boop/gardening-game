// Sunny Acres: every number that tunes the game lives here.
// Crops pay off on different schedules, and each one has a season it loves:
// plant it in season and it grows twice as fast.
export const STEP = 1 / 60;
export const BEST_KEY = 'sunny-acres-best-coins';
export const DAYS_PER_SEASON = 10;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;
export const START_COINS = 30;
export const GOAL_COINS = 500;
export const GRID_COLS = 4;
export const GRID_ROWS = 3;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', sky: '#bfe8a8', favorite: 'carrot' },
  { name: 'Summer', color: '#f2b705', sky: '#ffe9a8', favorite: 'tomato' },
  { name: 'Autumn', color: '#e07b39', sky: '#f7c99b', favorite: 'pumpkin' },
  { name: 'Winter', color: '#7fb3d5', sky: '#d7e9f5', favorite: 'kale' },
];

// growth: watered days needed to ripen (in season counts double).
// price: what one seed costs. sell: coins a ripe harvest pays.
export const CROPS = {
  carrot: {
    name: 'Carrot', seedCost: 3, sell: 6, growth: 3,
    sprout: '#6abe30', fruit: '#e67e22', fruitName: 'orange roots',
  },
  tomato: {
    name: 'Tomato', seedCost: 5, sell: 10, growth: 4,
    sprout: '#3f9e2e', fruit: '#e63946', fruitName: 'red tomatoes',
  },
  kale: {
    name: 'Winter Kale', seedCost: 6, sell: 15, growth: 5,
    sprout: '#2e7d6b', fruit: '#7b5ea7', fruitName: 'purple leaves',
  },
  pumpkin: {
    name: 'Pumpkin', seedCost: 8, sell: 22, growth: 7,
    sprout: '#4d8f2f', fruit: '#f4841f', fruitName: 'big pumpkins',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'kale', 'pumpkin'];

export const START_SEEDS = { carrot: 4, tomato: 3, kale: 2, pumpkin: 1 };

export const WEATHERS = [
  { name: 'Sunny', rain: false, icon: 'sun' },
  { name: 'Sunny', rain: false, icon: 'sun' },
  { name: 'Cloudy', rain: false, icon: 'cloud' },
  { name: 'Rainy', rain: true, icon: 'rain' },
];

// Canvas geometry (1280 x 720).
export const VIEW = { width: 1280, height: 720 };
export const TOP_BAR = 64;
export const LEFT_PANEL = 196;
export const BOTTOM_BAR = 74;
