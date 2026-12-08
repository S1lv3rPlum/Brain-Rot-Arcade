// Who's online, waves, and invites (Realtime Database).
//   online/{kid}            = { household, where, t }   where: see whereText()
//   pings/{toHousehold}/{toKid}/{id} = { from, fromHh, kind, emoji?, game?, t }
// Only preset emojis and game ids travel; there's no free text anywhere.
import { ref, set, onValue, onDisconnect, remove, push } from 'firebase/database';
import { DEMO, rtdb } from './firebase.js';
import { load, save } from './storage.js';
import { gameById } from '../config/games.js';
import { decadeSlices } from '../world/layout.js';

export const WAVES = ['👋', '😄', '🔥', '❤️', '🎉', '😂'];
export const PING_TTL = 2 * 60 * 1000; // invites older than this are ignored
export const ONLINE_STALE = 3 * 60 * 1000;
export const WAVE_GAP = 4000;
export const INVITE_GAP = 20000;

const DEMO_HH = 'demo-household';

// "where" strings: 'world:<decadeId>' | 'game:<gameId>' | 'house:<ownerId>' | 'shop:<shopId>'
export function whereText(where, names = {}) {
  const [kind, id] = String(where || '').split(':');
  if (kind === 'game') return `playing ${gameById(id)?.name || 'a game'}`;
  if (kind === 'house') return `at ${names[id] ? `${names[id]}'s` : 'a'} house`;
  if (kind === 'shop') return 'shopping';
  if (kind === 'world') {
    const d = decadeSlices().find((s) => String(s.id) === id);
    return d ? `in the ${d.name}` : 'in the plaza';
  }
  return 'around';
}

// Which decade slice a world spot is in (or '' for the plaza).
export function decadeAt(x, z) {
  if (Math.hypot(x, z) < 25) return '';
  const T = Math.PI * 2;
  const a = Math.atan2(x, -z);
  const s = decadeSlices().find((d) => (((a - d.start) % T) + T) % T < d.end - d.start);
  return s ? String(s.id) : '';
}

export function setOnline(kidId, household, where) {
  if (DEMO || !rtdb) return () => {};
  const r = ref(rtdb, `online/${kidId}`);
  const write = () => set(r, { household, where: String(where).slice(0, 60), t: Date.now() }).catch(() => {});
  onDisconnect(r).remove();
  write();
  const beat = setInterval(write, 60000);
  return () => { clearInterval(beat); remove(r).catch(() => {}); };
}

// The demo has no server: everyone else on this device shows as online in the plaza.
export function watchOnline(myId, cb) {
  if (DEMO || !rtdb) {
    const send = () => {
      const out = {};
      for (const k of load('bra.demoKids', [])) if (k.id !== myId) out[k.id] = { household: DEMO_HH, where: 'world:', t: Date.now() };
      cb(out);
    };
    send();
    const t = setInterval(send, 3000);
    return () => clearInterval(t);
  }
  return onValue(ref(rtdb, 'online'), (s) => cb(s.val() || {}), () => cb({}));
}

export function sendPing(toKid, toHh, fromKid, fromHh, ping) {
  const body = { from: fromKid, fromHh, kind: ping.kind, t: Date.now() };
  if (ping.kind === 'wave') body.emoji = ping.emoji;
  if (ping.kind === 'invite') { body.game = ping.game || ''; if (ping.room) body.room = ping.room; }
  if (DEMO || !rtdb) {
    const all = load('bra.demoPings', {});
    all[toKid] = [...(all[toKid] || []), { id: `${Date.now()}${Math.random()}`, ...body }].slice(-20);
    save('bra.demoPings', all);
    return Promise.resolve();
  }
  return set(push(ref(rtdb, `pings/${toHh}/${toKid}`)), body);
}

export function watchPings(kidId, household, cb) {
  if (DEMO || !rtdb) {
    const send = () => cb(load('bra.demoPings', {})[kidId] || []);
    send();
    const t = setInterval(send, 1000);
    return () => clearInterval(t);
  }
  return onValue(ref(rtdb, `pings/${household}/${kidId}`), (s) => {
    const v = s.val() || {};
    cb(Object.entries(v).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.t - b.t));
  }, () => cb([]));
}

export function clearPing(kidId, household, id) {
  if (DEMO || !rtdb) {
    const all = load('bra.demoPings', {});
    all[kidId] = (all[kidId] || []).filter((p) => p.id !== id);
    save('bra.demoPings', all);
    return;
  }
  remove(ref(rtdb, `pings/${household}/${kidId}/${id}`)).catch(() => {});
}

// Which pings to show: fresh ones from people you haven't hidden.
export function livePings(pings, hidden = [], now = Date.now()) {
  const h = new Set(hidden);
  return pings.filter((p) => !h.has(p.from) && now - p.t < PING_TTL && (p.kind === 'wave' ? WAVES[p.emoji] : p.kind === 'invite'));
}

// Simple cooldowns so nobody spams a friend.
export function makeLimiter() {
  const last = {};
  return (toKid, kind, now = Date.now()) => {
    const k = `${toKid}:${kind}`;
    const gap = kind === 'wave' ? WAVE_GAP : INVITE_GAP;
    if (k in last && now - last[k] < gap) return Math.ceil((gap - (now - last[k])) / 1000);
    last[k] = now;
    return 0;
  };
}
