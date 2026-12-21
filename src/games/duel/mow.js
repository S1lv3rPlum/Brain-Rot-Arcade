// Mow Town live: two kids mow the same lawn. The host's device keeps the real
// lawn (what's cut, the dog, the gnomes); each mower drives on its own device
// and sends where it is. The lawn is shared as a short run-length string.
import { newJob, step, progress, grade, FINISH_AT } from '../mow-town/engine.js';
import { LAWNS, shopFromSave, shopToSave, mowerStats } from '../mow-town/shop.js';
import { updateKid } from '../../lib/api.js';

export const COUNTDOWN = 3;
const SEND_EVERY = 200;
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

// ---------------- the lawn as text ----------------
// t tall, a-d mowed (which way), f flowers, x mowed flowers, o no grass; runs as "a37"
export function encodeLawn(g) {
  let out = ''; let prev = ''; let n = 0;
  const flush = () => { if (n) out += n > 1 ? `${prev}${n}` : prev; };
  for (let k = 0; k < g.h.length; k++) {
    const kind = g.kind[k];
    const c = kind === 1 ? 'f' : kind === 2 ? 'x' : kind === 3 ? 'o' : g.h[k] ? 't' : 'abcd'[g.dir[k]];
    if (c === prev) n += 1; else { flush(); prev = c; n = 1; }
  }
  flush();
  return out;
}
// Put the host's mowing onto a lawn. Never un-mows anything.
export function mergeLawn(g, text) {
  if (typeof text !== 'string') return 0;
  let k = 0; let changed = 0;
  const re = /([a-dftxo])(\d*)/g;
  let mt;
  while ((mt = re.exec(text)) && k < g.h.length) {
    const c = mt[1]; const n = Math.min(g.h.length - k, Number(mt[2]) || 1);
    for (let i = 0; i < n; i++, k++) {
      if (c === 'x' && g.kind[k] === 1) { g.kind[k] = 2; changed += 1; } else if ('abcd'.includes(c) && g.h[k] && g.kind[k] === 0) {
        g.h[k] = 0; g.dir[k] = 'abcd'.indexOf(c); g.cut += 1; changed += 1;
      }
    }
  }
  if (changed) g.dirty = true;
  return changed;
}

// a kid's mower, checked
export function cleanLook(l = {}) {
  const shop = shopFromSave({ owned: [`mower:${l.mower}`, `pattern:${l.pattern}`, `hat:${l.hat}`], mower: l.mower, pattern: l.pattern, hat: l.hat, color: l.color, levels: l.levels }, Date.now());
  return { mower: shop.mower, color: shop.color, pattern: shop.pattern, hat: shop.hat, levels: shop.levels };
}
const statsFor = (look) => mowerStats({ mower: look.mower, levels: look.levels || {} });

const live = new Map();
export const liveGame = (key) => live.get(key) || null;
export const lawnFor = (mode) => LAWNS.find((l) => l.id === mode) || LAWNS[0];

function snapshot(run, base) {
  const { g } = run;
  const gr = grade(g);
  return {
    ...base,
    t: r1(g.t), prog: r2(progress(g)), lawn: encodeLawn(g), looks: run.looks,
    // [x, z, yaw, speed, bag (0..1), hat (0/1)]
    ms: g.mowers.map((m) => [r2(m.x), r2(m.z), r2(m.yaw), r1(m.speed), r2(m.bag / m.st.bag), m.hat ? 1 : 0]),
    dog: g.dog ? [r2(g.dog.x), r2(g.dog.z), r2(g.dog.yaw), g.dog.hat ? Math.max(0, g.mowers.findIndex((m) => m.id === g.dog.hat)) : -1] : null,
    gn: g.gnomes.map((x) => [r2(x.x), r2(x.y || 0), r2(x.z), x.down ? 1 : 0]),
    sp: g.sprinklers.map((x) => r2(x.a)),
    pops: g.pops.slice(-6).map((p) => [p.text, r1(p.x), r1(p.z), r1(p.y), r1(p.t), p.big ? 1 : 0]),
    grade: { stars: gr.stars, coins: gr.coins, neat: r2(gr.neat), flowers: gr.flowers, gnomes: gr.gnomes, progress: r2(gr.progress) },
  };
}

export function start(seats, now, rnd = Math.random, players = []) {
  const lawn = lawnFor(players.find((p) => p?.mode)?.mode);
  const looks = seats.map(() => cleanLook({}));
  const g = newJob(lawn, seats.map((id, i) => ({ id, st: statsFor(looks[i]) })), { rnd });
  for (const m of g.mowers) m.remote = true;
  const key = `${now}`;
  live.set(key, { g, looks, got: seats.map(() => false), last: now, sent: 0, lastLawn: '' });
  return snapshot(live.get(key), { phase: 'countdown', mode: lawn.id, game: key, seats, startAt: now + COUNTDOWN * 1000, at: now });
}

export function hostTick(state, inputs, now) {
  const run = live.get(state.game);
  if (state.phase === 'countdown') {
    if (now < state.startAt) return null;
    if (run) run.last = now;
    return { ...state, phase: 'play', at: now };
  }
  if (state.phase !== 'play') return null;
  if (!run) return { ...state, phase: 'done', at: now };
  const { g } = run;
  const dt = Math.min(0.25, Math.max(0, (now - run.last) / 1000));
  run.last = now;
  let finish = false;
  state.seats.forEach((id, i) => {
    const inp = inputs?.[id];
    if (!inp || inp.game !== state.game) return;
    const m = g.mowers[i];
    if (!run.got[i] && inp.look) {
      run.looks = run.looks.map((l, j) => (j === i ? cleanLook(inp.look) : l));
      m.st = statsFor(run.looks[i]);
      run.got[i] = true;
    }
    if (Number.isFinite(inp.x) && Number.isFinite(inp.z)) {
      // no teleporting
      const d = Math.hypot(inp.x - m.x, inp.z - m.z); const k = d > 4 ? 4 / d : 1;
      m.x += (inp.x - m.x) * k; m.z += (inp.z - m.z) * k;
    }
    m.yaw = Number.isFinite(inp.yaw) ? inp.yaw : m.yaw;
    m.speed = Math.max(0, Math.min(20, Number(inp.speed) || 0));
    if (inp.finish) finish = true;
  });
  step(g, {}, dt);
  g.events = [];
  if (progress(g) >= 0.999 || (finish && progress(g) >= FINISH_AT)) {
    live.delete(state.game);
    return snapshot(run, { ...state, phase: 'done', at: now });
  }
  if (now - run.sent < SEND_EVERY) return null;
  run.sent = now;
  return snapshot(run, { ...state, at: now });
}

// The live database drops empty lists and nulls; put the shape back.
const list = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : v && typeof v === 'object' ? Object.values(v) : []);
export function tidy(s) {
  if (!s) return s;
  const seats = list(s.seats);
  return {
    ...s, seats, looks: seats.map((_, i) => cleanLook(s.looks?.[i])), ms: list(s.ms).map(list), gn: list(s.gn).map(list), sp: list(s.sp), pops: list(s.pops).map(list),
    dog: s.dog ? list(s.dog) : null, lawn: s.lawn || '', prog: s.prog || 0, grade: s.grade || { stars: 0, coins: 0, neat: 0, flowers: 0, gnomes: 0, progress: 0 },
  };
}

export const seatOf = (s, kid) => (s?.seats || []).indexOf(kid) + 1;
export const won = (s) => (s?.grade?.stars || 0) >= 1;
export const tie = () => false;
export const points = (s) => Math.min(2000, Math.max(0, Math.round(s?.grade?.coins || 0)));
export function forfeit(s) { live.delete(s.game); return { ...s, phase: 'done', forfeit: true }; }
export function summary(s) {
  const gr = s?.grade || {};
  return `${lawnFor(s?.mode).name}: ${Math.floor((gr.progress || 0) * 100)}% mowed ${'⭐'.repeat(gr.stars || 0)} · +${gr.coins || 0} 🪙 each`;
}
// coins and stars go home to each kid's Mow Town
export function reward(s, kid, household) {
  if (!kid || s?.forfeit) return;
  const shop = shopFromSave(kid.mow);
  shop.coins += points(s);
  const id = lawnFor(s.mode).id;
  shop.stars = { ...shop.stars, [id]: Math.max(shop.stars[id] || 0, s.grade?.stars || 0) };
  shop.jobs += 1;
  updateKid(household, kid.id, { mow: shopToSave(shop) }).catch(() => {});
}
export const MODES = LAWNS.map((l) => ({ id: l.id, label: `Mow together: ${l.name}`, emoji: l.who }));
