// Tiny WebAudio sound effects, synthesized live — no audio files, no network.

let ctx = null;
let enabled = true;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensureContext();
  if (!ac || !enabled) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ac.currentTime + start;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

/** Bright two-note chime when a difference is found. */
export function playFound(combo = 0) {
  const base = 660 + Math.min(combo, 6) * 40;
  tone(base, 0, 0.18, 'sine', 0.14);
  tone(base * 1.335, 0.07, 0.24, 'sine', 0.12);
}

/** Low buzz for a wrong click. */
export function playMiss() {
  tone(180, 0, 0.16, 'square', 0.06);
  tone(140, 0.02, 0.18, 'square', 0.05);
}

/** Soft sparkle when a hint is used. */
export function playHint() {
  tone(880, 0, 0.12, 'triangle', 0.1);
  tone(1174, 0.06, 0.16, 'triangle', 0.08);
}

/** Little fanfare when a scene is completed. */
export function playWin() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((n, i) => tone(n, i * 0.11, 0.3, 'triangle', 0.13));
  tone(1318, 0.46, 0.45, 'sine', 0.1);
}

/** Neutral click for buttons. */
export function playClick() {
  tone(520, 0, 0.07, 'triangle', 0.07);
}
