// VELA DRIFT — tuning numbers and the catalog of places worth reaching.
// Every name, colour and discovery line here is original to this game.

export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 4200, height: 3200 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 210,          // px/s^2 while burning
  maxSpeed: 340,
  drag: 0.12,           // gentle space drag so drift stays controllable
  turnRate: 6.5,        // rad/s toward the burn direction
  fuelPerSecond: 3.1,   // fuel burned at full thrust
  startFuel: 100,
  startHull: 100,
};

export const ECONOMY = {
  refuelCostPerUnit: 0.35,   // credits per fuel unit at Port Meridian
  repairCostPerUnit: 0.5,    // credits per hull point
  creditsPerData: 1.2,       // paid out per data point on charting
};

export const SCAN = {
  radius: 620,
  cooldown: 2.2,        // seconds between pulses
  fuelCost: 1.2,
};

export const CHART = {
  orbitPadding: 95,     // orbit ring sits this far outside the planet disc
  maxOrbitSpeed: 85,    // must be slower than this to chart
  seconds: 2.4,         // time holding orbit to finish a chart
};

export const HOME = {
  name: 'Port Meridian',
  x: 2100,
  y: 1650,
  radius: 46,
  dockRadius: 130,
};

// The eight chartable worlds. Further from home = more data, longer burn.
// x/y are world coordinates; the seed only jitters them a little.
export const PLANETS = [
  { id: 'brine',   name: 'Brine Shoal',    type: 'Shallow ocean world', color: '#3fa7c4', accent: '#bfeaf7', radius: 52, x: 1450, y: 1150, data: 14,
    find: 'Tidal flats glitter under a thin sky. Brine pools hold mirror-bright algae.' },
  { id: 'cinder',  name: 'Cinder Hollow',  type: 'Volcanic caldera',    color: '#c45a3f', accent: '#ffd9a0', radius: 48, x: 2750, y: 1050, data: 16,
    find: 'A cracked caldera breathes slow sparks. Old lava tubes run deep and warm.' },
  { id: 'saffron', name: 'Saffron Reach',  type: 'Desert dune sea',     color: '#d9a84e', accent: '#fff3cf', radius: 58, x: 1050, y: 2150, data: 18,
    find: 'Dune crests march to the horizon. Glassed sand marks an ancient impact.' },
  { id: 'verdant', name: 'Verdant Coil',   type: 'Jungle ringworld',    color: '#4fae62', accent: '#d8ffd0', radius: 55, x: 3200, y: 2250, data: 20,
    find: 'Canopy spirals around a warm sea. Night blooms open as the ship passes.' },
  { id: 'pale',    name: 'Pale Meridian',  type: 'Ice shelf planet',    color: '#a8c8e8', accent: '#ffffff', radius: 50, x: 700,  y: 700,  data: 24,
    find: 'Blue ice shelves groan and shift. A frozen river points at the pole.' },
  { id: 'umbra',   name: 'Umbra Veil',     type: 'Shadowed gas giant',  color: '#7a5fb0', accent: '#e6d8ff', radius: 74, x: 3500, y: 650,  data: 26,
    find: 'Bands of violet storm circle a dark eye. Lightning stitches the clouds.' },
  { id: 'kestrel', name: 'Kestrel Spire',  type: 'Crystal shard world', color: '#5fd0c0', accent: '#e0fff8', radius: 44, x: 650,  y: 2650, data: 30,
    find: 'Crystal spires ring like bells in the wind. Each shard holds a trapped echo.' },
  { id: 'ember',   name: 'Ember Crown',    type: 'Young lava world',    color: '#e06a2e', accent: '#ffe9b0', radius: 60, x: 3550, y: 2750, data: 34,
    find: 'A crown of fresh lava circles the equator. The crust is still being born.' },
];

// Hidden finds: invisible until a scan pulse touches them. Each one changes
// the next leg of the route, which is the point of going looking.
export const ANOMALIES = [
  { id: 'cache',  name: 'Drifting fuel cache', kind: 'fuel',   x: 1850, y: 650,  radius: 16, amount: 45,
    find: 'A forgotten depot pod, tanks still full. +45 fuel siphoned aboard.' },
  { id: 'tuner',  name: 'Engine tuner buoy',   kind: 'engine', x: 2500, y: 2550, radius: 16, amount: 1.3,
    find: 'A survey buoy retunes the drive. Thrust up 30% for the rest of the run.' },
  { id: 'relic',  name: 'Silent relic ring',   kind: 'data',   x: 2100, y: 2900, radius: 20, amount: 22,
    find: 'A ring of carved stone, older than the port. +22 data from its star charts.' },
];

export const ASTEROID_FIELDS = [
  { x: 1750, y: 1400, spread: 260, count: 16 },
  { x: 2400, y: 1900, spread: 300, count: 18 },
  { x: 1200, y: 1700, spread: 220, count: 12 },
  { x: 3000, y: 1600, spread: 240, count: 14 },
  { x: 2100, y: 1000, spread: 200, count: 10 },
];

export const BEST_KEY = 'vela-drift-best-score';
