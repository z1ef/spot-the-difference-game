// Rendering for Twin Pictures: paints both panels from the scene painters,
// then draws found rings, hint pulses, miss flashes, the keyboard cursor and
// win confetti on top. Both panels share one animation clock.

import { PICTURE_W, PICTURE_H } from './scenes.js';

const CONFETTI_COLORS = ['#e4572e', '#2a9d8f', '#ffd166', '#ef6f9c', '#3d348b'];
const confetti = [];

export function launchConfetti(nowMs) {
  confetti.length = 0;
  for (let i = 0; i < 90; i++) {
    confetti.push({
      x: Math.random() * PICTURE_W,
      y: -20 - Math.random() * 160,
      vy: 90 + Math.random() * 130,
      vx: (Math.random() - 0.5) * 40,
      size: 5 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      born: nowMs,
      spin: Math.random() * Math.PI,
    });
  }
}

function drawConfetti(ctx, nowMs) {
  for (const c of confetti) {
    const age = (nowMs - c.born) / 1000;
    const y = c.y + c.vy * age;
    if (y > PICTURE_H + 20) continue;
    const x = c.x + c.vx * age + Math.sin(age * 4 + c.spin) * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(c.spin + age * 3);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawFoundRing(ctx, d, nowMs, pulseStart) {
  const age = pulseStart ? (nowMs - pulseStart) / 1000 : 99;
  const grow = age < 0.35 ? 0.6 + (age / 0.35) * 0.4 : 1;
  const r = (d.r + 6) * grow;
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(d.x, d.y, r + 4, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // check badge at the top-right of the ring
  const bx = d.x + r * 0.72;
  const by = d.y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#2a9d8f';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx - 5, by);
  ctx.lineTo(bx - 1.5, by + 4);
  ctx.lineTo(bx + 5.5, by - 4);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function drawHintPulse(ctx, d, nowMs, until) {
  const left = Math.max(0, until - nowMs) / 1600;
  const wave = 1 + Math.sin(nowMs / 90) * 0.12;
  const r = (d.r + 10) * wave;
  ctx.beginPath();
  ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(61, 52, 139, ${0.35 + left * 0.6})`;
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMissFlash(ctx, flash, nowMs) {
  const left = Math.max(0, flash.until - nowMs) / 450;
  ctx.save();
  ctx.globalAlpha = left;
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const s = 13;
  ctx.beginPath();
  ctx.moveTo(flash.x - s, flash.y - s);
  ctx.lineTo(flash.x + s, flash.y + s);
  ctx.moveTo(flash.x + s, flash.y - s);
  ctx.lineTo(flash.x - s, flash.y + s);
  ctx.stroke();
  ctx.restore();
}

function drawCursor(ctx, cursor, nowMs) {
  if (!cursor.visible) return;
  const pulse = 1 + Math.sin(nowMs / 160) * 0.06;
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, 20 * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = '#3d348b';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#3d348b';
  ctx.fill();
  for (const [dx, dy] of [[0, -28], [0, 28], [-28, 0], [28, 0]]) {
    ctx.beginPath();
    ctx.moveTo(cursor.x + dx * 0.75, cursor.y + dy * 0.75);
    ctx.lineTo(cursor.x + dx, cursor.y + dy);
    ctx.strokeStyle = '#3d348b';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/**
 * Paint one panel ('left' = Original params, 'right' = Changed params) plus
 * its share of the markers. Found rings appear on both panels.
 */
export function drawPanel(ctx, game, panel, nowMs) {
  const t = game.frozen ? 2.4 : nowMs / 1000;
  const params = panel === 'left' ? game.baseParams : game.changed;
  game.level.paint(ctx, params, t);

  if (game.phase === 'paused') {
    ctx.fillStyle = 'rgba(43,36,64,0.55)';
    ctx.fillRect(0, 0, PICTURE_W, PICTURE_H);
    ctx.font = '800 44px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Paused', PICTURE_W / 2, PICTURE_H / 2);
    return;
  }

  for (const d of game.level.differences) {
    if (game.found.has(d.id)) drawFoundRing(ctx, d, nowMs, game.foundPulse.get(d.id));
  }
  if (game.hintPulse && nowMs < game.hintPulse.until) {
    const d = game.level.differences.find((x) => x.id === game.hintPulse.diffId);
    if (d && !game.found.has(d.id)) drawHintPulse(ctx, d, nowMs, game.hintPulse.until);
  }
  if (game.missFlash && game.missFlash.panel === panel && nowMs < game.missFlash.until) {
    drawMissFlash(ctx, game.missFlash, nowMs);
  }
  if (game.cursor.panel === panel && (game.phase === 'playing')) drawCursor(ctx, game.cursor, nowMs);
  if (game.phase === 'won' || game.phase === 'finished') drawConfetti(ctx, nowMs);
}
