// Duel Arena — bootstrap: size the canvas, run the match loop.
// One clear job: start the game and keep its clock ticking.

import { ARENA } from './config.js';
import { Game } from './game.js';

const canvas = document.getElementById('game');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;
  canvas.style.width = `${Math.floor(ARENA.width * scale)}px`;
  canvas.style.height = `${Math.floor(ARENA.height * scale)}px`;
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

const game = new Game(canvas);
// A handle for play-testing from the console: window.__duel.game.
window.__duel = { game };

let last = performance.now();
function frame(now) {
  const elapsed = now - last;
  last = now;
  // Fixed 60fps steps so the fight plays the same on any display.
  const steps = Math.min(3, Math.max(1, Math.round(elapsed / 16.7)));
  for (let i = 0; i < steps; i++) game.update();
  game.render(now / 16.7);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
