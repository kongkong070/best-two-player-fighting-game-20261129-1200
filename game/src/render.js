// Ember Clash — everything drawn on the canvas.
// One clear job: the stage, the fighters, the HUD and the banners.

import { CANVAS_W, CANVAS_H, GROUND_Y, CONTROL_LABELS } from './config.js';
import { STATE } from './fighter.js';

// A fighter drawn as a distinct silhouette: Kira the fox is tall and lean
// with pointed ears and a tail; Bram the badger is broad with a striped head.
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const w = f.width;
  const h = f.state === STATE.CROUCH ? f.height * 0.55 : f.height;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.body;
  const dark = flash ? '#e9ecef' : d.dark;
  const accent = flash ? '#ffffff' : d.accent;

  ctx.save();
  ctx.translate(x, y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, w * 0.7, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (f.state === STATE.KO) {
    // Laid out flat on the ground.
    ctx.rotate(dir * 0.12);
    ctx.fillStyle = dark;
    ctx.fillRect(-h * 0.55, -w * 0.42, h * 1.05, w * 0.84);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(h * 0.42, -w * 0.1, w * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const bob = f.state === STATE.WALK ? Math.sin(f.walkCycle * 6) * 2 : Math.sin(t * 0.08) * 1.5;
  const crouch = f.state === STATE.CROUCH ? 0.55 : 1;
  ctx.translate(0, bob);

  // Kira's tail, Bram's bulk: silhouettes that read at a glance.
  if (f.kind === 'kira') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-dir * w * 0.45, -h * 0.42);
    ctx.quadraticCurveTo(-dir * w * 1.05, -h * 0.55, -dir * w * 0.9, -h * 0.15);
    ctx.quadraticCurveTo(-dir * w * 0.55, -h * 0.2, -dir * w * 0.45, -h * 0.42);
    ctx.fill();
  }

  // Legs.
  ctx.fillStyle = dark;
  const step = f.state === STATE.WALK ? Math.sin(f.walkCycle * 6) * 8 : 0;
  ctx.fillRect(-w * 0.28 - 4 + step * 0.4, -h * 0.24 * crouch, 10, h * 0.24 * crouch);
  ctx.fillRect(w * 0.28 - 6 - step * 0.4, -h * 0.24 * crouch, 10, h * 0.24 * crouch);

  // Torso.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h * 0.78 * crouch, w, h * 0.56 * crouch, 10);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-w / 2, -h * 0.34 * crouch, w, 5);

  // Head.
  const headY = -h * 0.78 * crouch - 15;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  if (f.kind === 'kira') {
    // Fox ears.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-13, headY - 10); ctx.lineTo(-18, headY - 30); ctx.lineTo(-3, headY - 15); ctx.closePath();
    ctx.moveTo(13, headY - 10); ctx.lineTo(18, headY - 30); ctx.lineTo(3, headY - 15); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 13); ctx.lineTo(-15, headY - 24); ctx.lineTo(-6, headY - 15); ctx.closePath();
    ctx.moveTo(12, headY - 13); ctx.lineTo(15, headY - 24); ctx.lineTo(6, headY - 15); ctx.closePath();
    ctx.fill();
  } else {
    // Badger stripe.
    ctx.fillStyle = d.trim;
    ctx.fillRect(-5, headY - 17, 10, 26);
  }
  // Eyes, always looking at the opponent.
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(dir * 6 - 4, headY - 3, 2.6, 0, Math.PI * 2);
  ctx.arc(dir * 6 + 5, headY - 3, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Arms: the pose depends on the state, so a jab, a kick and a block read.
  const armY = -h * 0.62 * crouch;
  ctx.strokeStyle = body;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (f.state === STATE.ATTACK && f.move) {
    const reach = f.move.range * 0.85;
    const lift = f.move.arc === 'uppercut' ? -26 : f.move.arc === 'kick' ? 14 : 0;
    ctx.beginPath();
    ctx.moveTo(dir * w * 0.3, armY);
    ctx.lineTo(dir * (w * 0.3 + reach), armY + lift);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(dir * (w * 0.3 + reach), armY + lift, 8, 0, Math.PI * 2);
    ctx.fill();
    if (f.move.arc === 'kick') {
      // The kicking leg extends with the arm.
      ctx.strokeStyle = dark;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(dir * w * 0.2, -h * 0.22 * crouch);
      ctx.lineTo(dir * (w * 0.3 + reach), -h * 0.22 * crouch + 12);
      ctx.stroke();
    }
  } else if (f.state === STATE.BLOCK) {
    // Guard up: both forearms crossed in front, with a blue shimmer.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(dir * w * 0.2, armY - 6);
    ctx.lineTo(dir * (w * 0.55), armY + 16);
    ctx.moveTo(dir * w * 0.2, armY + 16);
    ctx.lineTo(dir * (w * 0.55), armY - 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(165,216,255,0.25)';
    ctx.beginPath();
    ctx.arc(dir * w * 0.45, armY + 4, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Idle / walk guard: fists up.
    const swing = f.state === STATE.WALK ? Math.sin(f.walkCycle * 6) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(dir * w * 0.25, armY);
    ctx.lineTo(dir * (w * 0.55), armY - 12 + swing);
    ctx.moveTo(-dir * w * 0.2, armY + 4);
    ctx.lineTo(dir * (w * 0.4), armY + 8 - swing);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawProjectile(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const flicker = 0.75 + Math.random() * 0.25;
  ctx.globalAlpha = flicker;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  // Trail.
  ctx.globalAlpha = flicker * 0.4;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(-p.dir * p.radius * 1.6, 0, p.radius * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpark(ctx, s) {
  const a = s.life / s.maxLife;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.globalAlpha = a;
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 3;
  for (const p of s.parts) {
    ctx.beginPath();
    ctx.moveTo(p.dx * a * 3.2, p.dy * a * 3.2);
    ctx.lineTo(p.dx * a * 4.6, p.dy * a * 4.6);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 7 * a + 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The sunset dojo rooftop: gradient sky, sun, rooftops, torii silhouette.
export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.45, '#7597de');
  sky.addColorStop(0.75, '#ff7e5f');
  sky.addColorStop(1, '#feb47b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y + 4);

  // Sun.
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(640, 300, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,212,59,0.25)';
  ctx.beginPath();
  ctx.arc(640, 300, 92, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 4; i++) {
    const cx = ((t * 0.12 + i * 330) % 1500) - 120;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 50, cy + 6, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far rooftops and a torii gate silhouette.
  ctx.fillStyle = '#3b2d5c';
  ctx.fillRect(0, 470, 190, 130);
  ctx.fillRect(1090, 480, 190, 120);
  ctx.beginPath();
  ctx.moveTo(0, 470); ctx.lineTo(95, 420); ctx.lineTo(190, 470); ctx.closePath();
  ctx.moveTo(1090, 480); ctx.lineTo(1185, 432); ctx.lineTo(1280, 480); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a3d';
  ctx.fillRect(150, 470, 14, 130);
  ctx.fillRect(1116, 470, 14, 130);
  ctx.fillRect(130, 452, 54, 12);
  ctx.fillRect(1096, 452, 54, 12);

  // Floor: wooden rooftop planks.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
  floor.addColorStop(0, '#8d5a2b');
  floor.addColorStop(1, '#5c3a1a');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x < CANVAS_W; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x, CANVAS_H);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(0, GROUND_Y - 3, CANVAS_W, 3);
}

// Health bar, meter and round pips for one fighter.
function drawFighterHud(ctx, f, x, alignRight) {
  const barW = 480;
  const barH = 26;
  const y = 28;
  const bx = alignRight ? x - barW : x;
  ctx.save();
  // Name plate.
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(f.def.name, alignRight ? x : x, y - 6);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(f.def.title, alignRight ? x - 90 : x + 90, y - 6);
  // Bar frame.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(bx - 3, y + 2, barW + 6, barH + 6);
  ctx.fillStyle = '#3b0a0a';
  ctx.fillRect(bx, y + 5, barW, barH);
  // Health drains from the centre outwards.
  const hpW = (barW * f.health) / 100;
  const grad = ctx.createLinearGradient(bx, 0, bx + barW, 0);
  grad.addColorStop(0, '#ff6b6b');
  grad.addColorStop(1, '#ffd43b');
  ctx.fillStyle = grad;
  if (alignRight) ctx.fillRect(bx + barW - hpW, y + 5, hpW, barH);
  else ctx.fillRect(bx, y + 5, hpW, barH);
  // Meter.
  const meterY = y + 42;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(bx - 3, meterY, barW + 6, 12);
  ctx.fillStyle = '#1c2b45';
  ctx.fillRect(bx, meterY + 2, barW, 8);
  ctx.fillStyle = f.def.accent;
  ctx.fillRect(bx, meterY + 2, (barW * f.meter) / 100, 8);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = f.meter >= f.def.specialCost ? '#ffffff' : 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'left';
  ctx.fillText(f.def.specialName + (f.meter >= f.def.specialCost ? ' READY' : ''), bx, meterY + 24);
  // Round pips, below the meter label so nothing overlaps.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc((alignRight ? x - 16 - i * 26 : x + 16 + i * 26), y + 86, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < f.roundsWon ? '#ffd43b' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHud(ctx, p1, p2, timeLeft, round) {
  drawFighterHud(ctx, p1, 40, false);
  drawFighterHud(ctx, p2, 1240, true);
  // Timer in the middle.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, 54);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('ROUND ' + round, 640, 100);
  ctx.restore();
}

export function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, 400);
  }
  ctx.restore();
}

export function drawTitle(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,8,40,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('EMBER CLASH', 640, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('KIRA the Ember Fox  vs  BRAM the Stone Badger', 640, 235);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('First to 2 rounds wins  •  60 second rounds  •  Best of 3', 640, 275);
  // Controls table, two columns.
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd43b';
  ctx.fillText('PLAYER 1 — KIRA', 330, 330);
  ctx.fillText('PLAYER 2 — BRAM', 950, 330);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  CONTROL_LABELS.p1.forEach((row, i) => {
    ctx.textAlign = 'right';
    ctx.fillText(row[0], 300, 362 + i * 26);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd43b';
    ctx.fillText(row[1], 320, 362 + i * 26);
    ctx.fillStyle = '#ffffff';
  });
  CONTROL_LABELS.p2.forEach((row, i) => {
    ctx.textAlign = 'right';
    ctx.fillText(row[0], 920, 362 + i * 26);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a5d8ff';
    ctx.fillText(row[1], 940, 362 + i * 26);
    ctx.fillStyle = '#ffffff';
  });
  ctx.textAlign = 'center';
  const pulse = 0.6 + 0.4 * Math.sin(t * 0.1);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press any key to fight', 640, 580);
  ctx.globalAlpha = 1;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Block with E / Right Ctrl  •  Build meter to unleash your special', 640, 620);
  ctx.restore();
}
