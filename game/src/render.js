// All canvas drawing: the sector map with camera, planets and their orbit
// rings, the ship with its burn, and the cockpit HUD — resource figures,
// the discovery log, the minimap — plus the title, pause and end screens.

import { CHART, HOME, SCAN, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#dfe9f5';
const DIM = '#8fa5bd';
const PANEL = 'rgba(10, 18, 32, 0.82)';
const EDGE = '#2c4a6e';
const GOOD = '#7be2a8';
const WARN = '#ffd97a';
const BAD = '#ff8a6a';

function clock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function cameraFor(state) {
    const x = Math.max(0, Math.min(WORLD.width - VIEW.width, state.ship.x - VIEW.width / 2));
    const y = Math.max(0, Math.min(WORLD.height - VIEW.height, state.ship.y - VIEW.height / 2));
    return { x, y };
  }

  function drawSpace(state, cam) {
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const neb of state.nebulae) {
      const x = neb.x - cam.x;
      const y = neb.y - cam.y;
      if (x < -neb.r || y < -neb.r || x > VIEW.width + neb.r || y > VIEW.height + neb.r) continue;
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = neb.hue;
      ctx.beginPath();
      ctx.arc(x, y, neb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.1;
      ctx.beginPath();
      ctx.arc(x + neb.r * 0.3, y - neb.r * 0.2, neb.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const star of state.stars) {
      const x = star.x - cam.x;
      const y = star.y - cam.y;
      if (x < -4 || y < -4 || x > VIEW.width + 4 || y > VIEW.height + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(state.time * 1.4 + star.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#cfe0f5';
      ctx.fillRect(x, y, star.r, star.r);
    }
    ctx.globalAlpha = 1;
    // world border
    ctx.strokeStyle = '#1d3350';
    ctx.lineWidth = 2;
    ctx.strokeRect(-cam.x, -cam.y, WORLD.width, WORLD.height);
  }

  function drawPlanet(state, p, cam) {
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x < -220 || y < -220 || x > VIEW.width + 220 || y > VIEW.height + 220) return;
    // orbit ring: dashed until charted, solid green after
    ctx.strokeStyle = p.charted ? 'rgba(123,226,168,0.65)' : 'rgba(143,165,189,0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash(p.charted ? [] : [7, 7]);
    ctx.beginPath();
    ctx.arc(x, y, p.radius + CHART.orbitPadding, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // disc with a lit limb and surface bands
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, p.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.ellipse(x - p.radius * 0.35, y - p.radius * 0.3, p.radius * 0.55, p.radius * 0.3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(x + p.radius * 0.55, y + p.radius * 0.45, p.radius * 0.7, p.radius * 0.55, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + p.radius * 0.15, p.radius * 1.25, p.radius * 0.32, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
    // label
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (p.scanned || p.charted) {
      ctx.fillStyle = p.charted ? GOOD : INK;
      ctx.fillText(p.charted ? `${p.name} ✓` : p.name, x, y - p.radius - 14);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = DIM;
      ctx.fillText(p.charted ? 'charted' : `${p.type} · ${p.data} data`, x, y - p.radius - 30);
    } else {
      ctx.fillStyle = DIM;
      ctx.fillText('? unknown signal', x, y - p.radius - 14);
    }
    // charting progress arc
    if (state.charting && state.charting.planet === p) {
      ctx.strokeStyle = WARN;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, p.radius + CHART.orbitPadding + 10, -Math.PI / 2, -Math.PI / 2 + state.charting.progress * Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = WARN;
      ctx.fillText(`CHARTING ${Math.round(state.charting.progress * 100)}%`, x, y + p.radius + CHART.orbitPadding + 26);
    }
  }

  function drawHome(state, cam) {
    const x = HOME.x - cam.x;
    const y = HOME.y - cam.y;
    ctx.strokeStyle = 'rgba(123,226,168,0.4)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(x, y, HOME.dockRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // station: hub, ring, docking arms
    ctx.fillStyle = '#9db8d6';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cfe0f5';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, HOME.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
      ctx.lineTo(x + Math.cos(a) * HOME.radius, y + Math.sin(a) * HOME.radius);
      ctx.stroke();
    }
    ctx.fillStyle = GOOD;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(HOME.name, x, y - HOME.radius - 16);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(state.docked ? 'docked — refuel & repair' : 'dock slowly to refuel / repair', x, y - HOME.radius - 32);
  }

  function drawAsteroid(rock, cam) {
    const x = rock.x - cam.x;
    const y = rock.y - cam.y;
    if (x < -40 || y < -40 || x > VIEW.width + 40 || y > VIEW.height + 40) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6b6259';
    ctx.beginPath();
    const sides = 7;
    for (let i = 0; i < sides; i += 1) {
      const a = (i / sides) * Math.PI * 2;
      const r = rock.radius * (0.75 + ((rock.seed >> (i * 3)) & 3) * 0.12);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a7f72';
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.25, rock.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAnomaly(state, a, cam) {
    if (!a.revealed || a.taken) return;
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
    ctx.strokeStyle = WARN;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, a.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = WARN;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.time * 0.8);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(a.name, x, y - a.radius - 16);
  }

  function drawShip(state, cam) {
    const ship = state.ship;
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    // nav line
    if (state.navTarget) {
      ctx.strokeStyle = 'rgba(255,217,122,0.55)';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(state.navTarget.x - cam.x, state.navTarget.y - cam.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = WARN;
      ctx.beginPath();
      ctx.arc(state.navTarget.x - cam.x, state.navTarget.y - cam.y, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    // scan ring
    if (state.scan.ring >= 0) {
      ctx.strokeStyle = 'rgba(127,212,255,0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, state.scan.ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(127,212,255,0.25)';
      ctx.beginPath();
      ctx.arc(x, y, state.scan.ring * 0.7, 0, Math.PI * 2);
      ctx.stroke();
    }
    // particles under the hull
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - cam.x - 2, pt.y - cam.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle);
    // burn flame
    if (ship.thrusting) {
      const flicker = 14 + Math.sin(state.time * 40) * 5;
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath();
      ctx.moveTo(-14, -5);
      ctx.lineTo(-14 - flicker, 0);
      ctx.lineTo(-14, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.moveTo(-14, -2.5);
      ctx.lineTo(-14 - flicker * 0.55, 0);
      ctx.lineTo(-14, 2.5);
      ctx.closePath();
      ctx.fill();
    }
    // hull: a dart with swept wings and a lit canopy — reads at a glance
    ctx.fillStyle = '#e8eef7';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-14, -15);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, 15);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f7fbf';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-2, -4);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // velocity vector: drift you can see
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 30) {
      ctx.strokeStyle = 'rgba(223,233,245,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ship.vx * 0.45, y + ship.vy * 0.45);
      ctx.stroke();
    }
  }

  function bar(x, y, w, frac, color, label, valueText) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, y, w, 12);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 12);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(x, y, w, 12);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${label} ${valueText}`, x, y - 5);
  }

  function drawHud(state, charted) {
    // top resource bar
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, VIEW.width, 74);
    ctx.strokeStyle = EDGE;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.lineTo(VIEW.width, 74);
    ctx.stroke();
    const fuelColor = state.fuel < 20 ? BAD : state.fuel < 40 ? WARN : '#ffb35c';
    const hullColor = state.hull < 30 ? BAD : state.hull < 55 ? WARN : GOOD;
    bar(18, 34, 190, state.fuel / 100, fuelColor, 'FUEL', `${Math.round(state.fuel)}`);
    bar(228, 34, 190, state.hull / 100, hullColor, 'HULL', `${Math.round(state.hull)}`);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7fd4ff';
    ctx.fillText(`DATA ${state.data}`, 442, 45);
    ctx.fillStyle = WARN;
    ctx.fillText(`CREDITS ${Math.round(state.credits)}`, 560, 45);
    ctx.fillStyle = GOOD;
    ctx.fillText(`CHARTED ${charted}/8`, 740, 45);
    ctx.fillStyle = INK;
    ctx.fillText(`T+${clock(state.time)}`, 920, 45);
    const speed = Math.round(Math.hypot(state.ship.vx, state.ship.vy));
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(`VEL ${speed}`, 1040, 45);
    ctx.fillText(state.scan.cooldown > 0 ? `SCAN ${state.scan.cooldown.toFixed(1)}s` : 'SCAN READY (E)', 1120, 45);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText('OBJECTIVE: chart all 8 worlds, then dock at Port Meridian. WASD/arrows or hold mouse to burn · E scan · click sets nav marker · P pause', 18, 66);
  }

  function drawLog(state) {
    const w = 372;
    const x = VIEW.width - w - 14;
    const y = 88;
    const h = 252;
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(x, y, w, h);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', x + 12, y + 22);
    ctx.strokeStyle = EDGE;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 30);
    ctx.lineTo(x + w - 10, y + 30);
    ctx.stroke();
    ctx.font = '12.5px system-ui, sans-serif';
    const lines = state.log.slice(-6);
    let ly = y + 52;
    for (const entry of lines) {
      ctx.fillStyle = DIM;
      ctx.fillText(clock(entry.t), x + 12, ly);
      ctx.fillStyle = INK;
      wrapText(entry.text, x + 62, ly, w - 74, 15, 2);
      ly += 34;
    }
  }

  function wrapText(text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(' ');
    let line = '';
    let drawn = 0;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + drawn * lineHeight);
        drawn += 1;
        line = word;
        if (drawn >= maxLines) return;
      } else {
        line = test;
      }
    }
    if (line && drawn < maxLines) ctx.fillText(line, x, y + drawn * lineHeight);
  }

  function drawMinimap(state) {
    const w = 252;
    const h = 192;
    const x = 14;
    const y = VIEW.height - h - 14;
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(x, y, w, h);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText('SECTOR MAP', x + 8, y + 15);
    const sx = (wx) => x + 8 + (wx / WORLD.width) * (w - 16);
    const sy = (wy) => y + 22 + (wy / WORLD.height) * (h - 30);
    ctx.fillStyle = GOOD;
    ctx.fillRect(sx(HOME.x) - 3, sy(HOME.y) - 3, 6, 6);
    for (const p of state.planets) {
      ctx.fillStyle = p.charted ? GOOD : p.scanned ? p.color : DIM;
      ctx.beginPath();
      ctx.arc(sx(p.x), sy(p.y), p.charted ? 4 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const a of state.anomalies) {
      if (!a.revealed || a.taken) continue;
      ctx.fillStyle = WARN;
      ctx.fillRect(sx(a.x) - 2.5, sy(a.y) - 2.5, 5, 5);
    }
    // ship arrow
    ctx.save();
    ctx.translate(sx(state.ship.x), sy(state.ship.y));
    ctx.rotate(state.ship.angle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -3.4);
    ctx.lineTo(-4, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const w = 560;
    const x = (VIEW.width - w) / 2;
    const y = 96;
    ctx.fillStyle = 'rgba(16, 32, 54, 0.92)';
    ctx.fillRect(x, y, w, 74);
    ctx.strokeStyle = WARN;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, 74);
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = WARN;
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.title, VIEW.width / 2, y + 28);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = INK;
    wrapCentered(state.banner.text, VIEW.width / 2, y + 50, w - 40, 17);
  }

  function wrapCentered(text, cx, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let ly = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, cx, ly);
        ly += lineHeight;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, ly);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4, 8, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fd4ff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('VELA DRIFT', VIEW.width / 2, 210);
    ctx.fillStyle = INK;
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Chart the Outer Reach', VIEW.width / 2, 248);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    const lines = [
      'Eight uncharted worlds wait in the sector. Burn out, scan what you find,',
      'hold a slow orbit inside each ring to chart it, and mind your fuel —',
      'the far worlds pay the most data, but the rocks and the distance bite.',
      'Chart all 8, then dock at Port Meridian to finish the run.',
      '',
      'WASD / arrows — thrust        hold mouse — burn toward cursor',
      'E — scan pulse                 click — set nav marker        P — pause',
      'Dock slowly at Port Meridian to refuel and repair (paid in credits).',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 26));
    ctx.fillStyle = WARN;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to launch', VIEW.width / 2, 560);
    if (best > 0) {
      ctx.fillStyle = DIM;
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Best score so far: ${best}`, VIEW.width / 2, 592);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(4, 8, 16, 0.68)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    const win = state.over === 'win';
    ctx.fillStyle = win ? GOOD : BAD;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(win ? 'THE REACH IS CHARTED' : state.over === 'hull' ? 'SHIP LOST' : 'STRANDED', VIEW.width / 2, 200);
    ctx.fillStyle = INK;
    ctx.font = '18px system-ui, sans-serif';
    const charted = state.planets.filter((p) => p.charted).length;
    const rows = [
      `Worlds charted: ${charted}/8`,
      `Data gathered: ${state.data}`,
      `Mission time: ${clock(state.time)}`,
      `Hull remaining: ${Math.round(state.hull)}`,
      `Score: ${state.score}${best > 0 ? `   (best ${best})` : ''}`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, VIEW.width / 2, 260 + i * 32));
    ctx.fillStyle = WARN;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to fly again', VIEW.width / 2, 470);
  }

  function draw(state, screen, best) {
    const cam = cameraFor(state);
    drawSpace(state, cam);
    drawHome(state, cam);
    for (const p of state.planets) drawPlanet(state, p, cam);
    for (const a of state.anomalies) drawAnomaly(state, a, cam);
    for (const rock of state.asteroids) drawAsteroid(rock, cam);
    drawShip(state, cam);
    const charted = state.planets.filter((p) => p.charted).length;
    drawHud(state, charted);
    drawLog(state);
    drawMinimap(state);
    drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(4, 8, 16, 0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = INK;
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = DIM;
      ctx.fillText('Press P or SPACE to resume', VIEW.width / 2, VIEW.height / 2 + 34);
    }
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, cameraFor };
}
