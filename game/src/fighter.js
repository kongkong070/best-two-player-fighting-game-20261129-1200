// Ember Clash — one fighter: physics, states, attacks, blocking, specials.
// One clear job: how a single fighter moves, hits and gets hit.

import {
  GROUND_Y, STAGE_LEFT, STAGE_RIGHT, GRAVITY, WALK_SPEED, JUMP_VELOCITY,
  MOVES, FIGHTERS,
} from './config.js';

export const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch',
  ATTACK: 'attack', BLOCK: 'block', HIT: 'hit', KO: 'ko', WIN: 'win',
};

// A fighter faces its opponent, walks the stage, and fights in frames:
// startup -> active (the hitbox lives) -> recovery, then free again.
export class Fighter {
  constructor(kind, x, facing) {
    this.def = FIGHTERS[kind];
    this.kind = kind;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.health = 100;
    this.meter = 0; // 0..100, builds when landing or taking hits
    this.roundsWon = 0;
    this.move = null; // active MOVES entry while attacking
    this.moveHitDone = false;
    this.blocking = false;
    this.specialActive = false; // mid special: Kira fires, Bram dashes
    this.walkCycle = 0;
    this.flash = 0; // frames of white hit-flash left
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get alive() { return this.health > 0; }

  // The body's hitbox: narrower than the sprite, crouching halves it.
  bodyBox() {
    const h = this.state === STATE.CROUCH ? this.height * 0.55 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // The attack's hitbox, live only during the move's active frames.
  attackBox() {
    if (this.state !== STATE.ATTACK || !this.move) return null;
    const local = this.stateFrame - this.move.startup;
    if (local < 0 || local >= this.move.active) return null;
    const reach = this.move.range;
    const top = this.move.arc === 'uppercut' ? this.y - this.height - 26 : this.y - this.height + 26;
    const h = this.move.height;
    return {
      x: this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 + 6 - reach,
      y: top, w: reach, h,
    };
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.health = 100;
    this.meter = 0;
    this.move = null;
    this.moveHitDone = false;
    this.blocking = false;
    this.specialActive = false;
    this.flash = 0;
  }

  startAttack(name) {
    this.move = MOVES[name];
    this.moveName = name;
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    this.moveHitDone = false;
    this.vx = 0;
  }

  startSpecial() {
    if (this.meter < this.def.specialCost) return false;
    this.meter -= this.def.specialCost;
    this.specialActive = true;
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    this.move = null;
    this.moveName = 'special';
    this.moveHitDone = false;
    return true;
  }

  takeHit(move, blocked) {
    if (!this.alive) return 0;
    const chip = blocked ? 2 : 0;
    const damage = blocked ? chip : move.damage;
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(100, this.meter + (blocked ? 4 : 8));
    this.flash = 4;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.stateFrame = 0;
      this.vy = -11;
      this.vx = -this.facing * 5;
      return damage;
    }
    if (!blocked) {
      this.state = STATE.HIT;
      this.stateFrame = 0;
      this.vx = -this.facing * (move.knockback || 5);
      this.move = null;
    }
    return damage;
  }

  // One simulation step: read input, advance the state machine, integrate.
  update(input, opponent, canAct) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    const onGround = this.y >= GROUND_Y;

    if (this.state === STATE.KO) {
      this.vy += GRAVITY;
      this.y += this.vy;
      this.x += this.vx;
      if (this.y > GROUND_Y) { this.y = GROUND_Y; this.vy = 0; this.vx = 0; }
      this.clampStage();
      return;
    }
    if (this.state === STATE.WIN) return;

    // Face the opponent while standing on the ground.
    if (onGround && this.state !== STATE.ATTACK) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === STATE.HIT) {
      // Hitstun: 10 frames, then free. Knockback decays on the ground.
      if (onGround) this.vx *= 0.8;
      if (this.stateFrame >= 10) { this.state = STATE.IDLE; this.stateFrame = 0; this.vx = 0; }
    } else if (this.state === STATE.ATTACK) {
      // Bram's special is a forward rush; Kira's fires a bolt on frame 8.
      if (this.moveName === 'special' && this.kind === 'bram' && this.stateFrame < 16) {
        this.vx = this.facing * 11;
      } else if (this.stateFrame >= this.attackDuration()) {
        this.state = STATE.IDLE;
        this.stateFrame = 0;
        this.move = null;
        this.specialActive = false;
        this.vx = 0;
      }
    } else if (canAct) {
      this.blocking = input.isDown('block') && onGround;
      if (this.blocking) {
        this.state = STATE.BLOCK;
        this.vx = 0;
      } else if (input.wasPressed('special') && this.startSpecial()) {
        // special started above
      } else if (input.wasPressed('jab')) this.startAttack('jab');
      else if (input.wasPressed('kick')) this.startAttack('kick');
      else if (input.wasPressed('heavy')) this.startAttack('heavy');
      else if (input.wasPressed('upper')) this.startAttack('upper');
      else if (input.wasPressed('jump') && onGround) {
        this.state = STATE.JUMP;
        this.stateFrame = 0;
        this.vy = JUMP_VELOCITY;
      } else if (input.isDown('down') && onGround) {
        this.state = STATE.CROUCH;
        this.vx = 0;
      } else if (onGround && (input.isDown('left') || input.isDown('right'))) {
        const dir = input.isDown('left') ? -1 : 1;
        this.state = STATE.WALK;
        this.vx = dir * WALK_SPEED;
        this.walkCycle += 0.25;
      } else if (onGround) {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
    }

    // Gravity and floor.
    this.vy += GRAVITY;
    this.y += this.vy;
    if (this.y > GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      if (this.state === STATE.JUMP) { this.state = STATE.IDLE; this.stateFrame = 0; }
    }
    // Horizontal movement, then keep both fighters on the stage and apart.
    this.x += this.vx;
    this.clampStage();
    const push = (this.width + opponent.width) / 2 - 6;
    const gap = this.x - opponent.x;
    if (Math.abs(gap) < push && this.y > GROUND_Y - this.height && opponent.y > GROUND_Y - opponent.height) {
      const shove = (push - Math.abs(gap)) / 2;
      if (gap >= 0) { this.x += shove; opponent.x -= shove; }
      else { this.x -= shove; opponent.x += shove; }
      this.clampStage();
      opponent.clampStage();
    }
  }

  attackDuration() {
    if (this.moveName === 'special') return this.kind === 'bram' ? 22 : 18;
    return this.move ? this.move.startup + this.move.active + this.move.recovery : 0;
  }

  clampStage() {
    this.x = Math.max(STAGE_LEFT + this.width / 2, Math.min(STAGE_RIGHT - this.width / 2, this.x));
  }
}
