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
// the shared audio context (null until the first tap), for games with music
export const audioCtx = () => ctx;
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
  alarm: () => { beep({ freq: 880, to: 440, dur: 0.25, type: 'square', vol: 0.08 }); setTimeout(() => beep({ freq: 880, to: 440, dur: 0.25, type: 'square', vol: 0.08 }), 300); },
};

// A simple chiptune dance beat at 120 beats a minute, lined up with the
// clock so everyone on the stage hears (and dances to) the same beat.
let beatTimer = null;
const BASS = [110, 110, 165, 147, 110, 110, 196, 165];

export function startBeat() {
  if (beatTimer || !ctx) return;
  let step = Math.floor(Date.now() / 250);
  const tick = () => {
    const now = Date.now();
    while (step * 250 < now + 120) {
      const at = ctx.currentTime + Math.max(0, (step * 250 - now) / 1000);
      if (!muted) {
        if (step % 2 === 0) blip(at, 150, 50, 0.12, 'sine', 0.35); // kick
        if (step % 4 === 2) blip(at, 2400, 1800, 0.04, 'square', 0.04); // snare tick
        blip(at, BASS[Math.floor(step / 2) % BASS.length] * (step % 2 ? 2 : 1), null, 0.1, 'square', 0.05); // bass
      }
      step += 1;
    }
  };
  tick();
  beatTimer = setInterval(tick, 60);
}

export function stopBeat() {
  clearInterval(beatTimer);
  beatTimer = null;
}

function blip(at, freq, to, dur, type, vol) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + dur);
}
