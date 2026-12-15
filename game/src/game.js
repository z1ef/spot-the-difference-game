// Game state and rules for Twin Pictures: levels, scoring, hints, mistakes,
// the keyboard ring cursor, and the win flow. Rendering lives in render.js;
// this module owns the truth about what has been found.

import { LEVELS, changedParams } from './scenes.js';

export const HINTS_PER_LEVEL = 3;
export const MAX_MISTAKES = 8;
export const POINTS_PER_FIND = 100;
export const MISS_PENALTY = 25;
export const HINT_COST = 40;

export function createGame() {
  return {
    levelIndex: 0,
    level: LEVELS[0],
    baseParams: LEVELS[0].base(),
    changed: changedParams(LEVELS[0]),
    found: new Set(),
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    score: 0,
    levelScoreStart: 0,
    seconds: 0,
    combo: 0,
    phase: 'title', // title | playing | paused | won | failed | finished
    cursor: { panel: 'right', x: 320, y: 240, visible: false },
    hintPulse: null, // { diffId, until }
    missFlash: null, // { panel, x, y, until }
    foundPulse: new Map(), // diffId -> start time (ms)
    message: '',
    frozen: false, // screenshot mode: clock and animation held still
  };
}

export function startLevel(game, index) {
  game.levelIndex = index;
  game.level = LEVELS[index];
  game.baseParams = game.level.base();
  game.changed = changedParams(game.level);
  game.found = new Set();
  game.mistakes = 0;
  game.hintsLeft = HINTS_PER_LEVEL;
  game.seconds = 0;
  game.combo = 0;
  game.levelScoreStart = game.score;
  game.hintPulse = null;
  game.missFlash = null;
  game.foundPulse = new Map();
  game.phase = 'playing';
  game.message = `Find all ${game.level.differences.length} differences. Click either picture.`;
}

export function remainingCount(game) {
  return game.level.differences.length - game.found.size;
}

/**
 * Try to mark a spot. Returns { result: 'found'|'miss'|'already'|'ignored', diff? }.
 * A click within a difference's radius (plus a friendly tolerance) finds it,
 * on either panel.
 */
export function markSpot(game, panel, x, y, nowMs) {
  if (game.phase !== 'playing') return { result: 'ignored' };
  let best = null;
  let bestDist = Infinity;
  for (const d of game.level.differences) {
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r + 14 && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  if (best && !game.found.has(best.id)) {
    game.found.add(best.id);
    game.combo += 1;
    game.score += POINTS_PER_FIND;
    game.foundPulse.set(best.id, nowMs);
    game.hintPulse = null;
    const left = remainingCount(game);
    game.message = left > 0
      ? `Found: ${best.label}. ${left} to go!`
      : `Found: ${best.label}. That was the last one!`;
    if (left === 0) winLevel(game);
    return { result: 'found', diff: best };
  }
  if (best && game.found.has(best.id)) {
    game.message = 'Already found that one — keep looking.';
    return { result: 'already', diff: best };
  }
  game.mistakes += 1;
  game.combo = 0;
  game.score = Math.max(game.levelScoreStart, game.score - MISS_PENALTY);
  game.missFlash = { panel, x, y, until: nowMs + 450 };
  if (game.mistakes >= MAX_MISTAKES) {
    game.phase = 'failed';
    game.message = 'Too many wrong clicks. The pictures win this round!';
  } else {
    game.message = `Not a difference. ${MAX_MISTAKES - game.mistakes} wrong clicks left.`;
  }
  return { result: 'miss' };
}

/** Spend a hint: pulse a ring around one unfound difference. */
export function useHint(game, nowMs) {
  if (game.phase !== 'playing') return null;
  if (game.hintsLeft <= 0) {
    game.message = 'No hints left in this scene.';
    return null;
  }
  const unfound = game.level.differences.filter((d) => !game.found.has(d.id));
  if (unfound.length === 0) return null;
  const pick = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintsLeft -= 1;
  game.score = Math.max(game.levelScoreStart, game.score - HINT_COST);
  game.hintPulse = { diffId: pick.id, until: nowMs + 1600 };
  game.message = 'Hint: look inside the pulsing ring!';
  return pick;
}

function winLevel(game) {
  const timeBonus = Math.max(0, 300 - Math.floor(game.seconds)) * 2;
  game.score += timeBonus;
  game.phase = game.levelIndex >= LEVELS.length - 1 ? 'finished' : 'won';
  game.message = game.phase === 'finished'
    ? 'You spotted every difference in every scene!'
    : 'Scene complete! Every difference found.';
  return timeBonus;
}

export function lastTimeBonus(game) {
  return Math.max(0, 300 - Math.floor(game.seconds)) * 2;
}

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Move the keyboard ring cursor; clamps inside the picture. */
export function moveCursor(game, dx, dy) {
  game.cursor.visible = true;
  game.cursor.x = Math.min(632, Math.max(8, game.cursor.x + dx));
  game.cursor.y = Math.min(472, Math.max(8, game.cursor.y + dy));
}

export function switchCursorPanel(game) {
  game.cursor.visible = true;
  game.cursor.panel = game.cursor.panel === 'left' ? 'right' : 'left';
}
