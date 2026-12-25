// Cloud Functions for Brain Rot Arcade.
// Set ADMIN_EMAIL (Renee's email) as a GitHub secret; the deploy workflow writes it to functions/.env.

import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getDatabase } from 'firebase-admin/database';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';
import { judgeScore, isBetter } from './scoring.js';
import { STARTER_TICKETS, DEFAULT_CHARACTER, DEFAULT_SLANG, PARTY_REWARD, KID_PARTY, kidPartyBlock, auraLevel } from './shared/catalog.js';
import { periodKeys, dayKey, weekKey, weekendKey } from './shared/periods.js';
import { activeEvents, eventGain, eventContext, PRIZE_TICKETS, OWNED_PRIZE_TICKETS, TEAM_BONUS } from './shared/events.js';
import { checkNickname } from './shared/slang.js';
import { GAMES } from './shared/games.js';
import { itemById, setById, checkBuy, setPrice, completedSets } from './shared/items.js';
import { finishQuest, questById } from './shared/quests.js';
import { homeItem, checkHomeBuy, statueKind, statueLevel, statueRoom, STATUE_GIFTS } from './shared/home.js';
import { activeHoliday, huntKey, HUNT_COUNT, HUNT_REWARD } from './shared/holidays.js';
import { stuffItem, checkStuffBuy, cleanGear, ownsStuff, PET_NAME_MAX, petLevel, buddyBonus, petLookOf } from './shared/stuff.js';
import { checkSuggestion, SUGGESTIONS_PER_DAY, MAIL_KEEP, REPLY_MAX_LEN } from './shared/suggestions.js';

initializeApp();
const db = getFirestore();
const ADMIN_EMAIL = defineString('ADMIN_EMAIL');
const PAIRING_MINUTES = 10;

const requireAdmin = (req) => {
  if (!req.auth?.token?.admin) throw new HttpsError('permission-denied', 'Admin only');
};
const requireParent = (req) => {
  if (!req.auth?.token?.parent) throw new HttpsError('permission-denied', 'Approved parents only');
  return req.auth.token.household;
};
const requireHousehold = async (req) => {
  const h = req.auth?.token?.household;
  if (!h) throw new HttpsError('permission-denied', 'Device not paired');
  const snap = await db.doc(`households/${h}`).get();
  if (!snap.exists || snap.data().banned) throw new HttpsError('permission-denied', 'Not allowed');
  return h;
};

// Renee signs in with her email link once, then calls this to become admin.
export const claimAdmin = onCall(async (req) => {
  const t = req.auth?.token;
  if (!t?.email_verified || t.email.toLowerCase() !== ADMIN_EMAIL.value().toLowerCase()) {
    throw new HttpsError('permission-denied', 'Not the admin email');
  }
  await getAuth().setCustomUserClaims(req.auth.uid, { admin: true, parent: true, household: req.auth.uid });
  const h = db.doc(`households/${req.auth.uid}`);
  if (!(await h.get()).exists) await h.set({ parentEmail: t.email, createdAt: FieldValue.serverTimestamp(), banned: false });
  return { ok: true };
});

// Renee approves a pending parent: creates the household and each kid's profile.
export const approveParent = onCall(async (req) => {
  requireAdmin(req);
  const uid = String(req.data?.uid || '');
  const reqRef = db.doc(`requests/${uid}`);
  const r = await reqRef.get();
  if (!r.exists) throw new HttpsError('not-found', 'Request not found');
  const { email, kids } = r.data();

  const batch = db.batch();
  batch.set(db.doc(`households/${uid}`), { parentEmail: email, createdAt: FieldValue.serverTimestamp(), banned: false });
  const firstLot = await nextLot();
  kids.slice(0, 6).forEach((nickname, i) => addKidToBatch(batch, uid, nickname, firstLot + i));
  batch.update(reqRef, { status: 'approved', approvedAt: FieldValue.serverTimestamp() });
  await batch.commit();
  // Keep any existing claims (Renee approving her own family keeps admin).
  const existing = (await getAuth().getUser(uid)).customClaims || {};
  await getAuth().setCustomUserClaims(uid, { ...existing, parent: true, household: uid });
  return { ok: true };
});

// lot = the kid's house spot in the Neighborhood (0, 1, 2, ... clockwise).
function addKidToBatch(batch, uid, nickname, lot) {
  const kidRef = db.collection(`households/${uid}/kids`).doc();
  batch.set(kidRef, {
    nickname: String(nickname).slice(0, 12),
    character: DEFAULT_CHARACTER,
    tickets: STARTER_TICKETS,
    lifetimeTickets: 0,
    inventory: [],
    trophies: [],
    quests: [],
    trophyCase: [],
    hidden: [],
    doorLocked: false,
    beta: false,
    voiceAllowed: false,
    createdAt: FieldValue.serverTimestamp(),
  });
  // What friends can see. Kids keep it updated from the app (see firestore.rules).
  batch.set(db.doc(`players/${kidRef.id}`), {
    household: uid,
    nickname: String(nickname).slice(0, 12),
    character: DEFAULT_CHARACTER,
    outfit: {},
    house: null,
    doorLocked: false,
    trophyCase: [],
    auraLevel: 0,
    lot,
  });
}

const nextLot = async () => (await db.collection('players').count().get()).data().count;

// An approved parent adds another kid to their own family.
export const addKid = onCall(async (req) => {
  const household = requireParent(req);
  const nickname = String(req.data?.nickname || '').trim();
  const cfg = await db.doc('config/main').get();
  const slang = cfg.exists && cfg.data().slang ? cfg.data().slang : DEFAULT_SLANG;
  const problem = checkNickname(nickname, slang);
  if (problem) throw new HttpsError('invalid-argument', problem);
  const count = (await db.collection(`households/${household}/kids`).count().get()).data().count;
  if (count >= 6) throw new HttpsError('resource-exhausted', 'Up to 6 kids per family');
  if (!(await db.doc(`households/${household}`).get()).exists) {
    await db.doc(`households/${household}`).set({ parentEmail: req.auth.token.email || '', createdAt: FieldValue.serverTimestamp(), banned: false });
  }
  const batch = db.batch();
  addKidToBatch(batch, household, nickname, await nextLot());
  await batch.commit();
  return { ok: true };
});

// Rename a kid. Parents can rename their own kids; Renee can rename anyone.
// The new name shows everywhere friends see it, including current leaderboards.
export const renameKid = onCall(async (req) => {
  const admin = !!req.auth?.token?.admin;
  const household = admin && req.data?.household ? String(req.data.household) : requireParent(req);
  const kidId = String(req.data?.kidId || '');
  const nickname = String(req.data?.nickname || '').trim();
  const cfg = await db.doc('config/main').get();
  const slang = cfg.exists && cfg.data().slang ? cfg.data().slang : DEFAULT_SLANG;
  const problem = checkNickname(nickname, slang);
  if (problem) throw new HttpsError('invalid-argument', problem);
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  if (!(await kidRef.get()).exists) throw new HttpsError('not-found', 'Player not found');
  // Every board this kid could be on right now.
  const periods = Object.values(periodKeys());
  const keys = [...periods.map((p) => `aura__${p}`)];
  for (const g of GAMES) if (g.boards !== false) for (const kind of ['live', 'test']) for (const p of periods) keys.push(`${g.id}__${kind}__${p}`);
  const entryRefs = keys.map((k) => db.doc(`boards/${k}/entries/${kidId}`));
  const entries = await db.getAll(...entryRefs);
  const batch = db.batch();
  batch.update(kidRef, { nickname });
  batch.set(db.doc(`players/${kidId}`), { nickname }, { merge: true });
  entries.forEach((e) => { if (e.exists) batch.update(e.ref, { nickname }); });
  await batch.commit();
  return { ok: true };
});

// A parent types the 4-digit code shown on their kid's device.
export const approvePairing = onCall(async (req) => {
  const household = requireParent(req);
  const code = String(req.data?.code || '').replace(/\D/g, '');
  const ref = db.doc(`pairing/${code}`);
  const snap = await ref.get();
  if (!snap.exists || snap.data().status !== 'waiting') throw new HttpsError('not-found', 'Code not found. Check the number on the device.');
  const ageMin = (Date.now() - snap.data().createdAt.toMillis()) / 60000;
  if (ageMin > PAIRING_MINUTES) throw new HttpsError('deadline-exceeded', 'That code expired. Tap "New code" on the device.');
  await getAuth().setCustomUserClaims(snap.data().deviceUid, { household, device: true });
  await ref.update({ status: 'approved', household });
  return { ok: true };
});

// Games call this at the end of a round.
export const submitScore = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, gameId } = req.data || {};
  const rawScore = Number(req.data?.score);
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);

  return db.runTransaction(async (tx) => {
    const kidSnap = await tx.get(kidRef);
    if (!kidSnap.exists) throw new HttpsError('not-found', 'Player not found');
    const kid = kidSnap.data();
    const verdict = judgeScore({ gameId, score: rawScore, kid });
    if (!verdict.ok) throw new HttpsError('failed-precondition', verdict.reason);
    const score = verdict.score; // capped at the game's maxScore

    const entryRefs = verdict.boards.map((b) => db.doc(`boards/${b}/entries/${kidId}`));
    const entries = await Promise.all(entryRefs.map((r) => tx.get(r)));
    // events this game counts toward (all reads before any writes)
    const events = (await eventsNow(tx)).map((ev) => ({ ev, gain: eventGain(ev, verdict.game.id, verdict.tickets) })).filter((x) => x.gain > 0);
    const evEntries = await Promise.all(events.map(({ ev }) => tx.get(db.doc(`events/${ev.key}/entries/${kidId}`))));
    entries.forEach((e, i) => {
      if (isBetter(verdict.game, score, e.exists ? e.data().score : null)) {
        tx.set(entryRefs[i], { nickname: kid.nickname, score, household, at: FieldValue.serverTimestamp() });
      }
    });

    const quest = finishQuest(kid.quests, 'game');
    // event progress; hitting your own goal pays the prize right away
    const inventory = new Set(kid.inventory || []);
    const prizes = [];
    let prizeTickets = 0;
    const eventGains = events.map(({ ev, gain }, i) => {
      const before = evEntries[i].exists ? evEntries[i].data().score || 0 : 0;
      const after = before + gain;
      const done = before < ev.me && after >= ev.me;
      let prize = null;
      if (done) {
        if (inventory.has(ev.prize)) prizeTickets += OWNED_PRIZE_TICKETS;
        else { inventory.add(ev.prize); prizes.push(ev.prize); prize = ev.prize; prizeTickets += PRIZE_TICKETS; }
      }
      tx.set(db.doc(`events/${ev.key}`), {
        name: ev.name, emoji: ev.emoji, kind: ev.kind, metric: ev.metric, me: ev.me, team: ev.team, prize: ev.prize,
        total: FieldValue.increment(gain), at: FieldValue.serverTimestamp(),
      }, { merge: true });
      tx.set(db.doc(`events/${ev.key}/entries/${kidId}`), {
        nickname: kid.nickname, household, score: FieldValue.increment(gain), at: FieldValue.serverTimestamp(), ...(done ? { meDone: true } : {}),
      }, { merge: true });
      return { key: ev.key, name: ev.name, emoji: ev.emoji, gain, score: after, me: ev.me, done, prize };
    });
    // game buddy: a leveled-up pet out with you earns a little extra
    const petBonus = kid.gear?.pet ? Math.round(verdict.tickets * buddyBonus(petLevel(kid.petXp?.[kid.gear.pet]?.xp))) : 0;
    const earned = verdict.tickets + (quest?.tickets || 0) + prizeTickets + petBonus;
    addAura(tx, kidId, kid, household, earned);
    const lifetime = (kid.lifetimeTickets || 0) + earned;
    const updates = {
      tickets: FieldValue.increment(earned),
      lifetimeTickets: lifetime,
      lastScoreAt: Timestamp.now(),
    };
    const trophies = [];
    if (verdict.game.status === 'in-test' && !(kid.trophies || []).includes('beta-tester')) trophies.push('beta-tester');
    if (quest) {
      updates.quests = quest.quests;
      if (quest.trophy) trophies.push(quest.trophy);
    }
    if (trophies.length) updates.trophies = FieldValue.arrayUnion(...trophies);
    if (prizes.length) updates.inventory = FieldValue.arrayUnion(...prizes);
    tx.update(kidRef, updates);
    tx.set(db.doc(`players/${kidId}`), { auraLevel: auraLevel(lifetime) }, { merge: true });
    return { tickets: verdict.tickets, questTickets: quest?.tickets || 0, prizeTickets, petBonus, events: eventGains, auraLevel: auraLevel(lifetime) };
  });
});

// "Most Aura" boards: tickets earned this week, this month, and all time.
function addAura(tx, kidId, kid, household, tickets) {
  if (!tickets) return;
  for (const p of Object.values(periodKeys())) {
    tx.set(db.doc(`boards/aura__${p}/entries/${kidId}`), {
      nickname: kid.nickname, household, score: FieldValue.increment(tickets), at: FieldValue.serverTimestamp(),
    }, { merge: true });
  }
}

// Dancing on stage during a dance party pays PARTY_REWARD tickets, once per party.
export const claimPartyReward = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId } = req.data || {};
  const cfg = (await db.doc('config/main').get()).data() || {};
  const party = cfg.party;
  if (!party?.id || !(party.endsAt > Date.now())) throw new HttpsError('failed-precondition', 'No dance party right now');
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(kidRef);
    if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
    const kid = snap.data();
    if ((kid.parties || []).includes(party.id)) return { tickets: 0, already: true };
    const reward = party.reward ?? PARTY_REWARD;
    const lifetime = (kid.lifetimeTickets || 0) + reward;
    tx.update(kidRef, {
      tickets: FieldValue.increment(reward),
      lifetimeTickets: lifetime,
      parties: FieldValue.arrayUnion(party.id),
      trophies: FieldValue.arrayUnion('party-animal'),
    });
    tx.set(db.doc(`players/${kidId}`), { auraLevel: auraLevel(lifetime) }, { merge: true });
    addAura(tx, kidId, kid, household, reward);
    return { tickets: reward };
  });
});

// Any kid can start a short party from the stage (see KID_PARTY rules).
export const startKidParty = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId } = req.data || {};
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  const cfgRef = db.doc('config/main');
  return db.runTransaction(async (tx) => {
    const [kidSnap, cfgSnap] = await Promise.all([tx.get(kidRef), tx.get(cfgRef)]);
    if (!kidSnap.exists) throw new HttpsError('not-found', 'Player not found');
    const kid = kidSnap.data();
    const today = dayKey();
    const block = kidPartyBlock(cfgSnap.data(), kid, today);
    if (block) throw new HttpsError('failed-precondition', block.text);
    const now = Date.now();
    const party = { id: `party-${now}`, endsAt: now + KID_PARTY.minutes * 60000, reward: KID_PARTY.reward, by: kid.nickname };
    tx.set(cfgRef, { party }, { merge: true });
    tx.update(kidRef, { partyStartedOn: today });
    return { ok: true, party };
  });
});

// Admin tools: beta flag, ban/unban, and Renee's test tickets.
export const adminSetKid = onCall(async (req) => {
  requireAdmin(req);
  const { household, kidId, beta, voiceAllowed, addTickets } = req.data || {};
  const ref = db.doc(`households/${household}/kids/${kidId}`);
  const u = {};
  if (typeof beta === 'boolean') u.beta = beta;
  if (typeof voiceAllowed === 'boolean') u.voiceAllowed = voiceAllowed;
  if (Number.isFinite(addTickets)) u.tickets = FieldValue.increment(addTickets);
  await ref.update(u);
  return { ok: true };
});

export const adminSetBan = onCall(async (req) => {
  requireAdmin(req);
  const { household, banned } = req.data || {};
  await db.doc(`households/${household}`).update({ banned: !!banned });
  if (banned) {
    // Remove their dots from the world right away.
    const kids = await db.collection(`households/${household}/kids`).get();
    await Promise.all(kids.docs.map((k) => getDatabase().ref(`presence/${k.id}`).remove()));
  }
  return { ok: true };
});

// ---------- Shops ----------
// Buying is checked here so tickets can't be faked. Wearing items is saved
// by the app (outfit), since it can't change tickets.

async function loadKidForShop(tx, household, kidId) {
  const ref = db.doc(`households/${household}/kids/${kidId}`);
  const snap = await tx.get(ref);
  if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
  const kid = snap.data();
  return { ref, kid, wallet: { tickets: kid.tickets || 0, aura: auraLevel(kid.lifetimeTickets || 0), inventory: kid.inventory || [] } };
}

function finishPurchase(tx, ref, kid, newItems, cost) {
  const inventory = [...(kid.inventory || []), ...newItems];
  const newTrophies = completedSets(inventory).map((s) => `set-${s.id}`).filter((t) => !(kid.trophies || []).includes(t));
  // First purchase finishes the "Go shopping" starter quest.
  const quest = finishQuest(kid.quests, 'shop');
  if (quest?.trophy) newTrophies.push(quest.trophy);
  const bonus = quest?.tickets || 0;
  if (quest) {
    const lifetime = (kid.lifetimeTickets || 0) + bonus;
    tx.set(db.doc(`players/${ref.id}`), { auraLevel: auraLevel(lifetime) }, { merge: true });
    addAura(tx, ref.id, kid, ref.parent.parent.id, bonus);
  }
  tx.update(ref, {
    tickets: FieldValue.increment(bonus - cost),
    inventory,
    ...(quest ? { quests: quest.quests, lifetimeTickets: (kid.lifetimeTickets || 0) + bonus } : {}),
    ...(newTrophies.length ? { trophies: FieldValue.arrayUnion(...newTrophies) } : {}),
  });
  return { ok: true, tickets: (kid.tickets || 0) - cost + bonus, inventory, newTrophies, questTickets: bonus };
}

// Home Shop: furniture adds one piece; everything else is owned once.
export const buyHomeItem = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, key } = req.data || {};
  const item = homeItem(key);
  return db.runTransaction(async (tx) => {
    const { ref, kid, wallet } = await loadKidForShop(tx, household, kidId);
    const furniture = kid.furniture || {};
    const verdict = checkHomeBuy(item, { ...wallet, furniture, lawn: kid.lawn || {} });
    if (!verdict.ok) throw new HttpsError('failed-precondition', verdict.reason);
    if (item.cat === 'lawn') {
      tx.update(ref, { tickets: FieldValue.increment(-verdict.cost), [`lawn.${item.id}`]: FieldValue.increment(1) });
      return { ok: true };
    }
    if (item.cat === 'furniture') {
      tx.update(ref, { tickets: FieldValue.increment(-verdict.cost), [`furniture.${item.id}`]: FieldValue.increment(1) });
      return { ok: true };
    }
    return finishPurchase(tx, ref, kid, [item.key], verdict.cost);
  });
});

// Yard statues live on players/{owner} (only the server writes them).
// The owner picks the kind; then the owner or any visitor can put tickets in.
export const statue = onCall(async (req) => {
  const household = await requireHousehold(req);
  const kidId = String(req.data?.kidId || '');
  const ownerId = String(req.data?.ownerId || '');
  const kind = req.data?.kind ? String(req.data.kind) : null;
  const amount = Number(req.data?.amount || 0);
  if (kind && !statueKind(kind)) throw new HttpsError('invalid-argument', 'Unknown statue');
  if (!kind && !STATUE_GIFTS.includes(amount)) throw new HttpsError('invalid-argument', 'Pick an amount');
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  const ownerRef = db.doc(`players/${ownerId}`);
  return db.runTransaction(async (tx) => {
    const [kidSnap, ownerSnap] = await Promise.all([tx.get(kidRef), tx.get(ownerRef)]);
    if (!kidSnap.exists || !ownerSnap.exists) throw new HttpsError('not-found', 'Player not found');
    const owner = ownerSnap.data();
    const st = owner.statue || {};
    if (kind) {
      if (ownerId !== kidId || owner.household !== household) throw new HttpsError('permission-denied', 'Only the owner picks the statue');
      tx.set(ownerRef, { statue: { kind, tickets: st.tickets || 0 } }, { merge: true });
      return { kind, tickets: st.tickets || 0, level: statueLevel(st.tickets) };
    }
    if (!st.kind) throw new HttpsError('failed-precondition', 'No statue picked yet');
    const kid = kidSnap.data();
    const give = Math.min(amount, statueRoom(st.tickets));
    if (give <= 0) throw new HttpsError('failed-precondition', 'This statue is already as big as it gets!');
    if ((kid.tickets || 0) < give) throw new HttpsError('failed-precondition', `Needs ${(give - (kid.tickets || 0)).toLocaleString('en-US')} more tickets`);
    const tickets = (st.tickets || 0) + give;
    tx.update(kidRef, { tickets: FieldValue.increment(-give) });
    tx.set(ownerRef, {
      statue: { kind: st.kind, tickets },
      statueFans: { [kidId]: { n: kid.nickname || 'A friend', t: FieldValue.increment(give) } },
    }, { merge: true });
    return { kind: st.kind, tickets, level: statueLevel(tickets), gave: give };
  });
});

// Pet Shop, Toy Box, Garage: everything is owned once.
export const buyStuff = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, key } = req.data || {};
  const item = stuffItem(key);
  return db.runTransaction(async (tx) => {
    const { ref, kid, wallet } = await loadKidForShop(tx, household, kidId);
    const verdict = checkStuffBuy(item, wallet);
    if (!verdict.ok) throw new HttpsError('failed-precondition', verdict.reason);
    // Visitors see your pets in your house.
    if (item.cat === 'pet') tx.set(db.doc(`players/${ref.id}`), { pets: FieldValue.arrayUnion(item.id) }, { merge: true });
    return finishPurchase(tx, ref, kid, [item.key], verdict.cost);
  });
});

// Pick which pet, toy, and mount are out. Friends see it on players/{kid}.
export const setGear = onCall(async (req) => {
  const household = await requireHousehold(req);
  const kidId = String(req.data?.kidId || '');
  const ref = db.doc(`households/${household}/kids/${kidId}`);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
  const kid = snap.data();
  const gear = cleanGear({ ...(kid.gear || {}), ...(req.data?.gear || {}) }, kid.inventory);
  const batch = db.batch();
  const petLook = petLookOf(kid.petXp, gear.pet);
  batch.update(ref, { gear, petLook });
  batch.set(db.doc(`players/${kidId}`), { gear, petLook }, { merge: true });
  await batch.commit();
  return { gear };
});

// Name a pet (same slang check as player names).
export const namePet = onCall(async (req) => {
  const household = await requireHousehold(req);
  const kidId = String(req.data?.kidId || '');
  const petId = String(req.data?.petId || '');
  const name = String(req.data?.name || '').trim();
  if (name.length > PET_NAME_MAX) throw new HttpsError('invalid-argument', `Up to ${PET_NAME_MAX} letters`);
  const cfg = await db.doc('config/main').get();
  const slang = cfg.exists && cfg.data().slang ? cfg.data().slang : DEFAULT_SLANG;
  const problem = name ? checkNickname(name, slang) : null;
  if (problem) throw new HttpsError('invalid-argument', problem);
  const ref = db.doc(`households/${household}/kids/${kidId}`);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
  if (!ownsStuff(snap.data().inventory, 'pet', petId)) throw new HttpsError('failed-precondition', "That's not your pet");
  const batch = db.batch();
  batch.update(ref, { [`petNames.${petId}`]: name || FieldValue.delete() });
  batch.set(db.doc(`players/${kidId}`), { petNames: { [petId]: name || FieldValue.delete() } }, { merge: true });
  await batch.commit();
  return { ok: true };
});

// Suggestion Box: kids send ideas and feedback (5 a day); only Renee reads them.
export const sendSuggestion = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, type, text } = req.data || {};
  const problem = checkSuggestion(type, text);
  if (problem) throw new HttpsError('invalid-argument', problem);
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(kidRef);
    if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
    const kid = snap.data();
    const today = dayKey();
    const count = kid.suggestDay === today ? kid.suggestCount || 0 : 0;
    if (count >= SUGGESTIONS_PER_DAY) throw new HttpsError('resource-exhausted', `That's ${SUGGESTIONS_PER_DAY} for today. Send more tomorrow!`);
    tx.update(kidRef, { suggestDay: today, suggestCount: count + 1 });
    tx.set(db.collection('suggestions').doc(), {
      kidId, household, nickname: kid.nickname, type, text: String(text).trim(),
      status: 'new', createdAt: Timestamp.now(),
    });
    return { ok: true, left: SUGGESTIONS_PER_DAY - count - 1 };
  });
});

// Renee replies; the reply lands in the kid's house mailbox.
export const replySuggestion = onCall(async (req) => {
  requireAdmin(req);
  const { id, reply } = req.data || {};
  const text = String(reply || '').trim().slice(0, REPLY_MAX_LEN);
  if (!text) throw new HttpsError('invalid-argument', 'Write a reply first');
  const ref = db.doc(`suggestions/${id}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'Suggestion not found');
    const s = snap.data();
    const kidRef = db.doc(`households/${s.household}/kids/${s.kidId}`);
    const kidSnap = await tx.get(kidRef);
    const now = Date.now();
    tx.update(ref, { reply: text, repliedAt: Timestamp.now(), status: 'done' });
    if (kidSnap.exists) {
      const mail = [...(kidSnap.data().mail || []), { id, type: s.type, text: s.text.slice(0, 120), reply: text, at: now }].slice(-MAIL_KEEP);
      tx.update(kidRef, { mail });
    }
    return { ok: true };
  });
});

// The app claims the starter quests it can see happen (look, hi, champs, stage).
// Game and shop quests are only marked by submitScore and the shop functions.
export const claimQuest = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, questId } = req.data || {};
  if (questById(questId)?.by !== 'app') throw new HttpsError('invalid-argument', 'Unknown quest');
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(kidRef);
    if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
    const kid = snap.data();
    const quest = finishQuest(kid.quests, questId);
    if (!quest) return { tickets: 0, already: true };
    const lifetime = (kid.lifetimeTickets || 0) + quest.tickets;
    tx.update(kidRef, {
      tickets: FieldValue.increment(quest.tickets),
      lifetimeTickets: lifetime,
      quests: quest.quests,
      ...(quest.trophy ? { trophies: FieldValue.arrayUnion(quest.trophy) } : {}),
    });
    tx.set(db.doc(`players/${kidId}`), { auraLevel: auraLevel(lifetime) }, { merge: true });
    addAura(tx, kidId, kid, household, quest.tickets);
    return { tickets: quest.tickets, trophy: quest.trophy };
  });
});

// Events running right now (Admin settings, or auto).
async function eventsNow(tx, date = new Date()) {
  const cfg = await tx.get(db.doc('config/main'));
  const data = cfg.exists ? cfg.data() : {};
  const holiday = activeHoliday(data.holiday || 'auto', date);
  return activeEvents(eventContext({ date, weekKey, weekendKey, holiday, huntKey }), data.events || {});
}

// The whole arcade hit an event's team goal: everyone who helped can claim a bonus.
export const claimEventTeam = onCall(async (req) => {
  const household = await requireHousehold(req);
  const kidId = String(req.data?.kidId || '');
  const key = String(req.data?.key || '');
  if (!/^[a-z]{2}-[0-9a-z-]+$/.test(key)) throw new HttpsError('invalid-argument', 'Unknown event');
  const kidRef = db.doc(`households/${household}/kids/${kidId}`);
  const evRef = db.doc(`events/${key}`);
  const entryRef = db.doc(`events/${key}/entries/${kidId}`);
  return db.runTransaction(async (tx) => {
    const [kidSnap, evSnap, entrySnap] = await Promise.all([tx.get(kidRef), tx.get(evRef), tx.get(entryRef)]);
    if (!kidSnap.exists) throw new HttpsError('not-found', 'Player not found');
    if (!evSnap.exists || (evSnap.data().total || 0) < evSnap.data().team) throw new HttpsError('failed-precondition', 'Team goal not reached yet');
    const entry = entrySnap.exists ? entrySnap.data() : null;
    if (!entry || !(entry.score > 0)) throw new HttpsError('failed-precondition', 'Play in the event to get the team bonus');
    if (entry.teamClaimed) return { tickets: 0, already: true };
    const kid = kidSnap.data();
    const lifetime = (kid.lifetimeTickets || 0) + TEAM_BONUS;
    tx.update(kidRef, { tickets: FieldValue.increment(TEAM_BONUS), lifetimeTickets: lifetime });
    tx.set(entryRef, { teamClaimed: true }, { merge: true });
    tx.set(db.doc(`players/${kidId}`), { auraLevel: auraLevel(lifetime) }, { merge: true });
    addAura(tx, kidId, kid, household, TEAM_BONUS);
    return { tickets: TEAM_BONUS };
  });
});

// The holiday theme showing right now (admin setting, or auto by date).
async function holidayNow(tx) {
  const cfg = tx ? await tx.get(db.doc('config/main')) : await db.doc('config/main').get();
  return activeHoliday(cfg.exists ? cfg.data().holiday || 'auto' : 'auto');
}

// Holiday hunt: a kid found one of the 5 hidden things. Finding all 5 pays
// tickets and the holiday's trophy (once per holiday per year).
export const findHoliday = onCall(async (req) => {
  const household = await requireHousehold(req);
  const kidId = String(req.data?.kidId || '');
  const id = Number(req.data?.id);
  if (!Number.isInteger(id) || id < 0 || id >= HUNT_COUNT) throw new HttpsError('invalid-argument', 'Not a hidden spot');
  return db.runTransaction(async (tx) => {
    const holiday = await holidayNow(tx);
    if (!holiday) throw new HttpsError('failed-precondition', 'No holiday right now');
    const key = huntKey(holiday);
    const ref = db.doc(`households/${household}/kids/${kidId}`);
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('not-found', 'Player not found');
    const kid = snap.data();
    const found = new Set(kid.hunts?.[key] || []);
    if (found.has(id)) return { found: found.size, done: found.size >= HUNT_COUNT, reward: 0 };
    found.add(id);
    const updates = { [`hunts.${key}`]: [...found] };
    let reward = 0;
    if (found.size >= HUNT_COUNT) {
      reward = HUNT_REWARD;
      const lifetime = (kid.lifetimeTickets || 0) + reward;
      updates.tickets = FieldValue.increment(reward);
      updates.lifetimeTickets = lifetime;
      if (!(kid.trophies || []).includes(holiday.trophy.id)) updates.trophies = FieldValue.arrayUnion(holiday.trophy.id);
      tx.set(db.doc(`players/${kidId}`), { auraLevel: auraLevel(lifetime) }, { merge: true });
      addAura(tx, kidId, kid, household, reward);
    }
    tx.update(ref, updates);
    return { found: found.size, done: found.size >= HUNT_COUNT, reward };
  });
});

export const buyItem = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, itemId } = req.data || {};
  return db.runTransaction(async (tx) => {
    const { ref, kid, wallet } = await loadKidForShop(tx, household, kidId);
    const holiday = await holidayNow(tx);
    const verdict = checkBuy(itemById(itemId), wallet, new Date(), holiday?.id);
    if (!verdict.ok) throw new HttpsError('failed-precondition', verdict.reason);
    return finishPurchase(tx, ref, kid, [itemId], verdict.cost);
  });
});

export const buySet = onCall(async (req) => {
  const household = await requireHousehold(req);
  const { kidId, setId } = req.data || {};
  const set = setById(setId);
  if (!set) throw new HttpsError('not-found', 'That set does not exist');
  return db.runTransaction(async (tx) => {
    const { ref, kid, wallet } = await loadKidForShop(tx, household, kidId);
    const { missing, cost } = setPrice(set, wallet.inventory);
    if (!missing.length) throw new HttpsError('failed-precondition', 'You already have the whole set');
    const holiday = await holidayNow(tx);
    for (const item of missing) {
      const v = checkBuy(item, { ...wallet, tickets: Infinity }, new Date(), holiday?.id);
      if (!v.ok) throw new HttpsError('failed-precondition', v.reason);
    }
    if (wallet.tickets < cost) throw new HttpsError('failed-precondition', `Needs ${cost - wallet.tickets} more tickets`);
    return finishPurchase(tx, ref, kid, missing.map((i) => i.id), cost);
  });
});
