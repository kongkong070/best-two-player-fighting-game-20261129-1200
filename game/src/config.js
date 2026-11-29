// Ember Clash — shared constants, fighter definitions and the move table.
// One clear job: every number the fighters, the stage and the match share.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 600;
export const STAGE_LEFT = 60;
export const STAGE_RIGHT = 1220;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.2;
export const JUMP_VELOCITY = -16;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const HITSTOP_FRAMES = 5;
export const BLOCK_CHIP = 2;

// A move: how far it reaches, how hard it hits, how long it lasts.
// startup = frames before the hit lands, active = frames the hitbox is live,
// recovery = frames before the fighter can act again, range in pixels.
export const MOVES = {
  jab:    { damage: 6,  range: 78,  startup: 5,  active: 3,  recovery: 9,  knockback: 4,  height: 34, arc: 'punch' },
  kick:   { damage: 10, range: 108, startup: 9,  active: 4,  recovery: 14, knockback: 7,  height: 30, arc: 'kick' },
  heavy:  { damage: 16, range: 132, startup: 15, active: 4,  recovery: 22, knockback: 12, height: 40, arc: 'slam' },
  upper:  { damage: 12, range: 72,  startup: 11, active: 5,  recovery: 18, knockback: 9,  height: 62, arc: 'uppercut' },
};

// Each fighter's identity: colours, silhouette, and what their special does.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    body: '#e8590c',
    dark: '#a83208',
    accent: '#ffd43b',
    trim: '#fff3bf',
    height: 132,
    width: 52,
    specialName: 'EMBER BOLT',
    specialCost: 50,
    specialDamage: 14,
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Badger',
    body: '#1971c2',
    dark: '#0d3b66',
    accent: '#a5d8ff',
    trim: '#e7f5ff',
    height: 118,
    width: 64,
    specialName: 'STONE RUSH',
    specialCost: 50,
    specialDamage: 18,
  },
};

// Keyboard map: two players share one keyboard, no overlap.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', jab: 'KeyF', kick: 'KeyG', heavy: 'KeyH', upper: 'KeyR', special: 'KeyT', block: 'KeyE' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown', jab: 'Comma', kick: 'Period', heavy: 'Slash', upper: 'ShiftRight', special: 'Quote', block: 'ControlRight' },
};

// Friendly labels for the controls shown on the title screen.
export const CONTROL_LABELS = {
  p1: [
    ['Move', 'A / D'],
    ['Jump / Crouch', 'W / S'],
    ['Jab / Kick', 'F / G'],
    ['Heavy / Uppercut', 'H / R'],
    ['Special', 'T'],
    ['Block', 'E (hold)'],
  ],
  p2: [
    ['Move', '← / →'],
    ['Jump / Crouch', '↑ / ↓'],
    ['Jab / Kick', ', / .'],
    ['Heavy / Uppercut', '/ / Right Shift'],
    ['Special', "'"],
    ['Block', 'Right Ctrl (hold)'],
  ],
};
