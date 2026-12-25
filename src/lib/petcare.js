// Pet XP: saves kid.petXp and the friend-visible petLook.
import { addPetXp, petLevel, petLookOf, PET_TRICKS, petById } from '../config/stuff.js';
import { dayKey } from './periods.js';
import { updateKid } from './api.js';

// current: the latest petXp map you have (kid.petXp, or a newer local copy).
export async function givePetXp(household, kid, petId, kind, current) {
  if (!petId || !petById(petId)) return { gained: 0 };
  const before = current?.[petId];
  const { entry, gained, why } = addPetXp(before, kind, Date.now(), dayKey());
  if (!gained) return { gained: 0, why, map: current };
  const map = { ...(current || {}), [petId]: entry };
  const lvBefore = petLevel(before?.xp || 0);
  const lv = petLevel(entry.xp);
  await updateKid(household, kid.id, { petXp: map, petLook: petLookOf(map, kid.gear?.pet || petId) }).catch(() => {});
  const levelUp = lv > lvBefore ? { lv, trick: PET_TRICKS.find((t) => t.lv === lv) } : null;
  return { gained, map, levelUp, entry };
}

export async function setPetAccessory(household, kid, petId, acc, current) {
  const entry = { xp: 0, ...(current?.[petId] || {}), acc: acc || null };
  const map = { ...(current || {}), [petId]: entry };
  await updateKid(household, kid.id, { petXp: map, petLook: petLookOf(map, kid.gear?.pet || petId) });
  return map;
}
