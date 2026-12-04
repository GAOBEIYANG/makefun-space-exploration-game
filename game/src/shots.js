// Deterministic screenshot scenes behind ?shot=start|play|survey|end.
// Each scene plays the real rules forward from a fresh world with a simple
// autopilot (steer to the nearest uncharted world, brake into its ring,
// scan on the way, run home for fuel when low), so every frame is what a
// real run looks like and the same seed always gives the same frame.

import { CHART, HOME, STEP } from './config.js';
import { EVENT_LOSE, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function steer(state, tx, ty, arrive) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const wantSpeed = Math.min(300, Math.max(0, (d - arrive) * 1.1));
  let dvx = (dx / d) * wantSpeed - ship.vx;
  let dvy = (dy / d) * wantSpeed - ship.vy;
  // gentle asteroid avoidance: push away from rocks that are close
  for (const rock of state.asteroids) {
    const rx = ship.x - rock.x;
    const ry = ship.y - rock.y;
    const rd = Math.hypot(rx, ry);
    if (rd < 110 && rd > 0.01) {
      dvx += (rx / rd) * 140;
      dvy += (ry / rd) * 140;
    }
  }
  const m = Math.hypot(dvx, dvy);
  if (m < 12) return { x: 0, y: 0 };
  return { x: dvx / m, y: dvy / m };
}

function autopilotInput(state, scanEvery) {
  const ship = state.ship;
  const charted = state.planets.filter((p) => p.charted).length;
  const homeDist = Math.hypot(ship.x - HOME.x, ship.y - HOME.y);

  // low fuel (or all charted): head home and dock
  if ((state.fuel < 26 && homeDist > HOME.dockRadius) || charted === state.planets.length) {
    const t = steer(state, HOME.x, HOME.y, 40);
    return { ...t, scan: state.time % scanEvery < STEP, nav: null };
  }
  if (state.fuel < 26 && homeDist <= HOME.dockRadius) {
    return { x: -ship.vx * 0.02, y: -ship.vy * 0.02, scan: false, nav: null };
  }

  // nearest uncharted world; aim for the near point of its orbit ring
  let target = null;
  let bestD = Infinity;
  for (const p of state.planets) {
    if (p.charted) continue;
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d < bestD) { bestD = d; target = p; }
  }
  if (!target) return { x: 0, y: 0, scan: false, nav: null };
  const ringR = target.radius + CHART.orbitPadding * 0.55;
  const ang = Math.atan2(ship.y - target.y, ship.x - target.x);
  const tx = target.x + Math.cos(ang) * ringR;
  const ty = target.y + Math.sin(ang) * ringR;
  const t = steer(state, tx, ty, 12);
  return { ...t, scan: state.time % scanEvery < STEP, nav: null };
}

function runUntil(world, seconds, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilotInput(world.state, 3.1));
    if (events & (EVENT_WIN | EVENT_LOSE)) break;
    if (world.state.over) break;
    if (stopWhen && stopWhen(world.state)) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name === 'start') {
    for (let i = 0; i < 90; i += 1) world.step(STEP, { x: 0, y: 0, scan: false, nav: null });
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'survey') {
    // fly until the charting bar is about two thirds done, then ping a scan
    runUntil(world, 300, (s) => s.charting && s.charting.progress > 0.62);
    world.step(STEP, { x: 0, y: 0, scan: true, nav: null });
    for (let i = 0; i < 26; i += 1) {
      world.step(STEP, { x: -state.ship.vx * 0.02, y: -state.ship.vy * 0.02, scan: false, nav: null });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'end') {
    runUntil(world, 1200, null);
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }

  // play: three worlds charted, mid-burn toward the fourth
  runUntil(world, 420, (s) => s.planets.filter((p) => p.charted).length >= 3);
  runUntil(world, 26, null);
  // make sure the frame catches a burn with the log full of finds
  for (let i = 0; i < 40 && !state.ship.thrusting; i += 1) {
    world.step(STEP, autopilotInput(state, 3.1));
  }
  return { screen: SCREEN_PLAY, best: 0 };
}
