// Who's Sus? (4-8 players). Workers fix silly tasks around the Fanum Fry
// Factory; one secret Sus (two with 7+ players) sneaks around tagging them
// into ghosts. Find a ghost spot and REPORT it, or hit the big button, and
// everyone meets to quick-chat and vote someone out.
//
// The host's device runs hostTick. Each player sends one input object with
// their position and action counters ({ x, y, tag, tagN, report... }); the
// host acts on a counter when it goes up.
export const meta = { min: 4, max: 8, title: "Who's Sus?" };
export const TASKS_EACH = 4;
export const TAG_RANGE = 60;
export const REPORT_RANGE = 70;
export const USE_RANGE = 50;
export const TAG_COOLDOWN = 20000;
export const DISCUSS_MS = 20000;
export const VOTE_MS = 20000;
export const ROLES_MS = 4000;
export const EJECT_MS = 5000;
export const POINTS = { play: 10, task: 2, win: 15, max: 40 };

// The factory: walkable rooms and hallways (x, y, w, h).
export const ROOMS = [
  { name: 'Kitchen', x: 40, y: 60, w: 240, h: 220 },
  { name: 'Sauce Room', x: 520, y: 60, w: 240, h: 220 },
  { name: 'Cafeteria', x: 290, y: 400, w: 220, h: 220 },
  { name: 'Freezer', x: 40, y: 420, w: 180, h: 160 },
  { name: 'Wi-Fi Closet', x: 40, y: 740, w: 240, h: 220 },
  { name: 'Nugget Sorting', x: 520, y: 740, w: 240, h: 220 },
];
export const HALLS = [
  { x: 280, y: 150, w: 240, h: 44 }, { x: 378, y: 194, w: 44, h: 206 },
  { x: 280, y: 830, w: 240, h: 44 }, { x: 378, y: 620, w: 44, h: 210 },
  { x: 138, y: 280, w: 44, h: 140 }, { x: 138, y: 580, w: 44, h: 160 },
  { x: 618, y: 280, w: 44, h: 460 }, { x: 220, y: 488, w: 70, h: 44 }, { x: 510, y: 488, w: 108, h: 44 },
];
export const MAP_W = 800;
export const MAP_H = 1000;
export const AREAS = [...ROOMS, ...HALLS];

export const STATIONS = [
  { id: 'fryer', name: 'Empty the fryer', x: 110, y: 130 },
  { id: 'mop', name: 'Mop the floor', x: 220, y: 230 },
  { id: 'sauce', name: 'Unclog the sauce pipe', x: 700, y: 120 },
  { id: 'stock', name: 'Stock the fridge', x: 590, y: 230 },
  { id: 'freezer', name: 'Defrost the freezer', x: 100, y: 500 },
  { id: 'trash', name: 'Take out the trash', x: 470, y: 590 },
  { id: 'wifi', name: 'Reboot the Wi-Fi', x: 120, y: 820 },
  { id: 'sort', name: 'Sort the nuggets', x: 680, y: 880 },
];
export const BUTTON = { x: 400, y: 510 }; // the big meeting button in the Cafeteria

export const CHAT = [
  'I was in the Kitchen', 'I was in the Sauce Room', 'I was in the Freezer', 'I was in the Wi-Fi Closet',
  'I was in Nugget Sorting', 'I was in the Cafeteria', 'I saw them!', 'Sus!', 'Not me!', 'Where?', 'I was doing tasks', 'Skip vote',
];

export const walkable = (x, y) => AREAS.some((a) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h);
export const roomAt = (x, y) => ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)?.name || 'Hallway';

// Seats around the Cafeteria table (start of game and meetings).
export const seat = (i, n) => {
  const a = (i / n) * Math.PI * 2;
  return { x: Math.round(400 + Math.cos(a) * 80), y: Math.round(510 + Math.sin(a) * 80) };
};

function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function start(players, now = Date.now(), rand = Math.random) {
  const ids = players.map((p) => p.id);
  const susCount = ids.length >= 7 ? 2 : 1;
  const sus = shuffle(ids, rand).slice(0, susCount);
  const tasks = {};
  for (const id of ids) tasks[id] = shuffle(STATIONS.map((s) => s.id), rand).slice(0, TASKS_EACH);
  return {
    game: `sus-${now}`, phase: 'roles', until: now + ROLES_MS,
    in: ids, sus, alive: Object.fromEntries(ids.map((id) => [id, true])),
    tasks, done: Object.fromEntries(ids.map((id) => [id, []])),
    ghosts: [], // ghost spots: { id, x, y }
    spawn: Object.fromEntries(ids.map((id, i) => [id, seat(i, ids.length)])),
    meeting: 0, chat: [], votes: {}, by: null, ejected: null,
    cooldown: Object.fromEntries(sus.map((id) => [id, now + 10000])),
    buttonUsed: {}, seen: {}, winners: null, winSide: null,
  };
}

const input = (inputs, id, game) => (inputs?.[id]?.game === game ? inputs[id] : null);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Has this player's counter for an action gone up since the host last looked?
function fresh(state, seen, id, inp, key) {
  const n = inp?.[`${key}N`] || 0;
  const last = state.seen?.[id]?.[key] || 0;
  if (n <= last) return false;
  seen[id] = { ...(seen[id] || {}), [key]: n };
  return true;
}

const workers = (s) => s.in.filter((id) => !s.sus.includes(id));
export const taskTotal = (s) => workers(s).length * TASKS_EACH;
export const tasksDone = (s) => workers(s).reduce((n, id) => n + (s.done[id] || []).length, 0);

function checkWin(s) {
  const aliveSus = s.sus.filter((id) => s.alive[id]).length;
  const aliveWorkers = workers(s).filter((id) => s.alive[id]).length;
  if (aliveSus === 0) return { ...s, phase: 'done', winSide: 'workers', winners: workers(s) };
  if (tasksDone(s) >= taskTotal(s)) return { ...s, phase: 'done', winSide: 'workers', winners: workers(s) };
  if (aliveSus >= aliveWorkers) return { ...s, phase: 'done', winSide: 'sus', winners: s.sus };
  return s;
}

function startMeeting(s, by, now, reason) {
  // bodies are cleared at every meeting
  return { ...s, phase: 'discuss', until: now + DISCUSS_MS, meeting: s.meeting + 1, by, reason, chat: [], votes: {}, ghosts: s.ghosts.map((g) => ({ ...g, found: true })) };
}

export function hostTick(state, inputs, now = Date.now()) {
  if (state.phase === 'done') return null;
  const seen = { ...(state.seen || {}) };
  let s = state;
  let changed = false;
  const pos = (id) => {
    const i = input(inputs, id, s.game);
    return i && Number.isFinite(i.x) ? { x: i.x, y: i.y } : s.spawn[id];
  };

  if (s.phase === 'roles') {
    return now >= s.until ? { ...s, phase: 'play' } : null;
  }

  if (s.phase === 'play') {
    for (const id of s.in) {
      const inp = input(inputs, id, s.game);
      if (!inp) continue;
      // finished tasks (anyone, ghosts too)
      const finished = (inp.tasksDone || []).filter((t) => s.tasks[id]?.includes(t) && !(s.done[id] || []).includes(t));
      if (finished.length) { s = { ...s, done: { ...s.done, [id]: [...(s.done[id] || []), ...finished] } }; changed = true; }
      if (!s.alive[id]) continue;
      // Sus tags someone close by
      if (fresh(s, seen, id, inp, 'tag') && s.sus.includes(id) && now >= (s.cooldown[id] || 0)) {
        const target = inp.tag;
        if (s.alive[target] && !s.sus.includes(target) && dist(pos(id), pos(target)) <= TAG_RANGE + 10) {
          const p = pos(target);
          s = { ...s, alive: { ...s.alive, [target]: false }, ghosts: [...s.ghosts, { id: target, x: p.x, y: p.y }], cooldown: { ...s.cooldown, [id]: now + TAG_COOLDOWN } };
          changed = true;
        }
      }
      // report a ghost spot, or press the big button (once per game)
      if (fresh(s, seen, id, inp, 'report')) {
        const spot = s.ghosts.find((g) => !g.found && dist(pos(id), g) <= REPORT_RANGE + 10);
        if (spot) { s = startMeeting({ ...s, ghosts: s.ghosts.map((g) => (g === spot ? { ...g, found: true } : g)) }, id, now, 'report'); changed = true; break; }
      }
      if (fresh(s, seen, id, inp, 'call') && !s.buttonUsed[id] && dist(pos(id), BUTTON) <= USE_RANGE + 20) {
        s = startMeeting({ ...s, buttonUsed: { ...s.buttonUsed, [id]: true } }, id, now, 'button');
        changed = true;
        break;
      }
    }
    if (s.phase === 'play') {
      const w = checkWin(s);
      if (w !== s) return { ...w, seen };
    }
    return changed || JSON.stringify(seen) !== JSON.stringify(state.seen || {}) ? { ...s, seen } : null;
  }

  if (s.phase === 'discuss' || s.phase === 'vote') {
    for (const id of s.in) {
      const inp = input(inputs, id, s.game);
      if (!inp || !s.alive[id]) continue;
      if (fresh(s, seen, id, inp, 'chat') && Number.isInteger(inp.chat) && CHAT[inp.chat]) {
        s = { ...s, chat: [...s.chat, { id, msg: inp.chat }].slice(-12) };
        changed = true;
      }
      if (s.phase === 'vote' && fresh(s, seen, id, inp, 'vote') && (inp.vote === 'skip' || s.alive[inp.vote])) {
        s = { ...s, votes: { ...s.votes, [id]: inp.vote } };
        changed = true;
      }
    }
    const voters = s.in.filter((id) => s.alive[id]);
    if (s.phase === 'discuss' && now >= s.until) return { ...s, seen, phase: 'vote', until: now + VOTE_MS };
    if (s.phase === 'vote' && (now >= s.until || voters.every((id) => s.votes[id]))) {
      // most votes wins; a tie or skip means nobody is voted out
      const tally = {};
      for (const v of Object.values(s.votes)) tally[v] = (tally[v] || 0) + 1;
      const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
      let out = null;
      if (sorted.length && sorted[0][0] !== 'skip' && (sorted.length === 1 || sorted[0][1] > sorted[1][1])) out = sorted[0][0];
      const next = { ...s, seen, phase: 'eject', until: now + EJECT_MS, ejected: out ? { id: out, wasSus: s.sus.includes(out) } : { id: null } };
      if (out) next.alive = { ...s.alive, [out]: false };
      return next;
    }
    return changed ? { ...s, seen } : null;
  }

  if (s.phase === 'eject') {
    if (now < s.until) return null;
    const w = checkWin(s);
    if (w.phase === 'done') return w;
    // back to work: everyone restarts at the table, Sus cooldowns reset
    const alive = s.in.filter((id) => s.alive[id]);
    const spawn = { ...s.spawn };
    s.in.forEach((id, i) => { spawn[id] = seat(i, s.in.length); });
    return { ...s, phase: 'play', spawn, ejected: null, cooldown: Object.fromEntries(s.sus.map((id) => [id, now + 12000])), round: (s.round || 0) + 1, aliveCount: alive.length };
  }
  return null;
}

export function points(state, meId) {
  if (!state.in.includes(meId)) return 0;
  const tasks = (state.done[meId] || []).length;
  const won = state.winners?.includes(meId);
  return Math.min(POINTS.max, POINTS.play + tasks * POINTS.task + (won ? POINTS.win : 0));
}
