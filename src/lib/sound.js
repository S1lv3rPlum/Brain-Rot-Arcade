// Tiny synth sound effects (no audio files needed). Browsers need a tap first.
let ctx = null;
let muted = false;

export function unlockAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null;
  }
}

export const setMuted = (m) => { muted = m; };
export const isMuted = () => muted;

export function beep({ freq = 440, to = null, dur = 0.12, type = 'square', vol = 0.15 } = {}) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (to) o.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur);
}

export const sfx = {
  flap: () => beep({ freq: 520, to: 880, dur: 0.1 }),
  point: () => beep({ freq: 880, to: 1320, dur: 0.12, type: 'triangle' }),
  bonk: () => beep({ freq: 200, to: 60, dur: 0.35, type: 'sawtooth' }),
  tap: () => beep({ freq: 660, dur: 0.05, type: 'triangle', vol: 0.1 }),
  win: () => { beep({ freq: 660, dur: 0.1 }); setTimeout(() => beep({ freq: 990, dur: 0.18 }), 110); },
};
