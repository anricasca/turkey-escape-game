// Keyboard and pointer input. Held keys give a steering direction; one-shot presses (start,
// restart, pause, jump, hide, mute) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_HIDE = 8;
export const ACTION_MUTE = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['ArrowUp', 'KeyW']);
const HIDE = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let pointerX = null;
  let pointerDown = false;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (JUMP.has(event.code)) { if (!event.repeat) actions |= ACTION_JUMP; }
    else if (HIDE.has(event.code)) { if (!event.repeat) actions |= ACTION_HIDE; }
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    pointerDown = false;
    pointerX = null;
  });

  // Mouse and touch: tap confirms (start and restart), holding the left or right half of
  // the screen steers, and a quick upward flick is not needed because Space also jumps.
  target.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    pointerX = event.clientX / window.innerWidth;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (pointerDown) pointerX = event.clientX / window.innerWidth;
  });
  target.addEventListener('pointerup', () => {
    pointerDown = false;
    pointerX = null;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      const keys = (right ? 1 : 0) - (left ? 1 : 0);
      if (keys !== 0) return keys;
      if (pointerDown && pointerX !== null) return pointerX < 0.42 ? -1 : pointerX > 0.58 ? 1 : 0;
      return 0;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
