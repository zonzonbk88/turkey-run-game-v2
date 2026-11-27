// Keyboard + mouse + touch input. Arrow keys / WASD to run and jump,
// Down / S to duck into a haystack, Space / click to confirm, P to pause.
// The game reads a held direction every frame and consumes one-shot
// actions (jump, confirm, pause) so a held key never double-fires.
export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_HIDE = 8;

const JUMP_KEYS = new Set(['ArrowUp', 'KeyW', 'Space']);
const CONFIRM_KEYS = new Set(['Enter', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) queued |= ACTION_JUMP;
    if (CONFIRM_KEYS.has(event.code)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) queued |= ACTION_PAUSE;
    if (HIDE_KEYS.has(event.code)) queued |= ACTION_HIDE;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onPointerDown(event) {
    // Click / tap: jump while playing, confirm on menus.
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    queued |= ACTION_JUMP | ACTION_CONFIRM;
    // Tapping the left / right third of the screen steers while held.
    if (x < 0.33) held.add('PointerLeft');
    else if (x > 0.67) held.add('PointerRight');
  }
  function onPointerUp() {
    held.delete('PointerLeft');
    held.delete('PointerRight');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    // -1 back, 0 still, +1 forward. The turkey can slow to let the
    // farmer fall behind, or sprint to outrun him.
    direction() {
      let dir = 0;
      if (held.has('ArrowLeft') || held.has('KeyA') || held.has('PointerLeft')) dir -= 1;
      if (held.has('ArrowRight') || held.has('KeyD') || held.has('PointerRight')) dir += 1;
      return dir;
    },
    hiding() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
