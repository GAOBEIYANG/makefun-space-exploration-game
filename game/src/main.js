// Boot and the one loop: fixed 1/60 s simulation steps, screens for
// title / play / paused / over, tiny WebAudio bleeps for scan and finds,
// and ?shot= staging for screenshots (window.__shotReady when painted).

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_CHARTED, EVENT_FOUND, EVENT_HIT, EVENT_LOSE, EVENT_SCAN, EVENT_WIN,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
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
    // storage may be off; the best score then lasts this visit only
  }
}

// --- tiny synth bleeps, no audio files ---
let audioCtx = null;
function beep(freq, seconds, type = 'sine', gainValue = 0.05) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + seconds);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch {
    // audio is decoration; never let it break the game
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (sx, sy) => {
    const cam = renderer.cameraFor(world.state);
    return { x: sx + cam.x, y: sy + cam.y };
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Launched. Chart 8 worlds, then dock at Port Meridian.');
    beep(440, 0.12, 'triangle');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(world.state.over === 'win'
      ? `The Reach is charted. Score ${world.state.score}.`
      : `Run over. Score ${world.state.score}.`);
    beep(world.state.over === 'win' ? 880 : 180, 0.35, 'triangle');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Flying.');
    }
    return actions;
  }

  function step(actions) {
    const cam = renderer.cameraFor(world.state);
    const shipScreen = { x: world.state.ship.x - cam.x, y: world.state.ship.y - cam.y };
    const thrust = input.thrust(shipScreen);
    const events = world.step(STEP, {
      x: thrust.x,
      y: thrust.y,
      scan: Boolean(actions & ACTION_SCAN),
      nav: input.takeNav(),
    });
    if (events & EVENT_SCAN) beep(1200, 0.18, 'sine', 0.04);
    if (events & EVENT_CHARTED) { beep(660, 0.15, 'triangle'); setTimeout(() => beep(990, 0.2, 'triangle'), 110); }
    if (events & EVENT_FOUND) beep(780, 0.22, 'triangle');
    if (events & EVENT_HIT) beep(140, 0.12, 'sawtooth', 0.06);
    if (events & (EVENT_WIN | EVENT_LOSE)) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = handleActions();
    if (screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(first ? actions : 0);
        first = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Vela Drift. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
