// Duel Arena — keyboard and mouse input.
// One clear job: turn raw key events into per-player actions with edge detection.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  block: ['KeyS'],
  punch: ['KeyF'],
  kick: ['KeyG'],
  bolt: ['KeyH'],
  start: ['Enter', 'Space'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  block: ['ArrowDown'],
  punch: ['KeyK'],
  kick: ['KeyL'],
  bolt: ['KeyO'],
  start: ['Enter', 'Space'],
};

const PREVENT_DEFAULT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set(); // keys pressed since the last frame was consumed
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onKeyDown = (event) => {
      if (PREVENT_DEFAULT.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this.onKeyUp = (event) => this.down.delete(event.code);
    this.onMouseMove = (event) => {
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
    };
    this.onMouseDown = (event) => {
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
      this.mouse.clicked = true;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
  }

  // True while any key bound to this action is held down.
  held(bindings, action) {
    return bindings[action].some((code) => this.down.has(code));
  }

  // True once, on the frame the key went down. Consumed per player call.
  tapped(bindings, action) {
    for (const code of bindings[action]) {
      if (this.pressed.has(code)) {
        this.pressed.delete(code);
        return true;
      }
    }
    return false;
  }

  // True if any start key was tapped, or the mouse was clicked.
  startPressed() {
    const key = this.pressed.has('Enter') || this.pressed.has('Space');
    if (key) {
      this.pressed.delete('Enter');
      this.pressed.delete('Space');
    }
    const click = this.mouse.clicked;
    return key || click;
  }

  consumeClick() {
    this.mouse.clicked = false;
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
