// Ember Clash — keyboard input for two players on one keyboard.
// One clear job: track which physical keys are held and which were just pressed.

import { KEYS } from './config.js';

// A per-player view over the shared key set: held keys and edge-triggered presses.
export class PlayerInput {
  constructor(player) {
    this.player = player; // 'p1' or 'p2'
    this.held = new Set();
    this.pressed = new Set(); // consumed once per frame by the game loop
    this.map = KEYS[player];
  }

  press(code) {
    if (Object.values(this.map).includes(code)) {
      if (!this.held.has(code)) this.pressed.add(code);
      this.held.add(code);
    }
  }

  release(code) {
    this.held.delete(code);
  }

  // True while the key is physically down.
  isDown(action) {
    return this.held.has(this.map[action]);
  }

  // True once, on the frame the key went down; then cleared.
  wasPressed(action) {
    return this.pressed.has(this.map[action]);
  }

  endFrame() {
    this.pressed.clear();
  }
}

// The shared keyboard: one listener feeds both players, and prevents the
// browser from scrolling when the fighters' keys are used.
export class Keyboard {
  constructor(p1, p2) {
    this.p1 = p1;
    this.p2 = p2;
    this.anyKey = false;
    this.onKeyDown = (event) => {
      const known = [...Object.values(KEYS.p1), ...Object.values(KEYS.p2)];
      if (known.includes(event.code)) event.preventDefault();
      this.anyKey = true;
      this.p1.press(event.code);
      this.p2.press(event.code);
    };
    this.onKeyUp = (event) => {
      this.p1.release(event.code);
      this.p2.release(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  consumeAnyKey() {
    const hit = this.anyKey;
    this.anyKey = false;
    return hit;
  }
}
