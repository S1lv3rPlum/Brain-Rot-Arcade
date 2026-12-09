// Multiplayer game rooms. One room per game (rooms/<gameId>) in the Realtime
// Database. The first player to join is the host: the host's device runs the
// game and writes `state`; everyone else sends `inputs`. In demo mode rooms
// live in localStorage, so two browser tabs can play each other.
import { ref, onValue, set, remove, onDisconnect } from 'firebase/database';
import { DEMO, rtdb } from './firebase.js';

// The host is whoever joined first (ties broken by id), so every device agrees.
export function hostOf(room) {
  const players = Object.entries(room?.players || {});
  if (!players.length) return null;
  players.sort(([a, pa], [b, pb]) => (pa.joinedAt - pb.joinedAt) || a.localeCompare(b));
  return players[0][0];
}

export const playerList = (room) => Object.entries(room?.players || {})
  .map(([id, p]) => ({ id, ...p }))
  .sort((a, b) => (a.joinedAt - b.joinedAt) || a.id.localeCompare(b.id));

function demoRoom(gameId) {
  const key = `bra.room.${gameId}`;
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const listeners = new Set();
  const write = (fn) => {
    const room = read();
    fn(room);
    localStorage.setItem(key, JSON.stringify(room));
    listeners.forEach((cb) => cb(room));
  };
  const onStorage = (e) => { if (e.key === key) listeners.forEach((cb) => cb(read())); };
  window.addEventListener('storage', onStorage);
  return { read, write, listeners, stop: () => window.removeEventListener('storage', onStorage) };
}

// me = { id, name, color, household }. Returns controls for this room.
export function joinRoom(gameId, me, onRoom) {
  const player = { name: me.name, color: me.color, household: me.household, look: me.look || null, outfit: me.outfit || null, lv: me.lv ?? null, mode: me.mode || null, joinedAt: Date.now() };
  let seq = 0;

  if (DEMO || !rtdb) {
    const d = demoRoom(gameId);
    d.listeners.add(onRoom);
    d.write((r) => { r.players = { ...(r.players || {}), [me.id]: player }; });
    const leave = () => d.write((r) => {
      if (r.players) delete r.players[me.id];
      if (r.inputs) delete r.inputs[me.id];
      if (!r.players || !Object.keys(r.players).length) { delete r.state; delete r.inputs; }
    });
    window.addEventListener('beforeunload', leave);
    return {
      setState: (state) => d.write((r) => { r.state = state; }),
      sendInput: (input) => d.write((r) => { r.inputs = { ...(r.inputs || {}), [me.id]: { ...input, seq: ++seq, t: Date.now() } }; }),
      clearInputs: () => d.write((r) => { delete r.inputs; }),
      leave: () => { window.removeEventListener('beforeunload', leave); leave(); d.listeners.delete(onRoom); d.stop(); },
    };
  }

  const roomRef = ref(rtdb, `rooms/${gameId}`);
  const meRef = ref(rtdb, `rooms/${gameId}/players/${me.id}`);
  const inputRef = ref(rtdb, `rooms/${gameId}/inputs/${me.id}`);
  set(meRef, player);
  onDisconnect(meRef).remove();
  onDisconnect(inputRef).remove();
  const stop = onValue(roomRef, (s) => onRoom(s.val() || {}));
  return {
    setState: (state) => set(ref(rtdb, `rooms/${gameId}/state`), state),
    sendInput: (input) => set(inputRef, { ...input, seq: ++seq, t: Date.now() }),
    clearInputs: () => remove(ref(rtdb, `rooms/${gameId}/inputs`)),
    leave: () => {
      stop();
      remove(meRef);
      remove(inputRef);
    },
  };
}

// Clear a whole room (used by live 1-vs-1 matches when the last kid leaves).
export function removeRoom(roomId) {
  if (DEMO || !rtdb) { localStorage.removeItem(`bra.room.${roomId}`); return; }
  remove(ref(rtdb, `rooms/${roomId}`)).catch(() => {});
}

export const newRoomId = () => `duel-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
