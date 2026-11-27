// Turkey Escape — tuning constants and stage themes. Every number the
// game balances on lives here (speeds, gaps, scoring), and every stage
// carries the palette its scenery is painted from, so the renderer never
// hard-codes a colour the design did not choose.
export const STEP = 1 / 60;
export const BEST_KEY = 'turkey-escape-best';
export const ESCAPE_DISTANCE = 1500; // metres to the Freedom Woods
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;

export const TURKEY = {
  x: 300, // fixed screen position; the world scrolls past it
  width: 74,
  height: 62,
  runSpeed: 340, // px/s of world scroll at full tilt
  jumpSpeed: 780,
  gravity: 2300,
  maxFall: 1050,
};

export const FARMER = {
  width: 84,
  height: 128,
  catchDistance: 86, // px behind the turkey: closer than this and he grabs it
  baseSpeed: 330, // world speed; the turkey's is 340, so at a neutral
  // pace the farmer slowly loses ground and a rubber-band (see world.js)
  // keeps him visibly chasing instead of vanishing off-screen
  searchPause: 1.6, // seconds he stops to look around when the turkey hides
};

export const HAZARDS = {
  knifeSpeed: 520, // thrown carving knives fly left across the screen
  ovenWidth: 120,
  ovenHeight: 96,
  fenceWidth: 46,
  fenceHeight: 74,
};

// How the run gets harder with distance: spawn gap shrinks, knives fly
// faster, the farmer closes in. Values are read from the current stage.
// Each stage also names its backdrop and palette: the farmyard is open
// golden-morning sky, the barn and the kitchen are interiors with their
// own walls and floors, and the woods close the run in green and gold.
export const STAGES = [
  {
    name: 'FARMYARD', at: 0, gap: 430, knifeEvery: 3.4, farmer: 0.86,
    theme: {
      backdrop: 'sky', floor: 'dirt',
      skyTop: '#e8893a', skyMid: '#f7b733', skyBot: '#ffe3a3',
      sun: '#fff3b0', far: '#c98a4a', mid: '#a06a30',
      groundTop: '#8fbf6a', ground: '#c98f4e', groundDark: '#a06a30',
      ink: '#4a2c14',
    },
  },
  {
    name: 'THE BARN', at: 450, gap: 360, knifeEvery: 2.7, farmer: 0.95,
    theme: {
      backdrop: 'barn', floor: 'planks',
      skyTop: '#5d3a1e', skyMid: '#7a4c26', skyBot: '#9a6a38',
      sun: '#ffd98a', far: '#4a2c14', mid: '#6e4526',
      groundTop: '#8a5a30', ground: '#9a6a38', groundDark: '#6e4526',
      ink: '#2e1c0c',
    },
  },
  {
    name: 'THE KITCHEN', at: 950, gap: 300, knifeEvery: 2.1, farmer: 1.05,
    theme: {
      backdrop: 'kitchen', floor: 'tiles',
      skyTop: '#e8dcc8', skyMid: '#efe4d0', skyBot: '#f7efdd',
      sun: '#fff6da', far: '#c9b896', mid: '#b8a888',
      groundTop: '#a89878', ground: '#c4b498', groundDark: '#9a8a70',
      ink: '#4a3a28',
    },
  },
  {
    name: 'FREEDOM WOODS', at: 1350, gap: 330, knifeEvery: 2.6, farmer: 0.9,
    theme: {
      backdrop: 'woods', floor: 'forest',
      skyTop: '#6fae5e', skyMid: '#a8d488', skyBot: '#e8f5b0',
      sun: '#fff8c8', far: '#4e7a3a', mid: '#3d662e',
      groundTop: '#6fae5e', ground: '#7a9a4a', groundDark: '#557c33',
      ink: '#2e4418',
    },
  },
];

export const PICKUPS = {
  cornScore: 25,
  gravySeconds: 5, // gravy = speed burst + smash through one hazard
  featherScore: 10,
};

export const LIVES = 3;
