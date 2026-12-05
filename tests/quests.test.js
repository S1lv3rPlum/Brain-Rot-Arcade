import { describe, it, expect } from 'vitest';
import { STARTER_QUESTS, QUEST_BONUS, finishQuest, allQuestsDone, questsDone } from '../src/config/quests.js';

describe('starter quests', () => {
  it('pays 100 tickets in total, bonus included', () => {
    const sum = STARTER_QUESTS.reduce((n, q) => n + q.tickets, 0) + QUEST_BONUS;
    expect(sum).toBe(100);
  });

  it('pays each quest once', () => {
    const first = finishQuest([], 'hi');
    expect(first).toEqual({ quests: ['hi'], tickets: 10, trophy: null });
    expect(finishQuest(first.quests, 'hi')).toBeNull();
    expect(finishQuest([], 'nope')).toBeNull();
    expect(finishQuest(undefined, 'game').tickets).toBe(15);
  });

  it('gives the bonus and New Kid trophy on the last quest, in any order', () => {
    let done = [];
    let last;
    for (const q of [...STARTER_QUESTS].reverse()) {
      last = finishQuest(done, q.id);
      done = last.quests;
    }
    expect(last.trophy).toBe('new-kid');
    expect(last.tickets).toBe(STARTER_QUESTS[0].tickets + QUEST_BONUS);
    expect(allQuestsDone({ quests: done })).toBe(true);
    expect(questsDone({ quests: ['hi', 'old-quest'] })).toEqual(['hi']);
  });

  it('only lets the app claim quests it can see', () => {
    const server = STARTER_QUESTS.filter((q) => q.by === 'server').map((q) => q.id);
    expect(server.sort()).toEqual(['game', 'shop']);
  });
});
