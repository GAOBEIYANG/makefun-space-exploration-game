// Keyboard + mouse input. Keys give a thrust vector; the mouse can hold
// to burn toward the cursor, and a click drops a navigation marker.
// Discrete presses (scan, pause, confirm) are queued as actions.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;

export function createInput(canvas, toWorld) {
  const keys = new Set();
  let actions = 0;
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;
  let pendingNav = null;

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const dir = KEYMAP[event.code];
    if (dir) { keys.add(dir); event.preventDefault(); return; }
    if (event.code === 'Space' || event.code === 'Enter') { actions |= ACTION_CONFIRM; event.preventDefault(); }
    if (event.code === 'KeyE') actions |= ACTION_SCAN;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) keys.delete(dir);
  });
  window.addEventListener('blur', () => { keys.clear(); mouseDown = false; });

  function setMouse(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  canvas.addEventListener('pointermove', setMouse);
  canvas.addEventListener('pointerdown', (event) => {
    setMouse(event);
    mouseDown = true;
    actions |= ACTION_CONFIRM;
    if (toWorld) pendingNav = toWorld(mouseX, mouseY);
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    // Thrust vector for this frame: keys win; otherwise burn toward cursor.
    thrust(shipScreen) {
      let x = 0;
      let y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      if ((x !== 0 || y !== 0)) return { x, y };
      if (mouseDown && shipScreen) {
        const dx = mouseX - shipScreen.x;
        const dy = mouseY - shipScreen.y;
        const d = Math.hypot(dx, dy);
        if (d > 24) return { x: dx / d, y: dy / d };
      }
      return { x: 0, y: 0 };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeNav() {
      const nav = pendingNav;
      pendingNav = null;
      return nav;
    },
  };
}
