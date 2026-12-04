// The sector simulation: ship physics with thrust and drift, scan pulses,
// orbit charting, docking economics, asteroid hazards, the discovery log,
// and the win / lose conditions. No drawing happens in here.

import { ANOMALIES, ASTEROID_FIELDS, CHART, ECONOMY, HOME, PLANETS, SCAN, SHIP, WORLD } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_CHARTED = 1;
export const EVENT_FOUND = 2;
export const EVENT_HIT = 4;
export const EVENT_DOCKED = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSE = 32;
export const EVENT_SCAN = 64;

function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

export function createWorld(random) {
  const state = {
    time: 0,
    ship: { x: HOME.x + 150, y: HOME.y + 90, vx: 0, vy: 0, angle: -0.6, thrusting: false },
    fuel: SHIP.startFuel,
    hull: SHIP.startHull,
    data: 0,
    credits: 20,
    thrustScale: 1,
    planets: [],
    anomalies: [],
    asteroids: [],
    stars: [],
    nebulae: [],
    particles: [],
    scan: { cooldown: 0, ring: -1 },
    charting: null,      // { planet, progress }
    docked: false,
    navTarget: null,     // { x, y } set by mouse click
    log: [],
    banner: null,        // { title, text, until }
    over: null,          // null | 'win' | 'hull' | 'stranded'
    score: 0,
  };

  function log(text) {
    state.log.push({ t: state.time, text });
    if (state.log.length > 40) state.log.shift();
  }

  function banner(title, text, seconds = 4.5) {
    state.banner = { title, text, until: state.time + seconds };
  }

  function reset() {
    state.time = 0;
    state.ship = { x: HOME.x + 150, y: HOME.y + 90, vx: 0, vy: 0, angle: -0.6, thrusting: false };
    state.fuel = SHIP.startFuel;
    state.hull = SHIP.startHull;
    state.data = 0;
    state.credits = 20;
    state.thrustScale = 1;
    state.scan = { cooldown: 0, ring: -1 };
    state.charting = null;
    state.docked = false;
    state.navTarget = null;
    state.log = [];
    state.banner = null;
    state.over = null;
    state.score = 0;
    state.particles = [];

    state.planets = PLANETS.map((p) => ({
      ...p,
      x: p.x + random.range(-90, 90),
      y: p.y + random.range(-90, 90),
      scanned: false,
      charted: false,
      spin: random.range(0, Math.PI * 2),
    }));
    state.anomalies = ANOMALIES.map((a) => ({
      ...a,
      x: a.x + random.range(-70, 70),
      y: a.y + random.range(-70, 70),
      revealed: false,
      taken: false,
    }));
    state.asteroids = [];
    for (const field of ASTEROID_FIELDS) {
      for (let i = 0; i < field.count; i += 1) {
        const angle = random.range(0, Math.PI * 2);
        const r = random.range(0, field.spread);
        state.asteroids.push({
          x: field.x + Math.cos(angle) * r,
          y: field.y + Math.sin(angle) * r,
          radius: random.range(9, 22),
          spin: random.range(-0.6, 0.6),
          rot: random.range(0, Math.PI * 2),
          seed: random.int(1, 99999),
        });
      }
    }
    state.stars = [];
    for (let i = 0; i < 520; i += 1) {
      state.stars.push({
        x: random.range(0, WORLD.width),
        y: random.range(0, WORLD.height),
        r: random.range(0.6, 1.9),
        tw: random.range(0, Math.PI * 2),
      });
    }
    state.nebulae = [];
    for (let i = 0; i < 7; i += 1) {
      state.nebulae.push({
        x: random.range(300, WORLD.width - 300),
        y: random.range(300, WORLD.height - 300),
        r: random.range(260, 520),
        hue: random.pick(['#233a6e', '#3a2a63', '#173f4a', '#4a2a4a']),
      });
    }
    log('Departed Port Meridian. Chart 8 worlds, then come home.');
    log('Scan (E) reveals what a signal is. Slow down inside a ring to chart.');
  }

  function chartedCount() {
    return state.planets.filter((p) => p.charted).length;
  }

  function fireScan() {
    if (state.scan.cooldown > 0 || state.fuel <= 0) return EVENT_NONE;
    state.scan.cooldown = SCAN.cooldown;
    state.scan.ring = 0;
    state.fuel = Math.max(0, state.fuel - SCAN.fuelCost);
    let events = EVENT_SCAN;
    for (const p of state.planets) {
      if (!p.scanned && dist(state.ship.x, state.ship.y, p.x, p.y) <= SCAN.radius) {
        p.scanned = true;
        log(`Scan: ${p.name} — ${p.type}, worth ${p.data} data.`);
      }
    }
    for (const a of state.anomalies) {
      if (!a.revealed && dist(state.ship.x, state.ship.y, a.x, a.y) <= SCAN.radius) {
        a.revealed = true;
        log(`Scan: unknown contact — ${a.name}. Worth a look.`);
      }
    }
    return events;
  }

  function collectAnomaly(a) {
    a.taken = true;
    if (a.kind === 'fuel') state.fuel = Math.min(SHIP.startFuel, state.fuel + a.amount);
    if (a.kind === 'engine') state.thrustScale = a.amount;
    if (a.kind === 'data') {
      state.data += a.amount;
      state.credits += Math.round(a.amount * ECONOMY.creditsPerData);
    }
    log(`Found: ${a.name}. ${a.find}`);
    banner('DISCOVERY', `${a.name} — ${a.find}`);
    burst(a.x, a.y, '#ffd97a', 22);
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 90;
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.9,
        color,
      });
    }
  }

  function dockServices() {
    // Port Meridian sells fuel and repairs for credits earned by charting.
    const fuelWant = SHIP.startFuel - state.fuel;
    const fuelBuy = Math.min(fuelWant, state.credits / ECONOMY.refuelCostPerUnit);
    if (fuelBuy > 0.5) {
      state.fuel += fuelBuy;
      state.credits -= fuelBuy * ECONOMY.refuelCostPerUnit;
      log(`Docked: took on ${Math.round(fuelBuy)} fuel.`);
    }
    const hullWant = SHIP.startHull - state.hull;
    const hullBuy = Math.min(hullWant, state.credits / ECONOMY.repairCostPerUnit);
    if (hullBuy > 0.5) {
      state.hull += hullBuy;
      state.credits -= hullBuy * ECONOMY.repairCostPerUnit;
      log(`Docked: patched ${Math.round(hullBuy)} hull.`);
    }
    state.credits = Math.max(0, state.credits);
  }

  function finish(kind) {
    state.over = kind;
    const minutes = state.time / 60;
    state.score = Math.max(0, Math.round(
      state.data * 10 + chartedCount() * 120 + state.hull * 2 - minutes * 8,
    ));
    if (kind === 'win') log(`Home again with ${state.data} data. The Reach is charted.`);
    if (kind === 'hull') log('Hull breach. The ship breaks up among the rocks.');
    if (kind === 'stranded') log('Tanks dry and drifting. A rescue beacon is all that is left.');
  }

  // input: { x: -1..1, y: -1..1, scan: bool, nav: {x,y}|null }
  function step(dt, input) {
    if (state.over) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;
    const ship = state.ship;

    if (input.nav) state.navTarget = input.nav;
    if (input.scan) events |= fireScan();
    state.scan.cooldown = Math.max(0, state.scan.cooldown - dt);
    if (state.scan.ring >= 0) {
      state.scan.ring += dt * 520;
      if (state.scan.ring > SCAN.radius) state.scan.ring = -1;
    }

    // --- flight: thrust along the input vector, ship turns to face the burn
    const mag = Math.hypot(input.x, input.y);
    ship.thrusting = mag > 0.15 && state.fuel > 0;
    if (ship.thrusting) {
      const nx = input.x / mag;
      const ny = input.y / mag;
      const power = SHIP.thrust * state.thrustScale;
      ship.vx += nx * power * dt;
      ship.vy += ny * power * dt;
      state.fuel = Math.max(0, state.fuel - SHIP.fuelPerSecond * dt);
      const want = Math.atan2(ny, nx);
      let turn = want - ship.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      ship.angle += Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, turn));
      // exhaust particles trail behind the burn
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 16,
        y: ship.y - Math.sin(ship.angle) * 16,
        vx: -Math.cos(ship.angle) * 70 + ship.vx * 0.4,
        vy: -Math.sin(ship.angle) * 70 + ship.vy * 0.4,
        life: 0.45,
        color: '#ffb35c',
      });
    }
    const dragK = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= dragK;
    ship.vy *= dragK;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
    ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));
    if (state.navTarget && dist(ship.x, ship.y, state.navTarget.x, state.navTarget.y) < 40) {
      state.navTarget = null;
    }

    // --- particles
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);

    // --- asteroid collisions: bounce and take hull damage
    for (const rock of state.asteroids) {
      rock.rot += rock.spin * dt;
      const d = dist(ship.x, ship.y, rock.x, rock.y);
      if (d < SHIP.radius + rock.radius && d > 0.01) {
        const nx = (ship.x - rock.x) / d;
        const ny = (ship.y - rock.y) / d;
        ship.x = rock.x + nx * (SHIP.radius + rock.radius + 1);
        ship.y = rock.y + ny * (SHIP.radius + rock.radius + 1);
        const into = ship.vx * nx + ship.vy * ny;
        if (into < 0) {
          ship.vx -= 1.6 * into * nx;
          ship.vy -= 1.6 * into * ny;
          const damage = Math.min(16, Math.abs(into) * 0.09 + 2);
          state.hull -= damage;
          events |= EVENT_HIT;
          burst(ship.x, ship.y, '#ff8a6a', 10);
          if (state.hull <= 0) {
            state.hull = 0;
            finish('hull');
            return events | EVENT_LOSE;
          }
        }
      }
    }

    // --- anomalies: fly through a revealed one to collect it
    for (const a of state.anomalies) {
      if (a.revealed && !a.taken && dist(ship.x, ship.y, a.x, a.y) < a.radius + SHIP.radius + 8) {
        collectAnomaly(a);
        events |= EVENT_FOUND;
      }
    }

    // --- charting: hold a slow orbit inside the ring
    let inRing = null;
    for (const p of state.planets) {
      if (p.charted) continue;
      const d = dist(ship.x, ship.y, p.x, p.y);
      if (d < p.radius + CHART.orbitPadding && d > p.radius * 0.4) { inRing = p; break; }
    }
    if (inRing && speed < CHART.maxOrbitSpeed) {
      if (!state.charting || state.charting.planet !== inRing) {
        state.charting = { planet: inRing, progress: 0 };
        if (!inRing.scanned) {
          inRing.scanned = true;
          log(`Close approach: ${inRing.name} — ${inRing.type}.`);
        }
      }
      state.charting.progress += dt / CHART.seconds;
      if (state.charting.progress >= 1) {
        inRing.charted = true;
        state.data += inRing.data;
        state.credits += Math.round(inRing.data * ECONOMY.creditsPerData);
        log(`Charted ${inRing.name} (+${inRing.data} data). ${inRing.find}`);
        banner('WORLD CHARTED', `${inRing.name} — ${inRing.find}`);
        burst(inRing.x, inRing.y, inRing.accent, 26);
        state.charting = null;
        events |= EVENT_CHARTED;
      }
    } else if (state.charting) {
      state.charting = null;
    }

    // --- docking at Port Meridian
    const homeDist = dist(ship.x, ship.y, HOME.x, HOME.y);
    const nowDocked = homeDist < HOME.dockRadius && speed < 60;
    if (nowDocked && !state.docked) {
      dockServices();
      events |= EVENT_DOCKED;
      if (chartedCount() === state.planets.length) {
        finish('win');
        return events | EVENT_WIN;
      }
    }
    state.docked = nowDocked;

    // --- stranded: no fuel and barely moving, far from home
    if (state.fuel <= 0 && speed < 6 && homeDist > HOME.dockRadius) {
      finish('stranded');
      return events | EVENT_LOSE;
    }

    if (state.banner && state.time > state.banner.until) state.banner = null;
    return events;
  }

  reset();
  return { state, reset, step, chartedCount };
}
