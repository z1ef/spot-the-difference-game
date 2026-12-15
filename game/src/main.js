// Twin Pictures — boot, input wiring, HUD updates and overlay flow.
// Screenshot modes (?shot=play|start|cafe|win) freeze the animation clock and
// set up a representative moment, so screenshots are real renders of the game.

import { LEVELS } from './scenes.js';
import {
  createGame, startLevel, markSpot, useHint, remainingCount, formatTime,
  moveCursor, switchCursorPanel, lastTimeBonus, HINTS_PER_LEVEL,
} from './game.js';
import { drawPanel, launchConfetti } from './render.js';
import { playFound, playMiss, playHint, playWin, playClick, setSoundEnabled, soundEnabled } from './sound.js';

const $ = (id) => document.getElementById(id);
const canvasLeft = $('canvas-left');
const canvasRight = $('canvas-right');
const ctxLeft = canvasLeft.getContext('2d');
const ctxRight = canvasRight.getContext('2d');

const game = createGame();
let lastFrame = performance.now();
let overlayAction = null;

function refreshHud() {
  $('stat-level').textContent = `${game.levelIndex + 1} · ${game.level.name}`;
  $('stat-remaining').textContent = String(remainingCount(game));
  $('stat-found').textContent = `${game.found.size} / ${game.level.differences.length}`;
  $('stat-time').textContent = formatTime(game.seconds);
  $('stat-score').textContent = String(game.score);
  $('stat-mistakes').textContent = String(game.mistakes);
  $('hint-count').textContent = `(${game.hintsLeft})`;
  $('btn-hint').disabled = game.phase !== 'playing' || game.hintsLeft <= 0;
  $('btn-pause').textContent = game.phase === 'paused' ? 'Resume' : 'Pause';
  $('message').textContent = game.message;
  const progress = $('progress');
  progress.innerHTML = '';
  game.level.differences.forEach((d) => {
    const pip = document.createElement('span');
    pip.className = 'pip' + (game.found.has(d.id) ? ' found' : '');
    progress.appendChild(pip);
  });
}

function showOverlay({ title, text, list = [], primary, secondary = null, onPrimary, onSecondary = null }) {
  $('overlay-title').textContent = title;
  $('overlay-text').textContent = text;
  const ul = $('overlay-list');
  ul.innerHTML = '';
  for (const line of list) {
    const li = document.createElement('li');
    li.textContent = line;
    ul.appendChild(li);
  }
  const p = $('btn-primary');
  p.textContent = primary;
  p.hidden = false;
  const s = $('btn-secondary');
  s.hidden = !secondary;
  if (secondary) s.textContent = secondary;
  overlayAction = { onPrimary, onSecondary };
  $('overlay').hidden = false;
}

function hideOverlay() {
  $('overlay').hidden = true;
  overlayAction = null;
}

function showTitle() {
  game.phase = 'title';
  showOverlay({
    title: 'Twin Pictures',
    text: 'Two pictures look the same… but they are not. Click every spot where they differ — on either picture.',
    list: LEVELS.map((l, i) => `Scene ${i + 1}: ${l.name} — ${l.differences.length} differences`),
    primary: 'Play',
    onPrimary: () => { game.score = 0; startLevel(game, 0); hideOverlay(); refreshHud(); },
  });
  refreshHud();
}

function showWin() {
  const bonus = lastTimeBonus(game);
  const last = game.phase === 'finished';
  showOverlay({
    title: last ? 'You did it!' : 'Scene complete!',
    text: last
      ? 'Every difference in every scene — spotted. Sharp eyes!'
      : `Every difference in ${game.level.name} — spotted.`,
    list: [
      `Time: ${formatTime(game.seconds)}  ·  Time bonus: +${bonus}`,
      `Mistakes: ${game.mistakes}  ·  Hints used: ${HINTS_PER_LEVEL - game.hintsLeft}`,
      `Score: ${game.score}`,
    ],
    primary: last ? 'Play again' : 'Next scene',
    secondary: 'Replay scene',
    onPrimary: () => {
      if (last) { game.score = 0; startLevel(game, 0); }
      else startLevel(game, game.levelIndex + 1);
      hideOverlay(); refreshHud();
    },
    onSecondary: () => { game.score = game.levelScoreStart; startLevel(game, game.levelIndex); hideOverlay(); refreshHud(); },
  });
  refreshHud();
}

function showFailed() {
  showOverlay({
    title: 'Out of tries',
    text: 'Too many wrong clicks — the twin pictures keep their secrets this time.',
    list: [
      `Found ${game.found.size} of ${game.level.differences.length} differences`,
      `Score: ${game.score}`,
    ],
    primary: 'Try again',
    secondary: 'Back to title',
    onPrimary: () => { game.score = game.levelScoreStart; startLevel(game, game.levelIndex); hideOverlay(); refreshHud(); },
    onSecondary: () => { game.score = 0; startLevel(game, 0); showTitle(); },
  });
  refreshHud();
}

function handleMark(panel, x, y) {
  const now = performance.now();
  const before = game.phase;
  const res = markSpot(game, panel, x, y, now);
  if (res.result === 'found') playFound(game.combo);
  else if (res.result === 'miss') {
    playMiss();
    const el = panel === 'left' ? $('panel-left') : $('panel-right');
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }
  if (before === 'playing' && (game.phase === 'won' || game.phase === 'finished')) {
    playWin();
    launchConfetti(now);
    showWin();
  } else if (before === 'playing' && game.phase === 'failed') {
    showFailed();
  }
  refreshHud();
}

function canvasPoint(canvas, event) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - r.left) / r.width) * canvas.width,
    y: ((event.clientY - r.top) / r.height) * canvas.height,
  };
}

for (const [canvas, panel] of [[canvasLeft, 'left'], [canvasRight, 'right']]) {
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = canvasPoint(canvas, event);
    game.cursor.visible = false;
    handleMark(panel, x, y);
  });
}

$('btn-hint').addEventListener('click', () => {
  const pick = useHint(game, performance.now());
  if (pick) playHint();
  refreshHud();
});

function togglePause() {
  if (game.phase === 'playing') { game.phase = 'paused'; game.message = 'Paused. Press P or Resume to keep hunting.'; }
  else if (game.phase === 'paused') { game.phase = 'playing'; game.message = 'Back to the hunt!'; }
  refreshHud();
}

$('btn-pause').addEventListener('click', () => { playClick(); togglePause(); });
$('btn-restart').addEventListener('click', () => {
  playClick();
  game.score = game.levelScoreStart;
  startLevel(game, game.levelIndex);
  hideOverlay();
  refreshHud();
});
$('btn-sound').addEventListener('click', () => {
  setSoundEnabled(!soundEnabled());
  $('btn-sound').textContent = soundEnabled() ? 'Sound: on' : 'Sound: off';
  if (soundEnabled()) playClick();
});
$('btn-primary').addEventListener('click', () => { playClick(); overlayAction?.onPrimary?.(); });
$('btn-secondary').addEventListener('click', () => { playClick(); overlayAction?.onSecondary?.(); });

const held = new Set();
window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) event.preventDefault();
  if (key === 'Tab') { event.preventDefault(); switchCursorPanel(game); return; }
  held.add(key.toLowerCase());
  // A single tap also steps the ring, so keyboard play works without holding keys.
  const step = event.shiftKey ? 4 : 14;
  if (key === 'ArrowLeft' || key.toLowerCase() === 'a') moveCursor(game, -step, 0);
  else if (key === 'ArrowRight' || key.toLowerCase() === 'd') moveCursor(game, step, 0);
  else if (key === 'ArrowUp' || key.toLowerCase() === 'w') moveCursor(game, 0, -step);
  else if (key === 'ArrowDown' || key.toLowerCase() === 's') moveCursor(game, 0, step);
  if (key === 'Enter' || key === ' ') {
    if (game.phase === 'playing' && game.cursor.visible) {
      handleMark(game.cursor.panel, game.cursor.x, game.cursor.y);
    } else if (overlayAction) {
      overlayAction.onPrimary?.();
    }
  } else if (key.toLowerCase() === 'h') {
    const pick = useHint(game, performance.now());
    if (pick) playHint();
    refreshHud();
  } else if (key.toLowerCase() === 'p') togglePause();
  else if (key.toLowerCase() === 'r') { game.score = game.levelScoreStart; startLevel(game, game.levelIndex); hideOverlay(); refreshHud(); }
  else if (key.toLowerCase() === 'm') $('btn-sound').click();
});
window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));

function stepCursor(dt) {
  if (game.phase !== 'playing') return;
  const speed = 260 * dt;
  let dx = 0;
  let dy = 0;
  if (held.has('arrowleft') || held.has('a')) dx -= speed;
  if (held.has('arrowright') || held.has('d')) dx += speed;
  if (held.has('arrowup') || held.has('w')) dy -= speed;
  if (held.has('arrowdown') || held.has('s')) dy += speed;
  if (dx || dy) moveCursor(game, dx, dy);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!game.frozen) {
    if (game.phase === 'playing') game.seconds += dt;
    stepCursor(dt);
  }
  drawPanel(ctxLeft, game, 'left', game.frozen ? 2400 : now);
  drawPanel(ctxRight, game, 'right', game.frozen ? 2400 : now);
  if (game.phase === 'playing') $('stat-time').textContent = formatTime(game.seconds);
  requestAnimationFrame(frame);
}

// ---------- screenshot setups (real game states, animation frozen) ----------

function setupShot(mode) {
  game.frozen = true;
  if (mode === 'start') {
    startLevel(game, 0);
    showTitle();
    game.seconds = 0;
  } else if (mode === 'play') {
    startLevel(game, 0);
    hideOverlay();
    for (const id of ['apple', 'can', 'bow']) game.found.add(id);
    game.score = 300;
    game.seconds = 47;
    game.cursor = { panel: 'right', x: 210, y: 150, visible: true };
    game.message = 'Found: The watering can changed colour. 5 to go!';
  } else if (mode === 'cafe') {
    startLevel(game, 1);
    hideOverlay();
    for (const id of ['clock', 'cherry', 'lamp', 'bell']) game.found.add(id);
    game.score = 1250;
    game.seconds = 83;
    game.mistakes = 1;
    game.message = 'Found: The hanging lamp went out. 4 to go!';
  } else if (mode === 'harbor') {
    startLevel(game, 2);
    hideOverlay();
    for (const id of ['moon', 'lighthouse', 'fish']) game.found.add(id);
    game.score = 2400;
    game.seconds = 64;
    game.message = 'Found: A fish leapt out of the water. 6 to go!';
  } else if (mode === 'win') {
    startLevel(game, 0);
    for (const d of game.level.differences) game.found.add(d.id);
    game.score = 800;
    game.seconds = 96;
    game.phase = 'won';
    game.score += lastTimeBonus(game);
    game.message = 'Scene complete! Every difference found.';
    launchConfetti(2400 - 900);
    showWin();
  }
  refreshHud();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
else showTitle();

requestAnimationFrame(frame);
