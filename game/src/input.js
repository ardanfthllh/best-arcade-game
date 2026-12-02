// Comet Rush input: keyboard (WASD + arrows to steer, Space to fire, P to pause)
// and mouse (move to steer, hold the button to fire). Keys and pointer are read
// every frame; the main loop polls `direction()`, `firing()` and `mouseTarget()`
// and consumes one-shot actions with `takeActions()`.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEY_DIRS = {
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
};

export function createInput(canvas, toField) {
  const held = new Set();
  let actions = 0;
  let mouseDown = false;
  let mouseTarget = null;
  let mouseSeen = false;
  let lastMoveAt = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      actions |= ACTION_CONFIRM;
      held.add('Space');
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (KEY_DIRS[event.code]) {
      event.preventDefault();
      held.add(event.code);
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerMove(event) {
    mouseTarget = toField(event.clientX, event.clientY);
    mouseSeen = true;
    lastMoveAt = Date.now();
  }

  function onPointerDown(event) {
    mouseTarget = toField(event.clientX, event.clientY);
    mouseSeen = true;
    mouseDown = true;
    actions |= ACTION_CONFIRM;
  }

  function onPointerUp() {
    mouseDown = false;
  }

  function onBlur() {
    held.clear();
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('pointerup', onPointerUp);

  return {
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const d = KEY_DIRS[code];
        if (d) {
          x += d[0];
          y += d[1];
        }
      }
      if (x !== 0 && y !== 0) {
        const len = Math.hypot(x, y);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    firing() {
      return held.has('Space') || mouseDown;
    },
    // Mouse steering only counts while the pointer is fresh (moved in the
    // last 1.5 s) or held down; otherwise a stale pointer would fight the
    // keyboard for control of the rocket.
    mouseTarget() {
      if (!mouseSeen) return null;
      if (mouseDown) return mouseTarget;
      return Date.now() - lastMoveAt < 1500 ? mouseTarget : null;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
