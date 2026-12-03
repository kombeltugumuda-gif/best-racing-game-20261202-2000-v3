// Config: tuning, cars, tracks and rivals for Monsoon Ridge Rally.
// One job: hold every number that makes one car or track play differently.
export const TUNING = {
  laps: 3,
  roadWidth: 230,
  carLength: 52,
  carWidth: 28,
  drag: 0.32,            // quadratic-ish drag on forward speed
  rollingDrag: 26,       // constant drag
  offroadDrag: 260,      // extra drag on grass / mud
  puddleDrag: 520,       // extra drag inside a rain puddle
  brakeForce: 900,
  reverseTop: 220,
  steerRate: 2.55,       // rad/s at standstill, falls with speed
  steerFalloff: 0.0016,  // how fast steering fades as speed rises
  driftYaw: 1.15,        // extra yaw while the handbrake is held
  gripDry: 7.5,          // lateral velocity decay per second (dry road)
  gripWet: 4.6,          // lateral decay when the rain is heaviest
  gripOffroad: 3.4,
  gripHandbrake: 1.15,   // lateral decay while handbrake is held (slide)
  flowGain: 26,          // FLOW meter gained per second of hard drift
  flowSurge: 300,        // speed added by a full FLOW surge
  surgeTime: 1.25,       // seconds a surge lasts
  rainByLap: [0.22, 0.55, 0.92], // drizzle, rain, downpour
  countdownMs: 3200,
  rivalCount: 5,
};

// Cars: same engine, three different answers to the rain.
export const CARS = [
  {
    id: 'kancil', name: 'KANCIL R', desc: 'Nimble, loves the hairpins',
    color: '#ffcf3d', accent: '#1c1c1c', topSpeed: 760, accel: 640,
    grip: 8.6, drift: 1.25, weight: 0.9,
  },
  {
    id: 'garuda', name: 'GARUDA GT', desc: 'Balanced, the safe pick',
    color: '#e8442e', accent: '#ffd23d', topSpeed: 830, accel: 590,
    grip: 7.5, drift: 1.0, weight: 1.0,
  },
  {
    id: 'banteng', name: 'BANTENG X', desc: 'Heavy, grips the wet road',
    color: '#2e7de8', accent: '#ffffff', topSpeed: 880, accel: 520,
    grip: 6.6, drift: 0.8, weight: 1.15,
  },
];

export const RIVAL_NAMES = ['Sinta', 'Bimo', 'Raka', 'Dewi', 'Agus'];
export const RIVAL_COLORS = ['#7ee081', '#c77dff', '#ff8fa3', '#f4a261', '#8ecae6'];

// Tracks: closed loops of control points (world units, y down). The
// Catmull-Rom sampler in track.js smooths them into the road.
export const TRACKS = [
  {
    id: 'lembah', name: 'LEMBAH KABUT', sub: 'Mist Valley — switchbacks',
    palette: {
      grass: '#2c5a34', grassDark: '#24492b', dirt: '#6b4a2f',
      road: '#3a3f46', roadEdge: '#e8e4d0', line: '#ffd23d',
      tree: '#1d3a24', treeTop: '#3f7a44', rock: '#8a8f96',
      house: '#c96f3f', houseRoof: '#7a3b22', water: '#3d7ea6',
    },
    points: [
      [900, 900], [2200, 700], [3600, 900], [4600, 1400], [4800, 2400],
      [4200, 3300], [3000, 3600], [1800, 3400], [900, 2800], [600, 1800],
    ],
    trees: 150, rocks: 26, houses: 7,
    puddles: [
      { at: 0.14, off: -52, r: 62 }, { at: 0.31, off: 48, r: 54 },
      { at: 0.47, off: -58, r: 70 }, { at: 0.63, off: 40, r: 58 },
      { at: 0.79, off: -46, r: 66 }, { at: 0.93, off: 55, r: 52 },
    ],
  },
  {
    id: 'sawah', name: 'SAWAH TERAS', sub: 'Rice Terraces — flowing S-curves',
    palette: {
      grass: '#4a7a2e', grassDark: '#3c6625', dirt: '#8a6a3a',
      road: '#41454d', roadEdge: '#f2ecd8', line: '#ffffff',
      tree: '#2e5220', treeTop: '#5d9b3a', rock: '#9a938a',
      house: '#b85c38', houseRoof: '#5e2f1c', water: '#4a90b8',
    },
    points: [
      [1200, 1100], [2600, 800], [4000, 1000], [4800, 2000],
      [4400, 3200], [3000, 3700], [1600, 3500], [800, 2400],
    ],
    trees: 120, rocks: 18, houses: 10,
    puddles: [
      { at: 0.11, off: 50, r: 58 }, { at: 0.29, off: -54, r: 64 },
      { at: 0.52, off: 46, r: 56 }, { at: 0.71, off: -50, r: 72 },
      { at: 0.88, off: -44, r: 54 },
    ],
  },
  {
    id: 'rimba', name: 'SUNGAI RIMBA', sub: 'Jungle River — tight hairpin',
    palette: {
      grass: '#1f4d2e', grassDark: '#183d24', dirt: '#5d4028',
      road: '#33373e', roadEdge: '#e6dfc4', line: '#ffd23d',
      tree: '#14301c', treeTop: '#2f6b35', rock: '#7d838a',
      house: '#a8542f', houseRoof: '#4e2413', water: '#2f6f8f',
    },
    points: [
      [1000, 1500], [2400, 800], [3800, 900], [4700, 1700],
      [4300, 2900], [3300, 3500], [2000, 3200], [1100, 2600],
    ],
    trees: 190, rocks: 34, houses: 5,
    puddles: [
      { at: 0.18, off: -56, r: 68 }, { at: 0.36, off: 52, r: 60 },
      { at: 0.55, off: -48, r: 74 }, { at: 0.74, off: 58, r: 56 },
      { at: 0.90, off: -52, r: 62 },
    ],
  },
];
