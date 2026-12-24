// The island song: every monster kind plays its own part over the same
// 4-bar loop (C, Am, F, G) at 100 beats a minute, so it always fits
// together. All sounds are made with the Web Audio API (no files).
import { audioCtx, isMuted } from '../../lib/sound.js';

export const BPM = 100;
export const STEP = 60 / BPM / 4; // a 16th note, in seconds
export const BAR = 16;
export const LOOP = BAR * 4;
const CHORDS = [
  { root: 48, q: [0, 4, 7] }, // C
  { root: 45, q: [0, 3, 7] }, // Am
  { root: 41, q: [0, 4, 7] }, // F
  { root: 43, q: [0, 4, 7] }, // G
];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
// tone 0..2 = chord tones, 3 = root an octave up, 4 = third up...
function noteOf(bar, tone, oct) {
  const c = CHORDS[bar % 4];
  const t = ((tone % 3) + 3) % 3;
  return c.root + c.q[t] + 12 * (oct + Math.floor(tone / 3));
}

// [step, tone, octave, length in steps]; drums use [step, drum]
export const PARTS = {
  drums: { inst: 'kit', notes: [[0, 'kick'], [4, 'snare'], [8, 'kick'], [10, 'kick'], [12, 'snare']] },
  bass: { inst: 'bass', notes: [[0, 0, -1, 3], [6, 0, -1, 2], [8, 2, -2, 3], [14, 3, -2, 2]] },
  pluck: { inst: 'pluck', notes: [0, 2, 4, 6, 8, 10, 12, 14].map((s, i) => [s, [0, 1, 2, 1][i % 4], 1, 1]) },
  bell: { inst: 'bell', notes: [[0, 2, 2, 2], [6, 1, 2, 2], [10, 0, 2, 3]] },
  dum: { inst: 'dum', notes: [[0, 0, 0, 4], [10, 0, 0, 3]] },
  shaker: { inst: 'hat', notes: [2, 6, 10, 14].map((s) => [s, 'hat']) },
  clap: { inst: 'kit', notes: [[4, 'clap'], [12, 'clap'], [15, 'clapSoft']] },
  lead: { inst: 'lead', notes: [[0, 2, 1, 2], [3, 1, 1, 1], [4, 0, 1, 2], [8, 1, 1, 3], [12, 2, 1, 2], [14, 3, 1, 2]] },
  boom: { inst: 'boom', notes: [[0, 0, -1, 6], [11, 0, -1, 4]] },
  pad: { inst: 'pad', notes: [[0, 0, 1, 16], [0, 1, 1, 16], [0, 2, 1, 16]] },
  ooh: { inst: 'ooh', notes: [[0, 1, 2, 7], [8, 2, 2, 7]] },
  block: { inst: 'block', notes: [3, 7, 11, 14].map((s) => [s, 'block']) },
  flute: { inst: 'flute', notes: [[2, 0, 2, 3], [6, 2, 1, 3], [10, 1, 2, 3], [14, 2, 2, 2]] },
  marimba: { inst: 'marimba', notes: [[0, 0, 1, 1], [3, 1, 1, 1], [6, 2, 1, 1], [8, 3, 1, 1], [11, 2, 1, 1], [14, 1, 1, 1]] },
  tamb: { inst: 'hat', notes: [[4, 'tamb'], [12, 'tamb'], [14, 'tamb']] },
  choir: { inst: 'choir', notes: [0, 6, 12].flatMap((s) => [[s, 0, 1, 2], [s, 1, 1, 2], [s, 2, 1, 2]]) },
  arp: { inst: 'bell', notes: Array.from({ length: 16 }, (_, s) => [s, [0, 1, 2, 3][s % 4], 2, 1]).filter((_, i) => i % 2 === 0 || i > 8) },
  brass: { inst: 'brass', notes: [4, 7, 12].flatMap((s) => [[s, 0, 1, 2], [s, 2, 1, 2]]) },
  harp: { inst: 'pluck', notes: [0, 1, 2, 3, 4, 5].map((s) => [s, s, 1, 2]) },
  slap: { inst: 'slap', notes: [[0, 0, -1, 1], [3, 3, -1, 1], [5, 0, -1, 1], [8, 2, -1, 1], [10, 3, -1, 1], [13, 0, -1, 1]] },
};

// Steps (within a bar) where a part plays, for bouncing monsters in time.
export const partSteps = (part) => [...new Set((PARTS[part]?.notes || []).map((n) => n[0]))].sort((a, b) => a - b);

let noise = null;
function noiseBuf(ctx) {
  if (noise) return noise;
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

function env(ctx, g, at, a, peak, dur, rel = 0.08) {
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + a);
  g.gain.setValueAtTime(peak, at + Math.max(a, dur - rel));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur + rel);
}
function osc(ctx, out, type, f, at, dur, vol, { a = 0.005, rel = 0.08, to = null, vib = 0, filter = null } = {}) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  if (vib) {
    const l = ctx.createOscillator(); const lg = ctx.createGain();
    l.frequency.value = 5.5; lg.gain.value = f * vib;
    l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + dur + rel + 0.05);
  }
  env(ctx, g, at, a, vol, dur, rel);
  let node = o;
  if (filter) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filter; fl.Q.value = 2; node = o.connect(fl); }
  node.connect(g).connect(out);
  o.start(at); o.stop(at + dur + rel + 0.05);
}
function hiss(ctx, out, at, dur, vol, freq, type = 'highpass') {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx);
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain(); env(ctx, g, at, 0.002, vol, dur, 0.03);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + dur + 0.1);
}

function play(ctx, out, inst, n, bar, at, vol) {
  const len = (n[3] || 1) * STEP;
  const f = typeof n[1] === 'number' ? hz(noteOf(bar, n[1], n[2])) : 0;
  switch (inst) {
    case 'kit':
      if (n[1] === 'kick') osc(ctx, out, 'sine', 150, at, 0.18, 0.9 * vol, { to: 45 });
      else if (n[1] === 'snare') { hiss(ctx, out, at, 0.12, 0.35 * vol, 1500); osc(ctx, out, 'triangle', 220, at, 0.08, 0.25 * vol, { to: 120 }); }
      else if (n[1] === 'clap') { [0, 0.012, 0.024].forEach((d) => hiss(ctx, out, at + d, 0.05, 0.3 * vol, 1100, 'bandpass')); }
      else hiss(ctx, out, at, 0.04, 0.12 * vol, 1200, 'bandpass');
      break;
    case 'hat':
      if (n[1] === 'tamb') { hiss(ctx, out, at, 0.08, 0.2 * vol, 7000); hiss(ctx, out, at + 0.03, 0.05, 0.12 * vol, 9000); }
      else hiss(ctx, out, at, 0.04, 0.12 * vol, 8000);
      break;
    case 'block': osc(ctx, out, 'sine', 1250, at, 0.05, 0.3 * vol, { rel: 0.03 }); break;
    case 'bass': osc(ctx, out, 'triangle', f, at, len, 0.45 * vol, { filter: 600 }); break;
    case 'boom': osc(ctx, out, 'sine', f * 2, at, len, 0.6 * vol, { to: f, rel: 0.2 }); break;
    case 'slap': osc(ctx, out, 'square', f, at, len * 0.8, 0.18 * vol, { filter: 900, rel: 0.04 }); break;
    case 'dum': osc(ctx, out, 'sine', f, at, len, 0.4 * vol, { a: 0.02, to: f * 0.92, vib: 0.01 }); break;
    case 'pluck': osc(ctx, out, 'square', f, at, 0.08, 0.1 * vol, { filter: 2400, rel: 0.18 }); break;
    case 'marimba': osc(ctx, out, 'sine', f, at, 0.05, 0.3 * vol, { rel: 0.25 }); osc(ctx, out, 'sine', f * 4, at, 0.02, 0.05 * vol, { rel: 0.06 }); break;
    case 'bell': osc(ctx, out, 'sine', f, at, 0.04, 0.2 * vol, { rel: 0.5 }); osc(ctx, out, 'sine', f * 2.76, at, 0.02, 0.05 * vol, { rel: 0.25 }); break;
    case 'lead': osc(ctx, out, 'square', f, at, len, 0.08 * vol, { filter: 3000, vib: 0.006 }); break;
    case 'flute': osc(ctx, out, 'triangle', f, at, len, 0.18 * vol, { a: 0.04, vib: 0.008 }); break;
    case 'pad': osc(ctx, out, 'sine', f, at, len, 0.07 * vol, { a: 0.4, rel: 0.4 }); break;
    case 'ooh': osc(ctx, out, 'sawtooth', f, at, len, 0.07 * vol, { a: 0.12, rel: 0.3, filter: 900, vib: 0.012 }); break;
    case 'choir': osc(ctx, out, 'sawtooth', f, at, len, 0.05 * vol, { a: 0.03, rel: 0.2, filter: 1400, vib: 0.01 }); break;
    case 'brass': osc(ctx, out, 'sawtooth', f, at, len, 0.08 * vol, { a: 0.02, filter: 1800 }); break;
    default: break;
  }
}

// ---------- the transport ----------
let timer = null;
let t0 = 0;
let nextStep = 0;
let master = null;
let getParts = () => [];
let onStep = null;

// parts(): [{ part, vol }] playing right now (read every step, so adding a
// monster joins in on the next note)
export function startSong(parts, stepCb) {
  const ctx = audioCtx();
  getParts = parts;
  onStep = stepCb || null;
  if (!ctx || timer) return !!timer;
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  t0 = ctx.currentTime + 0.1;
  nextStep = 0;
  timer = setInterval(() => {
    const now = ctx.currentTime;
    master.gain.value = isMuted() ? 0 : 0.8;
    while (t0 + nextStep * STEP < now + 0.15) {
      const at = t0 + nextStep * STEP;
      const inBar = nextStep % BAR; const bar = Math.floor(nextStep / BAR) % 4;
      for (const { part, vol } of getParts()) {
        const p = PARTS[part];
        if (!p) continue;
        for (const n of p.notes) if (n[0] === inBar) play(ctx, master, p.inst, n, bar, at, vol);
      }
      onStep?.(nextStep, at);
      nextStep += 1;
    }
  }, 25);
  return true;
}
export function stopSong() {
  clearInterval(timer); timer = null;
  if (master) { const m = master; m.gain.setTargetAtTime(0, audioCtx().currentTime, 0.05); setTimeout(() => m.disconnect(), 400); }
  master = null;
}
// where the song is, in steps (float). null when it isn't playing.
export function songPos() {
  const ctx = audioCtx();
  if (!timer || !ctx) return null;
  return (ctx.currentTime - t0) / STEP;
}
export const playing = () => !!timer;
