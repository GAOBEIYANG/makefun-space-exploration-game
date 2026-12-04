# VELA DRIFT — Chart the Outer Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/GAOBEIYANG/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/GAOBEIYANG/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Entered in the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
(referral code: pm5fx8q7).

A complete, original space exploration game for the desktop browser.
Pilot a survey ship across a 4200×3200 sector map with real thrust and
drift: burn toward eight uncharted worlds, scan unknown signals to learn
what they are, hold a slow orbit inside each world's ring to chart it,
and watch your fuel, hull, data and credits the whole way. Hidden finds
(a drifting fuel cache, an engine tuner, a silent relic ring) only show
up on a scan pulse and change the next leg of your route. Chart all 8
worlds, then dock at Port Meridian to finish the run. Runs offline from
this repository: no install, no network, no build step.

## How to play

- **Objective:** chart all 8 worlds, then dock at Port Meridian.
- **Flight:** WASD / arrow keys thrust; hold the mouse to burn toward
  the cursor; click to drop a navigation marker. The ship keeps its
  drift — brake early, especially inside an orbit ring.
- **Scan (E):** a pulse that names nearby worlds and reveals hidden
  contacts. Costs a little fuel; short cooldown.
- **Charting:** slow down inside a world's dashed ring and hold orbit
  until the chart completes. Farther worlds pay more data.
- **Resources:** thrust burns **fuel**; asteroid hits cost **hull**;
  charting pays **data** and **credits**. Dock slowly at Port Meridian
  to buy fuel and repairs with credits. Run dry and stopped, or lose
  the hull, and the run ends.
- **Discovery log:** every scan, chart and find is written to the log
  panel with a mission timestamp; the sector minimap tracks what you
  have charted so far.
- **P** pauses. `?seed=N` deals a different sector layout.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Then open http://localhost:8080 in a desktop browser.
`?shot=start|play|survey|end&seed=1` stages the screenshot scenes
(see shots.json).

## Hand it in (make.fun entry)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
the vendored make.fun library in `vendor/`.

## Files

- `main.ts` — entry program: hands in `game/` + `screenshots/`, writes the dossier.
- `serve.ts` — tiny static server for local play.
- `game/index.html` — page shell (1280×800 canvas, no external assets).
- `game/src/config.js` — tuning numbers and the catalog of worlds, anomalies and hazards.
- `game/src/world.js` — simulation: thrust/drift physics, scan, orbit charting, docking, hazards, win/lose.
- `game/src/render.js` — all canvas drawing: sector map, ship, HUD, discovery log, minimap, screens.
- `game/src/input.js` — keyboard + mouse input.
- `game/src/shots.js` — deterministic screenshot scenes flown by an autopilot.
- `game/src/random.js` — seeded PRNG.
- `game/src/main.js` — boot, fixed-step loop, screen state, sound bleeps.
- `screenshots/` — 1-start.png (title), 2-play.png (mid-run),
  3-survey.png (charting a world), 4-end.png (run complete).
- `vendor/makefun-game.ts` — vendored make.fun dossier library (kit code, unchanged).
