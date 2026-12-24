// Friends liking each other's Monster Melody Island (Realtime Database).
//   islandLikes/{toHousehold}/{toKid}/{id} = { from, fromHh, t }
// It waits there until the island's owner opens their island.
import { ref, set, onValue, remove, push } from 'firebase/database';
import { DEMO, rtdb } from './firebase.js';
import { load, save } from './storage.js';

const KEY = 'bra.demoIslandLikes';

export function sendLike(toKid, toHh, fromKid, fromHh) {
  const body = { from: fromKid, fromHh, t: Date.now() };
  if (DEMO || !rtdb) {
    const all = load(KEY, {});
    all[toKid] = [...(all[toKid] || []), { id: `${Date.now()}${Math.random()}`, ...body }].slice(-50);
    save(KEY, all);
    return Promise.resolve();
  }
  return set(push(ref(rtdb, `islandLikes/${toHh}/${toKid}`)), body);
}

export function watchLikes(kidId, household, cb) {
  if (DEMO || !rtdb) {
    const send = () => cb(load(KEY, {})[kidId] || []);
    send();
    const t = setInterval(send, 1000);
    return () => clearInterval(t);
  }
  return onValue(ref(rtdb, `islandLikes/${household}/${kidId}`), (s) => {
    const v = s.val() || {};
    cb(Object.entries(v).map(([id, w]) => ({ id, ...w })).sort((a, b) => a.t - b.t));
  }, () => cb([]));
}

export function clearLike(kidId, household, id) {
  if (DEMO || !rtdb) {
    const all = load(KEY, {});
    all[kidId] = (all[kidId] || []).filter((w) => w.id !== id);
    save(KEY, all);
    return;
  }
  remove(ref(rtdb, `islandLikes/${household}/${kidId}/${id}`)).catch(() => {});
}
