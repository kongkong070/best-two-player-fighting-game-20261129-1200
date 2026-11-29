// Ember Clash — the match: loop, rounds, hits, timer, title and shot modes.
// One clear job: run the fight from title screen to match end.

import {
  CANVAS_W, CANVAS_H, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, HITSTOP_FRAMES,
} from './config.js';
import { Fighter, STATE } from './fighter.js';
import { PlayerInput, Keyboard } from './input.js';
import { SoundBank } from './audio.js';
import { Projectile, Spark } from './projectiles.js';
import {
  drawFighter, drawProjectile, drawSpark, drawStage, drawHud,
  drawBanner, drawTitle,
} from './render.js';

const PHASE = { TITLE: 'title', INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd' };

// Overlap test between two axis-aligned boxes.
function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Match {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.p1 = new Fighter('kira', 420, 1);
    this.p2 = new Fighter('bram', 860, -1);
    this.input1 = new PlayerInput('p1');
    this.input2 = new PlayerInput('p2');
    this.keyboard = new Keyboard(this.input1, this.input2);
    this.sounds = new SoundBank();
    this.projectiles = [];
    this.sparks = [];
    this.phase = PHASE.TITLE;
    this.phaseFrame = 0;
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.frame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.frozen = false; // shot mode: hold one dramatic frame for the camera
    this.lastTime = 0;
    this.accumulator = 0;
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot === 'start') this.setupShot('start');
    else if (shot === 'play') this.setupShot('play');
    else if (shot === 'end') this.setupShot('end');
    requestAnimationFrame((t) => this.loop(t));
  }

  // Canned scenes for the screenshots: a real game state, held still.
  setupShot(kind) {
    if (kind === 'start') {
      this.phase = PHASE.TITLE;
      return;
    }
    if (kind === 'play') {
      // Mid-exchange: Kira's jab connects, Bram reels, spark at the impact.
      this.phase = PHASE.FIGHT;
      this.p1.x = 560; this.p2.x = 648;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.startAttack('jab');
      this.p1.stateFrame = 6; // active frame: the fist is out
      this.p2.health = 68;
      this.p2.meter = 40;
      this.p1.meter = 55;
      this.p2.state = STATE.HIT;
      this.p2.stateFrame = 2;
      this.p2.flash = 4;
      this.sparks.push(new Spark(640, 470, '#ffd43b', true));
      this.timeLeft = 47;
      this.frozen = true;
      return;
    }
    // kind === 'end': the round is over, Bram is down, Kira celebrates.
    this.phase = PHASE.ROUND_END;
    this.phaseFrame = 40;
    this.p1.x = 560; this.p2.x = 700;
    this.p1.facing = 1; this.p2.facing = -1;
    this.p1.state = STATE.WIN;
    this.p1.roundsWon = 1;
    this.p2.health = 0;
    this.p2.state = STATE.KO;
    this.p2.y = GROUND_Y;
    this.roundWinner = this.p1;
    this.timeLeft = 32;
    this.frozen = true;
  }

  beginMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.projectiles = [];
    this.sparks = [];
    this.timeLeft = ROUND_TIME;
    this.phase = PHASE.INTRO;
    this.phaseFrame = 0;
    this.roundWinner = null;
  }

  loop(timestamp) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(100, timestamp - (this.lastTime || timestamp));
    this.lastTime = timestamp;
    this.accumulator += dt;
    // Fixed 60fps steps so the fight plays the same on any display.
    while (this.accumulator >= 1000 / 60) {
      this.accumulator -= 1000 / 60;
      this.frame++;
      this.update();
    }
    this.render();
  }

  update() {
    if (this.frozen) return;
    this.phaseFrame++;
    if (this.hitstop > 0) { this.hitstop--; return; }
    if (this.shake > 0) this.shake--;

    if (this.phase === PHASE.TITLE) {
      if (this.keyboard.consumeAnyKey()) {
        this.sounds.ensure();
        this.beginMatch();
      }
      return;
    }
    if (this.phase === PHASE.INTRO) {
      if (this.phaseFrame === 1) this.sounds.round();
      if (this.phaseFrame > 90) { this.phase = PHASE.FIGHT; this.phaseFrame = 0; }
      return;
    }
    if (this.phase === PHASE.FIGHT) {
      this.timeLeft -= 1 / 60;
      const p1Act = this.p1.alive && this.p2.alive;
      this.p1.update(this.input1, this.p2, p1Act);
      this.p2.update(this.input2, this.p1, p1Act);
      this.input1.endFrame();
      this.input2.endFrame();
      this.spawnSpecials();
      this.resolveHits();
      this.updateProjectiles();
      for (const s of this.sparks) s.update();
      this.sparks = this.sparks.filter((s) => !s.dead);
      if (!this.p1.alive || !this.p2.alive) this.endRound(this.p1.alive ? this.p1 : this.p2, 'K.O.!');
      else if (this.timeLeft <= 0) {
        const winner = this.p1.health === this.p2.health ? null
          : this.p1.health > this.p2.health ? this.p1 : this.p2;
        this.endRound(winner, 'TIME!');
      }
      return;
    }
    if (this.phase === PHASE.ROUND_END) {
      this.p1.update(this.input1, this.p2, false);
      this.p2.update(this.input2, this.p1, false);
      for (const s of this.sparks) s.update();
      this.sparks = this.sparks.filter((s) => !s.dead);
      if (this.phaseFrame > 150) {
        if (this.matchWinner) { this.phase = PHASE.MATCH_END; this.phaseFrame = 0; }
        else { this.round++; this.startRound(); }
      }
      return;
    }
    if (this.phase === PHASE.MATCH_END) {
      if (this.phaseFrame > 30 && this.keyboard.consumeAnyKey()) this.beginMatch();
    }
  }

  // Kira's special fires a bolt on frame 8; Bram's rush hits on contact.
  spawnSpecials() {
    for (const f of [this.p1, this.p2]) {
      if (f.moveName !== 'special' || f.state !== STATE.ATTACK) continue;
      if (f.kind === 'kira' && f.stateFrame === 8 && !f.moveHitDone) {
        f.moveHitDone = true;
        this.projectiles.push(new Projectile(
          f.x + f.facing * (f.width / 2 + 10), f.y - 88, f.facing, f.def.specialDamage, '#ff922b', f,
        ));
        this.sounds.special();
      }
    }
  }

  resolveHits() {
    this.checkAttack(this.p1, this.p2);
    this.checkAttack(this.p2, this.p1);
    // Bram's Stone Rush: body contact during the special is the hit.
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.kind !== 'bram' || attacker.moveName !== 'special') continue;
      if (attacker.state !== STATE.ATTACK || attacker.moveHitDone) continue;
      if (boxesOverlap(attacker.bodyBox(), defender.bodyBox())) {
        attacker.moveHitDone = true;
        this.applyHit(attacker, defender, { damage: attacker.def.specialDamage, knockback: 14 }, true);
      }
    }
  }

  checkAttack(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.moveHitDone || !defender.alive) return;
    if (!boxesOverlap(box, defender.bodyBox())) return;
    attacker.moveHitDone = true;
    this.applyHit(attacker, defender, attacker.move, false);
  }

  applyHit(attacker, defender, move, isSpecial) {
    const blocked = defender.state === STATE.BLOCK && defender.facing === -attacker.facing;
    const damage = defender.takeHit(move, blocked);
    attacker.meter = Math.min(100, attacker.meter + (blocked ? 2 : 6));
    const impactX = defender.x - defender.facing * (defender.width / 2);
    const impactY = defender.y - defender.height * 0.6;
    this.sparks.push(new Spark(impactX, impactY, blocked ? '#a5d8ff' : '#ffd43b', move.damage >= 14 || isSpecial));
    this.hitstop = blocked ? 2 : HITSTOP_FRAMES;
    this.shake = move.damage >= 14 || isSpecial ? 7 : 3;
    if (blocked) this.sounds.block();
    else if (move.damage >= 14 || isSpecial) this.sounds.heavyHit();
    else this.sounds.hit();
  }

  updateProjectiles() {
    for (const p of this.projectiles) p.update();
    for (const p of this.projectiles) {
      if (p.dead) continue;
      for (const defender of [this.p1, this.p2]) {
        const box = defender.bodyBox();
        if (p.x > box.x - p.radius && p.x < box.x + box.w + p.radius
          && p.y > box.y - p.radius && p.y < box.y + box.h + p.radius) {
          p.dead = true;
          this.applyHit(p.owner, defender, { damage: p.damage, knockback: 8 }, true);
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    if (winner) {
      winner.roundsWon++;
      winner.state = STATE.WIN;
      if (winner.roundsWon >= ROUNDS_TO_WIN) this.matchWinner = winner;
    }
    this.phase = PHASE.ROUND_END;
    this.phaseFrame = 0;
    this.sounds.ko();
    this.shake = 10;
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    drawStage(ctx, this.frame);
    // Fighters: the loser of a round draws first, the winner on top.
    drawFighter(ctx, this.p2, this.frame);
    drawFighter(ctx, this.p1, this.frame);
    for (const p of this.projectiles) drawProjectile(ctx, p);
    for (const s of this.sparks) drawSpark(ctx, s);
    ctx.restore();

    if (this.phase !== PHASE.TITLE) {
      drawHud(ctx, this.p1, this.p2, this.timeLeft, this.round);
    }
    if (this.phase === PHASE.TITLE) drawTitle(ctx, this.frame);
    else if (this.phase === PHASE.INTRO) {
      drawBanner(ctx, this.phaseFrame > 55 ? 'FIGHT!' : 'ROUND ' + this.round, null, '#ffd43b');
    } else if (this.phase === PHASE.ROUND_END && this.roundWinner) {
      drawBanner(ctx, 'K.O.!', this.roundWinner.def.name + ' WINS THE ROUND', '#ff6b6b');
    } else if (this.phase === PHASE.ROUND_END) {
      drawBanner(ctx, 'TIME!', 'DRAW ROUND', '#a5d8ff');
    } else if (this.phase === PHASE.MATCH_END && this.matchWinner) {
      drawBanner(ctx, this.matchWinner.def.name + ' WINS!', 'Champion of Ember Clash — press any key to fight again', '#ffd43b');
    }
  }

  // What the playtest reads back: phase, health, and whether anyone is down.
  state() {
    return {
      phase: this.phase,
      round: this.round,
      timeLeft: Math.round(this.timeLeft),
      p1: { x: Math.round(this.p1.x), health: this.p1.health, state: this.p1.state, meter: Math.round(this.p1.meter), roundsWon: this.p1.roundsWon },
      p2: { x: Math.round(this.p2.x), health: this.p2.health, state: this.p2.state, meter: Math.round(this.p2.meter), roundsWon: this.p2.roundsWon },
      projectiles: this.projectiles.length,
      sparks: this.sparks.length,
    };
  }
}
