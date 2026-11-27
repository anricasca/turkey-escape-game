// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Design: a dusk-autumn palette (plum sky, amber light, chestnut ground, cranberry and
// mustard accents) instead of the flat grey default, with one display face for titles.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of world per metre of escape distance. */
export const PX_PER_METRE = 8;

/** Distance in metres at which the turkey reaches the woods and escapes. */
export const ESCAPE_DISTANCE = 1000;

export const PLAYER = {
  width: 64,
  height: 52,
  runSpeed: 380,
  jumpSpeed: 780,
  gravity: 2100,
  invulnerable: 1.6,
};

export const LIVES = 3;

export const FARMER = {
  width: 70,
  height: 118,
  baseSpeed: 240,
  speedPerStage: 22,
  catchUp: 45,
  catchDistance: 32,
  pushBack: 260,
};

export const KNIFE = {
  width: 26,
  height: 64,
  speed: 380,
  speedPerStage: 40,
  interval: 1.8,
  intervalScale: 0.86,
  minInterval: 0.6,
  dodgePoints: 2,
};

export const OVEN = {
  width: 96,
  height: 78,
  interval: 4.2,
  intervalScale: 0.9,
  minInterval: 1.9,
  jumpPoints: 5,
};

export const CORN = {
  size: 26,
  points: 10,
  goldenPoints: 25,
  interval: 1.1,
};

export const HAYSTACK = {
  width: 110,
  height: 64,
  interval: 9,
  hideSeconds: 2.5,
  farmerPushBack: 150,
};

/** Stage boundaries in metres: farmyard, barn, kitchen, then the woods at escape. */
export const STAGES = [
  { name: 'THE FARMYARD', until: 350 },
  { name: 'THE BARN', until: 700 },
  { name: 'THE KITCHEN', until: 1000 },
  { name: 'THE WOODS', until: Infinity },
];

export const PALETTE = {
  skyTop: '#3a1f3d',
  skyMid: '#8a3b2e',
  skyLow: '#e08a3c',
  sun: '#f6c453',
  ground: '#5a3a22',
  groundTop: '#7a5230',
  grass: '#c98a2e',
  fence: '#8a5a2e',
  barn: '#7e2f26',
  barnRoof: '#4a1f1a',
  hay: '#e8b64c',
  tile: '#efe3c8',
  tileLine: '#cbb98f',
  ovenBody: '#2b2b30',
  ovenGlow: '#ff7a1a',
  turkey: '#8a5230',
  turkeyDark: '#5e3018',
  tail: ['#c0392b', '#e67e22', '#f6c453', '#a93226', '#d35400'],
  head: '#e8dcc8',
  wattle: '#d7263d',
  beak: '#f39c12',
  farmerShirt: '#3d6b35',
  farmerPlaid: '#a93226',
  farmerHat: '#e8b64c',
  farmerSkin: '#e8b88a',
  farmerPants: '#2e4053',
  knife: '#dfe6ee',
  knifeEdge: '#9aa5b1',
  handle: '#6b4226',
  corn: '#f6c453',
  cornHusk: '#5e8c3a',
  panel: '#241423',
  panelEdge: '#f6c453',
  text: '#fdf3d8',
  muted: '#d8b48a',
  danger: '#ff4d3d',
  good: '#7fd069',
};

export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-escape.best';
