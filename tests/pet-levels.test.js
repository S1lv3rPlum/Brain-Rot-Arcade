import { describe, it, expect } from 'vitest';
import {
  addPetXp, petLevel, PET_LEVELS, PET_MAX, PET_TRICKS, buddyBonus, petLookOf, stuffItem, checkStuffBuy, PET_ACCESSORIES, TREAT_MINUTES, MAX_PATS, MAX_WALK_XP,
} from '../src/config/stuff.js';

const T = 1_700_000_000_000;

describe('pet levels', () => {
  it('levels go 1 to 10, with a trick for each', () => {
    expect(petLevel(0)).toBe(1);
    expect(petLevel(PET_LEVELS[1])).toBe(2);
    expect(petLevel(1e9)).toBe(PET_MAX);
    expect(PET_TRICKS.map((t) => t.lv)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('treats wait 10 minutes, pats and walks stop for the day, daily care once a day', () => {
    let { entry, gained } = addPetXp(null, 'treat', T, 'd1');
    expect(gained).toBe(8);
    ({ gained } = addPetXp(entry, 'treat', T + 60000, 'd1'));
    expect(gained).toBe(0);
    ({ entry, gained } = addPetXp(entry, 'treat', T + TREAT_MINUTES * 60000, 'd1'));
    expect(gained).toBe(8);
    for (let i = 0; i < MAX_PATS; i++) ({ entry } = addPetXp(entry, 'pat', T, 'd1'));
    expect(addPetXp(entry, 'pat', T, 'd1').gained).toBe(0);
    expect(addPetXp(entry, 'pat', T, 'd2').gained).toBe(2); // a new day
    for (let i = 0; i < MAX_WALK_XP; i++) ({ entry } = addPetXp(entry, 'walk', T, 'd1'));
    expect(addPetXp(entry, 'walk', T, 'd1').gained).toBe(0);
    ({ entry, gained } = addPetXp(entry, 'care', T, 'd1'));
    expect(gained).toBe(25);
    expect(addPetXp(entry, 'care', T, 'd1').gained).toBe(0);
    expect(addPetXp(entry, 'game', T, 'd1').gained).toBe(10);
  });

  it('buddy bonus starts at level 3', () => {
    expect(buddyBonus(1)).toBe(0);
    expect(buddyBonus(3)).toBe(0.05);
    expect(buddyBonus(6)).toBe(0.1);
    expect(buddyBonus(10)).toBe(0.15);
  });

  it("friends see your pet's level and accessory", () => {
    expect(petLookOf({ 'nugget-pup': { xp: 400, acc: 'bow' } }, 'nugget-pup')).toEqual({ lv: 5, acc: 'bow' });
    expect(petLookOf({}, null)).toBe(null);
  });

  it('pet accessories are sold in the Pet Shop', () => {
    for (const a of PET_ACCESSORIES) {
      const it2 = stuffItem(`petacc:${a.id}`);
      expect(it2?.cat).toBe('petacc');
      expect(checkStuffBuy(it2, { tickets: 1e6, inventory: [] }).ok).toBe(true);
      expect(checkStuffBuy(it2, { tickets: 1e6, inventory: [it2.key] }).ok).toBe(false);
    }
  });
});
