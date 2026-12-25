// One data layer for the whole app. Each function works against Firebase,
// or against this device only when running in demo mode.
import {
  signInAnonymously, onIdTokenChanged, sendSignInLinkToEmail,
  isSignInWithEmailLink, signInWithEmailLink, signOut,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, onSnapshot, query, where,
  orderBy, limit, getDocs, serverTimestamp, addDoc, getCountFromServer,
} from 'firebase/firestore';
import { ref, set, onValue, onDisconnect, remove } from 'firebase/database';
import { httpsCallable } from 'firebase/functions';
import { DEMO, auth, db, rtdb, fns } from './firebase.js';
import { load, save } from './storage.js';
import { DEFAULT_CHARACTER, DEFAULT_SLANG, DEFAULT_QUICK_CHAT, STARTER_TICKETS, PARTY_REWARD, KID_PARTY, kidPartyBlock, auraLevel } from '../config/catalog.js';
import { gameById, ticketsForScore, boardKind } from '../config/games.js';
import { periodKeys, weekKey, weekendKey, dayKey } from './periods.js';
import { activeEvents, eventGain, eventContext, PRIZE_TICKETS, OWNED_PRIZE_TICKETS, TEAM_BONUS } from '../config/events.js';
import { itemById, setById, checkBuy, setPrice, completedSets } from '../config/items.js';
import { finishQuest, questById } from '../config/quests.js';
import { homeItem, checkHomeBuy, statueRoom, statueLevel } from '../config/home.js';
import { checkSuggestion, SUGGESTIONS_PER_DAY, MAIL_KEEP } from '../config/suggestions.js';
import { stuffItem, checkStuffBuy, cleanGear, petsOwned, petLookOf, petLevel, buddyBonus } from '../config/stuff.js';
import { activeHoliday, huntKey, HUNT_COUNT, HUNT_REWARD } from '../config/holidays.js';
import { checkNickname } from './slang.js';

const call = (name, data) => httpsCallable(fns, name)(data).then((r) => r.data);

// ---------- Demo mode (this device only) ----------
const DEMO_HH = 'demo-household';
const demoKids = () => load('bra.demoKids', [
  { id: 'demo-kid', nickname: 'Nugget Kid', character: DEFAULT_CHARACTER, tickets: STARTER_TICKETS, lifetimeTickets: 0, beta: true, trophies: [], quests: [] },
]);
const saveDemoKids = (kids) => save('bra.demoKids', kids);
// Demo version of the server's starter-quest bookkeeping.
function demoQuest(kidId, questId) {
  const me = demoKids().find((k) => k.id === kidId);
  const q = me && finishQuest(me.quests, questId);
  if (!q) return { tickets: 0 };
  saveDemoKids(demoKids().map((k) => (k.id === kidId ? {
    ...k, quests: q.quests, tickets: (k.tickets || 0) + q.tickets, lifetimeTickets: (k.lifetimeTickets || 0) + q.tickets,
    trophies: q.trophy ? [...new Set([...(k.trophies || []), q.trophy])] : (k.trophies || []),
  } : k)));
  return { tickets: q.tickets, trophy: q.trophy };
}

// ---------- Device session ----------
// Calls back with { uid, household, isParent, isAdmin } whenever sign-in changes.
export function watchSession(cb) {
  if (DEMO) {
    cb({ uid: 'demo', household: DEMO_HH, isParent: true, isAdmin: true, email: 'demo@example.com' });
    return () => {};
  }
  return onIdTokenChanged(auth, async (user) => {
    if (!user) return cb(null);
    const t = await user.getIdTokenResult();
    cb({
      uid: user.uid,
      email: user.email,
      household: t.claims.household || null,
      isParent: !!t.claims.parent,
      isAdmin: !!t.claims.admin,
    });
  });
}

export async function refreshClaims() {
  if (DEMO || !auth.currentUser) return;
  await auth.currentUser.getIdToken(true);
}

export async function startDeviceSession() {
  if (DEMO || auth.currentUser) return;
  await signInAnonymously(auth);
}

// Kid device: make a 4-digit code and wait for a parent to approve it.
export async function createPairingCode(onApproved) {
  if (DEMO) return { code: '0000', stop: () => {} };
  for (let tries = 0; tries < 8; tries++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    try {
      await setDoc(doc(db, 'pairing', code), { deviceUid: auth.currentUser.uid, status: 'waiting', createdAt: serverTimestamp() });
      const stop = onSnapshot(doc(db, 'pairing', code), async (s) => {
        if (s.exists() && s.data().status === 'approved') {
          stop();
          await auth.currentUser.getIdToken(true);
          deleteDoc(doc(db, 'pairing', code)).catch(() => {});
          onApproved();
        }
      });
      return { code, stop };
    } catch {
      // Code already taken; try another.
    }
  }
  throw new Error('Could not make a code. Try again.');
}

// ---------- Kids ----------
export function watchKids(household, cb) {
  if (DEMO) {
    cb(demoKids());
    const t = setInterval(() => cb(demoKids()), 1000);
    return () => clearInterval(t);
  }
  return onSnapshot(collection(db, 'households', household, 'kids'), (s) =>
    cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
}

export async function updateKid(household, kidId, fields) {
  if (DEMO) {
    saveDemoKids(demoKids().map((k) => (k.id === kidId ? { ...k, ...fields } : k)));
    return;
  }
  await updateDoc(doc(db, 'households', household, 'kids', kidId), fields);
  // Keep the friend-visible copy in step.
  const shared = Object.fromEntries(Object.entries(fields).filter(([k]) => PUBLIC_FIELDS.includes(k)));
  if (Object.keys(shared).length) await updateDoc(doc(db, 'players', kidId), shared);
}

const PUBLIC_FIELDS = ['character', 'outfit', 'house', 'doorLocked', 'trophyCase', 'farmView', 'islandView', 'petLook'];

// ---------- Scores ----------
export async function submitScore(household, kid, gameId, rawScore) {
  // a score above the game's limit counts as the limit (full tickets), never an error
  const max = gameById(gameId)?.maxScore;
  const score = Math.max(0, max != null ? Math.min(Number(rawScore) || 0, max) : Number(rawScore) || 0);
  if (DEMO) {
    const game = gameById(gameId);
    const tickets = ticketsForScore(game, score);
    const meNow = demoKids().find((k) => k.id === kid.id) || {};
    const petBonus = meNow.gear?.pet ? Math.round(tickets * buddyBonus(petLevel(meNow.petXp?.[meNow.gear.pet]?.xp))) : 0;
    const kids = demoKids().map((k) => (k.id === kid.id
      ? { ...k, tickets: (k.tickets || 0) + tickets + petBonus, lifetimeTickets: (k.lifetimeTickets || 0) + tickets + petBonus }
      : k));
    saveDemoKids(kids);
    const boards = load('bra.demoBoards', {});
    for (const p of Object.values(periodKeys())) {
      const key = `${gameId}__${boardKind(game)}__${p}`;
      const prev = boards[key]?.[kid.id]?.score;
      if (prev == null || score > prev) boards[key] = { ...(boards[key] || {}), [kid.id]: { nickname: kid.nickname, score } };
    }
    for (const p of Object.values(periodKeys())) {
      const key = `aura__${p}`;
      const prev = boards[key]?.[kid.id]?.score || 0;
      if (tickets) boards[key] = { ...(boards[key] || {}), [kid.id]: { nickname: kid.nickname, score: prev + tickets } };
    }
    save('bra.demoBoards', boards);
    const quest = demoQuest(kid.id, 'game');
    const ev = demoEventGains(kid, gameId, tickets);
    const me = demoKids().find((k) => k.id === kid.id);
    return { tickets, questTickets: quest.tickets, prizeTickets: ev.prizeTickets, petBonus, events: ev.events, auraLevel: auraLevel(me.lifetimeTickets) };
  }
  return call('submitScore', { kidId: kid.id, gameId, score });
}

// ---------- Events ----------
// The events running now (config = watchConfig's settings). ago: days back,
// to find last week's events whose team bonus can still be claimed.
export function eventsNow(config = {}, ago = 0) {
  const date = new Date(Date.now() - ago * 86400000);
  const holiday = activeHoliday(config.holiday || 'auto', date);
  return activeEvents(eventContext({ date, weekKey, weekendKey, holiday, huntKey }), config.events || {});
}

function demoEventGains(kid, gameId, tickets) {
  const all = load('bra.demoEvents', {});
  const evs = eventsNow(load('bra.demoConfig', {}));
  let prizeTickets = 0;
  const prizes = [];
  const me = demoKids().find((k) => k.id === kid.id);
  const inv = new Set(me.inventory || []);
  const events = [];
  for (const ev of evs) {
    const gain = eventGain(ev, gameId, tickets);
    if (!gain) continue;
    const e = all[ev.key] || { name: ev.name, emoji: ev.emoji, me: ev.me, team: ev.team, prize: ev.prize, metric: ev.metric, total: 0, entries: {} };
    const before = e.entries[kid.id]?.score || 0;
    const after = before + gain;
    const done = before < ev.me && after >= ev.me;
    let prize = null;
    if (done) {
      if (inv.has(ev.prize)) prizeTickets += OWNED_PRIZE_TICKETS;
      else { inv.add(ev.prize); prizes.push(ev.prize); prize = ev.prize; prizeTickets += PRIZE_TICKETS; }
    }
    e.total += gain;
    e.entries[kid.id] = { ...(e.entries[kid.id] || {}), nickname: kid.nickname, score: after, ...(done ? { meDone: true } : {}) };
    all[ev.key] = e;
    events.push({ key: ev.key, name: ev.name, emoji: ev.emoji, gain, score: after, me: ev.me, done, prize });
  }
  save('bra.demoEvents', all);
  if (prizeTickets || prizes.length) {
    saveDemoKids(demoKids().map((k) => (k.id === kid.id ? { ...k, inventory: [...inv], tickets: (k.tickets || 0) + prizeTickets, lifetimeTickets: (k.lifetimeTickets || 0) + prizeTickets } : k)));
  }
  return { events, prizeTickets };
}

// One event's totals, the top players, and my progress.
export async function eventStatus(key, kidId, n = 5) {
  if (DEMO) {
    const e = load('bra.demoEvents', {})[key];
    if (!e) return { total: 0, top: [], mine: null };
    const rows = Object.entries(e.entries).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.score - a.score);
    return { total: e.total, top: rows.slice(0, n), mine: e.entries[kidId] || null };
  }
  const [evSnap, topSnap, mineSnap] = await Promise.all([
    getDoc(doc(db, 'events', key)),
    getDocs(query(collection(db, 'events', key, 'entries'), orderBy('score', 'desc'), limit(n))),
    getDoc(doc(db, 'events', key, 'entries', kidId)),
  ]);
  return {
    total: evSnap.exists() ? evSnap.data().total || 0 : 0,
    top: topSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    mine: mineSnap.exists() ? mineSnap.data() : null,
  };
}

export async function claimEventTeam(kid, key) {
  if (DEMO) {
    const all = load('bra.demoEvents', {});
    const e = all[key];
    const mine = e?.entries[kid.id];
    if (!e || e.total < e.team) throw new Error('Team goal not reached yet');
    if (!mine?.score) throw new Error('Play in the event to get the team bonus');
    if (mine.teamClaimed) return { tickets: 0, already: true };
    mine.teamClaimed = true;
    save('bra.demoEvents', all);
    saveDemoKids(demoKids().map((k) => (k.id === kid.id ? { ...k, tickets: (k.tickets || 0) + TEAM_BONUS, lifetimeTickets: (k.lifetimeTickets || 0) + TEAM_BONUS } : k)));
    return { tickets: TEAM_BONUS };
  }
  return call('claimEventTeam', { kidId: kid.id, key });
}

export async function topScores(gameId, period = 'week', n = 10) {
  const game = gameById(gameId);
  const key = `${gameId}__${boardKind(game)}__${periodKeys()[period]}`;
  const desc = game.scoreOrder !== 'low';
  if (DEMO) {
    const rows = Object.values(load('bra.demoBoards', {})[key] || {});
    return rows.sort((a, b) => (desc ? b.score - a.score : a.score - b.score)).slice(0, n);
  }
  const q = query(collection(db, 'boards', key, 'entries'), orderBy('score', desc ? 'desc' : 'asc'), limit(n));
  return (await getDocs(q)).docs.map((d) => d.data());
}

// Board ids: a game's board is `<game>__<live|test>__<period>`; "Most Aura" is `aura__<period>`.
// period is 'week', 'month', 'all', or 'lastWeek' (for champions).
export function boardKey(gameId, period) {
  const p = period === 'lastWeek' ? weekKey(new Date(Date.now() - 7 * 864e5)) : periodKeys()[period];
  if (gameId === 'aura') return `aura__${p}`;
  return `${gameId}__${boardKind(gameById(gameId))}__${p}`;
}

const isDesc = (gameId) => gameId === 'aura' || gameById(gameId)?.scoreOrder !== 'low';

// Top n rows: [{ id, nickname, score }]
export async function boardTop(gameId, period, n = 10) {
  const key = boardKey(gameId, period);
  const desc = isDesc(gameId);
  if (DEMO) {
    const rows = Object.entries(load('bra.demoBoards', {})[key] || {}).map(([id, r]) => ({ id, ...r }));
    return rows.sort((a, b) => (desc ? b.score - a.score : a.score - b.score)).slice(0, n);
  }
  const q = query(collection(db, 'boards', key, 'entries'), orderBy('score', desc ? 'desc' : 'asc'), limit(n));
  return (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Your own place on a board, even outside the top 10: { rank, score } or null.
export async function boardRank(gameId, period, kidId) {
  const key = boardKey(gameId, period);
  const desc = isDesc(gameId);
  if (DEMO) {
    const rows = load('bra.demoBoards', {})[key] || {};
    const mine = rows[kidId];
    if (!mine) return null;
    const better = Object.values(rows).filter((r) => (desc ? r.score > mine.score : r.score < mine.score)).length;
    return { rank: better + 1, score: mine.score };
  }
  const mine = await getDoc(doc(db, 'boards', key, 'entries', kidId));
  if (!mine.exists()) return null;
  const score = mine.data().score;
  const better = await getCountFromServer(query(collection(db, 'boards', key, 'entries'), where('score', desc ? '>' : '<', score)));
  return { rank: better.data().count + 1, score };
}

export async function claimPartyReward(kid) {
  if (DEMO) {
    const cfg = load('bra.demoConfig', {});
    const party = cfg.party;
    const me = demoKids().find((k) => k.id === kid.id);
    if (!party || party.endsAt < Date.now() || (me.parties || []).includes(party.id)) return { tickets: 0 };
    const reward = party.reward ?? PARTY_REWARD;
    saveDemoKids(demoKids().map((k) => (k.id === kid.id ? {
      ...k, tickets: (k.tickets || 0) + reward, lifetimeTickets: (k.lifetimeTickets || 0) + reward,
      parties: [...(k.parties || []), party.id], trophies: [...new Set([...(k.trophies || []), 'party-animal'])],
    } : k)));
    return { tickets: reward };
  }
  return call('claimPartyReward', { kidId: kid.id });
}

export async function startKidParty(kid) {
  if (DEMO) {
    const cfg = load('bra.demoConfig', {});
    const me = demoKids().find((k) => k.id === kid.id);
    const block = kidPartyBlock(cfg, me, dayKey());
    if (block) throw new Error(block.text);
    const now = Date.now();
    const party = { id: `party-${now}`, endsAt: now + KID_PARTY.minutes * 60000, reward: KID_PARTY.reward, by: me.nickname };
    save('bra.demoConfig', { ...cfg, party });
    saveDemoKids(demoKids().map((k) => (k.id === kid.id ? { ...k, partyStartedOn: dayKey() } : k)));
    return { ok: true, party };
  }
  return call('startKidParty', { kidId: kid.id });
}

// ---------- Settings, slang, quick-chat ----------
export function watchConfig(cb) {
  const defaults = { slang: DEFAULT_SLANG, quickChat: DEFAULT_QUICK_CHAT, voiceEnabled: false, openHours: null };
  if (DEMO) {
    const send = () => cb({ ...defaults, ...load('bra.demoConfig', {}) });
    send();
    const t = setInterval(send, 2000);
    return () => clearInterval(t);
  }
  return onSnapshot(doc(db, 'config', 'main'), (s) => cb({ ...defaults, ...(s.exists() ? s.data() : {}) }), () => cb(defaults));
}

export async function saveConfig(fields) {
  if (DEMO) return save('bra.demoConfig', { ...load('bra.demoConfig', {}), ...fields });
  await setDoc(doc(db, 'config', 'main'), fields, { merge: true });
}

// ---------- World presence ----------
export function joinPresence(kidId, household) {
  if (DEMO || !rtdb) return { update: () => {}, leave: () => {} };
  const r = ref(rtdb, `presence/${kidId}`);
  onDisconnect(r).remove();
  return {
    // room: '' in the world, or 'house-<kidId>-<floor>' inside a house.
    update: (s) => set(r, {
      household, x: s.x, z: s.z, rot: s.rot, emote: s.emote ?? 0, chat: s.chat ?? 0, room: s.room || '', t: Date.now(),
      // pets, toys, and mounts
      ride: s.ride || '', use: s.use || 0, trick: s.trick || 0, ptrick: s.ptrick || 0, ask: s.ask || '', rider: s.rider || '', seat: s.seat || '',
      // stickers and sitting
      sticker: s.sticker || 0, pose: s.pose || 0, ph: s.ph || 0,
    }).catch(() => {}),
    leave: () => remove(r).catch(() => {}),
  };
}

export function watchPresence(cb) {
  if (DEMO || !rtdb) {
    cb({});
    return () => {};
  }
  return onValue(ref(rtdb, 'presence'), (s) => cb(s.val() || {}));
}

// ---------- group photos (kept in your house) ----------
export const MAX_PHOTOS = 12;
export async function savePhoto(household, kid, photo) {
  const body = { img: photo.img, at: Date.now(), who: (photo.who || []).slice(0, 12).map((n) => String(n).slice(0, 30)) };
  if (DEMO) {
    const all = load('bra.demoPhotos', {});
    all[kid.id] = [{ id: String(body.at), ...body }, ...(all[kid.id] || [])].slice(0, MAX_PHOTOS);
    save('bra.demoPhotos', all);
    return;
  }
  const col = collection(db, 'households', household, 'kids', kid.id, 'photos');
  await addDoc(col, body);
  // keep the newest ones
  const old = await getDocs(query(col, orderBy('at', 'desc')));
  await Promise.all(old.docs.slice(MAX_PHOTOS).map((d) => deleteDoc(d.ref)));
}
export async function listPhotos(household, kidId) {
  if (DEMO) return load('bra.demoPhotos', {})[kidId] || [];
  const s = await getDocs(query(collection(db, 'households', household, 'kids', kidId, 'photos'), orderBy('at', 'desc'), limit(MAX_PHOTOS)));
  return s.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function deletePhoto(household, kidId, id) {
  if (DEMO) {
    const all = load('bra.demoPhotos', {});
    all[kidId] = (all[kidId] || []).filter((p) => p.id !== id);
    save('bra.demoPhotos', all);
    return;
  }
  await deleteDoc(doc(db, 'households', household, 'kids', kidId, 'photos', id));
}

// Everyone's public profile, for houses in the Neighborhood.
export function watchPlayers(cb) {
  if (DEMO) {
    const send = () => cb(demoKids().map((k, i) => demoPlayer(k, i)));
    send();
    const t = setInterval(send, 1000);
    return () => clearInterval(t);
  }
  return onSnapshot(collection(db, 'players'), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => cb([]));
}

const demoPlayer = (k, i) => ({
  id: k.id, nickname: k.nickname, character: k.character, outfit: k.outfit || {}, lot: i,
  doorLocked: !!k.doorLocked, house: k.house || null, trophyCase: k.trophyCase || [],
  gear: k.gear || {}, petNames: k.petNames || {}, pets: petsOwned(k.inventory).map((p) => p.id),
  farmView: k.farmView || null, islandView: k.islandView || null, petLook: k.petLook || null, statue: k.statue || null, statueFans: k.statueFans || {},
});

// One player's public profile, kept live (for visiting their house).
export function watchPlayer(kidId, cb) {
  if (DEMO) {
    const send = () => { const i = demoKids().findIndex((k) => k.id === kidId); cb(i < 0 ? null : demoPlayer(demoKids()[i], i)); };
    send();
    const t = setInterval(send, 1000);
    return () => clearInterval(t);
  }
  return onSnapshot(doc(db, 'players', kidId), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), () => cb(null));
}

export async function getPlayer(kidId) {
  if (DEMO) return null;
  const s = await getDoc(doc(db, 'players', kidId));
  return s.exists() ? s.data() : null;
}

export async function sendReport(household, fromKid, aboutKid, reason) {
  if (DEMO) return;
  await addDoc(collection(db, 'reports'), { household, fromKid, aboutKid, reason, at: serverTimestamp() });
}

// ---------- Parents ----------
export async function sendParentLink(email, returnPath = '/parent') {
  save('bra.parentEmail', email);
  if (DEMO) return;
  await sendSignInLinkToEmail(auth, email, { url: window.location.origin + returnPath, handleCodeInApp: true });
}

// Parents and the admin can sign in with Google instead of an email link.
export async function signInWithGoogle() {
  if (DEMO) return;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    // Some phones block pop-ups; fall back to a full-page redirect.
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
    } else {
      throw e;
    }
  }
}

// Plain-language messages for sign-in errors.
export function authMessage(e) {
  const map = {
    'auth/operation-not-allowed': 'This sign-in method is turned off in Firebase (Authentication → Sign-in method).',
    'auth/invalid-email': 'That email address doesn\'t look right.',
    'auth/unauthorized-continue-uri': 'This website isn\'t on Firebase\'s list of authorized domains.',
    'auth/unauthorized-domain': 'This website isn\'t on Firebase\'s list of authorized domains.',
    'auth/quota-exceeded': 'Too many sign-in emails today. Try again tomorrow, or use Google.',
    'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
    'auth/popup-closed-by-user': 'Sign-in was closed before it finished.',
    'auth/cancelled-popup-request': 'Sign-in was closed before it finished.',
    'auth/invalid-action-code': 'That sign-in link expired or was already used. Send a new one.',
    'auth/network-request-failed': 'No internet connection. Check your signal and try again.',
  };
  return map[e?.code] || e?.message || 'Something went wrong. Try again.';
}

export async function finishParentLink() {
  if (!DEMO) await getRedirectResult(auth).catch(() => {});
  if (DEMO || !isSignInWithEmailLink(auth, window.location.href)) return false;
  const email = load('bra.parentEmail', null) || window.prompt?.('Confirm your email');
  if (!email) return false;
  await signInWithEmailLink(auth, email, window.location.href);
  window.history.replaceState(null, '', window.location.pathname);
  return true;
}

export async function submitParentRequest(session, kids) {
  if (DEMO) return;
  await setDoc(doc(db, 'requests', session.uid), {
    email: session.email, kids, agreed: true, status: 'pending', createdAt: serverTimestamp(),
  });
}

export async function getMyRequest(uid) {
  if (DEMO) return null;
  const s = await getDoc(doc(db, 'requests', uid));
  return s.exists() ? s.data() : null;
}

// ---------- Shops ----------
// Starter quests the app sees happen: 'look', 'hi', 'champs', 'stage'.
// Skips the call when the quest is already done.
export async function claimQuest(kid, questId) {
  if (!kid || (kid.quests || []).includes(questId) || questById(questId)?.by !== 'app') return { tickets: 0 };
  if (DEMO) return demoQuest(kid.id, questId);
  return call('claimQuest', { kidId: kid.id, questId });
}

// Yard statue: the owner picks a kind; anyone can put tickets in.
export async function pickStatue(kid, kind) {
  if (DEMO) {
    saveDemoKids(demoKids().map((k) => (k.id === kid.id ? { ...k, statue: { kind, tickets: k.statue?.tickets || 0 } } : k)));
    return { kind };
  }
  return call('statue', { kidId: kid.id, ownerId: kid.id, kind });
}
export async function giveStatue(kid, ownerId, amount) {
  if (DEMO) {
    const kids = demoKids();
    const me = kids.find((k) => k.id === kid.id);
    const owner = kids.find((k) => k.id === ownerId);
    if (!owner?.statue?.kind) throw new Error('No statue picked yet');
    const give = Math.min(amount, statueRoom(owner.statue.tickets));
    if (give <= 0) throw new Error('This statue is already as big as it gets!');
    if ((me.tickets || 0) < give) throw new Error(`Needs ${give - (me.tickets || 0)} more tickets`);
    const tickets = (owner.statue.tickets || 0) + give;
    saveDemoKids(demoKids().map((k) => {
      let n = k;
      if (k.id === kid.id) n = { ...n, tickets: (n.tickets || 0) - give };
      if (k.id === ownerId) n = { ...n, statue: { ...n.statue, tickets }, statueFans: { ...(n.statueFans || {}), [kid.id]: { n: kid.nickname, t: (n.statueFans?.[kid.id]?.t || 0) + give } } };
      return n;
    }));
    return { tickets, level: statueLevel(tickets), gave: give };
  }
  return call('statue', { kidId: kid.id, ownerId, amount });
}

export async function buyHomeItem(household, kid, key) {
  if (DEMO) {
    const me = demoKids().find((k) => k.id === kid.id);
    const item = homeItem(key);
    const wallet = { tickets: me.tickets || 0, aura: auraLevel(me.lifetimeTickets || 0), inventory: me.inventory || [], furniture: me.furniture || {}, lawn: me.lawn || {} };
    const v = checkHomeBuy(item, wallet);
    if (!v.ok) throw new Error(v.reason);
    if (item.cat === 'lawn') {
      saveDemoKids(demoKids().map((k) => (k.id !== kid.id ? k : { ...k, tickets: wallet.tickets - v.cost, lawn: { ...wallet.lawn, [item.id]: (wallet.lawn[item.id] || 0) + 1 } })));
      return { ok: true };
    }
    saveDemoKids(demoKids().map((k) => (k.id !== kid.id ? k : item.cat === 'furniture'
      ? { ...k, tickets: wallet.tickets - v.cost, furniture: { ...wallet.furniture, [item.id]: (wallet.furniture[item.id] || 0) + 1 } }
      : { ...k, tickets: wallet.tickets - v.cost, inventory: [...wallet.inventory, item.key] })));
    return { ok: true };
  }
  return call('buyHomeItem', { kidId: kid.id, key });
}

// Pet Shop, Toy Box, Garage
export async function buyStuff(household, kid, key) {
  if (DEMO) {
    const me = demoKids().find((k) => k.id === kid.id);
    const item = stuffItem(key);
    const v = checkStuffBuy(item, { tickets: me.tickets || 0, inventory: me.inventory || [] });
    if (!v.ok) throw new Error(v.reason);
    saveDemoKids(demoKids().map((k) => (k.id !== kid.id ? k : { ...k, tickets: (k.tickets || 0) - v.cost, inventory: [...(k.inventory || []), item.key] })));
    return { ok: true };
  }
  return call('buyStuff', { kidId: kid.id, key });
}

export async function setGear(household, kid, gear) {
  if (DEMO) {
    const me = demoKids().find((k) => k.id === kid.id);
    const next = cleanGear({ ...(me.gear || {}), ...gear }, me.inventory);
    saveDemoKids(demoKids().map((k) => (k.id !== kid.id ? k : { ...k, gear: next, petLook: petLookOf(k.petXp, next.pet) })));
    return { gear: next };
  }
  return call('setGear', { kidId: kid.id, gear });
}

export async function namePet(household, kid, petId, name) {
  if (DEMO) {
    const problem = name ? checkNickname(name.trim(), DEFAULT_SLANG) : null;
    if (problem) throw new Error(problem);
    saveDemoKids(demoKids().map((k) => (k.id !== kid.id ? k : { ...k, petNames: { ...(k.petNames || {}), [petId]: name.trim() } })));
    return { ok: true };
  }
  return call('namePet', { kidId: kid.id, petId, name });
}

// Holiday hunt: found one of the hidden things.
export async function findHoliday(household, kid, id) {
  if (DEMO) {
    const hol = activeHoliday(load('bra.demoConfig', {}).holiday || 'auto');
    if (!hol) throw new Error('No holiday right now');
    const key = huntKey(hol);
    const me = demoKids().find((k) => k.id === kid.id);
    const found = [...new Set([...(me.hunts?.[key] || []), id])];
    const done = found.length >= HUNT_COUNT;
    const fresh = done && (me.hunts?.[key] || []).length < HUNT_COUNT;
    saveDemoKids(demoKids().map((k) => (k.id !== kid.id ? k : {
      ...k, hunts: { ...(k.hunts || {}), [key]: found },
      ...(fresh ? { tickets: (k.tickets || 0) + HUNT_REWARD, lifetimeTickets: (k.lifetimeTickets || 0) + HUNT_REWARD, trophies: [...new Set([...(k.trophies || []), hol.trophy.id])] } : {}),
    })));
    return { found: found.length, done, reward: fresh ? HUNT_REWARD : 0 };
  }
  return call('findHoliday', { kidId: kid.id, id });
}

export async function buyItem(household, kid, itemId) {
  if (DEMO) return demoBuy(kid, [itemId], null);
  return call('buyItem', { kidId: kid.id, itemId });
}

export async function buySet(household, kid, setId) {
  if (DEMO) return demoBuy(kid, null, setId);
  return call('buySet', { kidId: kid.id, setId });
}

function demoBuy(kid, itemIds, setId) {
  const me = demoKids().find((k) => k.id === kid.id);
  const wallet = { tickets: me.tickets || 0, aura: auraLevel(me.lifetimeTickets || 0), inventory: me.inventory || [] };
  let ids;
  let cost;
  if (setId) {
    const p = setPrice(setById(setId), wallet.inventory);
    if (!p.missing.length) throw new Error('You already have the whole set');
    if (wallet.tickets < p.cost) throw new Error(`Needs ${p.cost - wallet.tickets} more tickets`);
    ids = p.missing.map((i) => i.id);
    cost = p.cost;
  } else {
    const v = checkBuy(itemById(itemIds[0]), wallet, new Date(), activeHoliday(load('bra.demoConfig', {}).holiday || 'auto')?.id);
    if (!v.ok) throw new Error(v.reason);
    ids = itemIds;
    cost = v.cost;
  }
  const inventory = [...wallet.inventory, ...ids];
  const trophies = [...new Set([...(me.trophies || []), ...completedSets(inventory).map((s) => `set-${s.id}`)])];
  saveDemoKids(demoKids().map((k) => (k.id === kid.id ? { ...k, tickets: wallet.tickets - cost, inventory, trophies } : k)));
  demoQuest(kid.id, 'shop');
  return { ok: true };
}

export const addKid = (nickname) => (DEMO ? Promise.resolve({ ok: true }) : call('addKid', { nickname }));
// Parents rename their own kids; the admin passes a household to rename anyone.
export async function renameKid({ household, kidId, nickname }) {
  if (DEMO) { saveDemoKids(demoKids().map((k) => (k.id === kidId ? { ...k, nickname: nickname.trim() } : k))); return { ok: true }; }
  return call('renameKid', { household, kidId, nickname });
}
export const approvePairing = (code) => (DEMO ? Promise.resolve({ ok: true }) : call('approvePairing', { code }));
export const parentSignOut = () => (DEMO ? Promise.resolve() : signOut(auth));

// ---------- Admin ----------
export const claimAdmin = () => (DEMO ? Promise.resolve({ ok: true }) : call('claimAdmin', {}));
export const approveParent = (uid) => call('approveParent', { uid });
export const adminSetKid = (data) => (DEMO ? Promise.resolve() : call('adminSetKid', data));
export const adminSetBan = (household, banned) => call('adminSetBan', { household, banned });

export function watchRequests(cb) {
  if (DEMO) {
    cb([]);
    return () => {};
  }
  return onSnapshot(query(collection(db, 'requests'), where('status', '==', 'pending')), (s) =>
    cb(s.docs.map((d) => ({ uid: d.id, ...d.data() }))));
}

export async function listHouseholds() {
  if (DEMO) return [{ id: DEMO_HH, parentEmail: 'demo@example.com', banned: false, kids: demoKids() }];
  const hs = await getDocs(collection(db, 'households'));
  return Promise.all(hs.docs.map(async (h) => {
    const kids = await getDocs(collection(db, 'households', h.id, 'kids'));
    return { id: h.id, ...h.data(), kids: kids.docs.map((k) => ({ id: k.id, ...k.data() })) };
  }));
}

// ---------- Suggestion Box ----------
export async function sendSuggestion(kid, type, text) {
  const problem = checkSuggestion(type, text);
  if (problem) throw new Error(problem);
  if (DEMO) {
    const today = dayKey();
    const me = demoKids().find((k) => k.id === kid.id);
    const count = me.suggestDay === today ? me.suggestCount || 0 : 0;
    if (count >= SUGGESTIONS_PER_DAY) throw new Error(`That's ${SUGGESTIONS_PER_DAY} for today. Send more tomorrow!`);
    saveDemoKids(demoKids().map((k) => (k.id === kid.id ? { ...k, suggestDay: today, suggestCount: count + 1 } : k)));
    const list = load('bra.demoSuggestions', []);
    save('bra.demoSuggestions', [{ id: `s${Date.now()}`, kidId: kid.id, household: 'demo-household', nickname: kid.nickname, type, text: text.trim(), status: 'new', createdAt: Date.now() }, ...list]);
    return { ok: true, left: SUGGESTIONS_PER_DAY - count - 1 };
  }
  return call('sendSuggestion', { kidId: kid.id, type, text });
}

// Admin: newest first, kept live.
export function watchSuggestions(cb) {
  const ms = (t) => (typeof t === 'number' ? t : t?.toMillis?.() || 0);
  if (DEMO) {
    const send = () => cb(load('bra.demoSuggestions', []));
    send();
    const t = setInterval(send, 1000);
    return () => clearInterval(t);
  }
  const q = query(collection(db, 'suggestions'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: ms(d.data().createdAt) }))), () => cb([]));
}

export async function setSuggestionStatus(id, status) {
  if (DEMO) { save('bra.demoSuggestions', load('bra.demoSuggestions', []).map((s) => (s.id === id ? { ...s, status } : s))); return; }
  await updateDoc(doc(db, 'suggestions', id), { status });
}

export async function replySuggestion(id, reply) {
  if (DEMO) {
    const list = load('bra.demoSuggestions', []);
    const s = list.find((x) => x.id === id);
    save('bra.demoSuggestions', list.map((x) => (x.id === id ? { ...x, reply, status: 'done' } : x)));
    saveDemoKids(demoKids().map((k) => (k.id === s.kidId
      ? { ...k, mail: [...(k.mail || []), { id, type: s.type, text: s.text.slice(0, 120), reply, at: Date.now() }].slice(-MAIL_KEEP) } : k)));
    return { ok: true };
  }
  return call('replySuggestion', { id, reply });
}

export async function listReports() {
  if (DEMO) return [];
  return (await getDocs(collection(db, 'reports'))).docs.map((d) => ({ id: d.id, ...d.data() }));
}
