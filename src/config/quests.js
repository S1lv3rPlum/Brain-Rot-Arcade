// Starter quests: a checklist every kid works through. Finishing all of them
// pays a bonus and unlocks the New Kid trophy.
// Shared with Cloud Functions (copied by `npm run sync`), so no imports here.
//
// by: 'server' quests are marked by the server itself (scores and purchases).
// by: 'app' quests are claimed by the app when the kid does the thing.

export const STARTER_QUESTS = [
  { id: 'look', name: 'Make it yours', how: 'Change your look or put on new clothes', tickets: 10, by: 'app' },
  { id: 'hi', name: 'Say hi', how: 'Send a quick-chat or an emote', tickets: 10, by: 'app' },
  { id: 'game', name: 'Play a game', how: 'Finish any game', tickets: 15, by: 'server' },
  { id: 'shop', name: 'Go shopping', how: 'Buy anything at the Prize Booth', tickets: 15, by: 'server' },
  { id: 'champs', name: 'Check the champs', how: 'Visit the Hall of Fame', tickets: 10, by: 'app' },
  { id: 'stage', name: 'Hit the stage', how: 'Dance on the Event Stage', tickets: 10, by: 'app' },
];

export const QUEST_BONUS = 30;

export const questById = (id) => STARTER_QUESTS.find((q) => q.id === id) || null;

export const questsDone = (kid) => (kid?.quests || []).filter((id) => questById(id));

export const allQuestsDone = (kid) => questsDone(kid).length >= STARTER_QUESTS.length;

// What finishing a quest gives. Returns null if the quest is unknown or already done.
// { quests: new list, tickets: tickets to add, trophy: 'new-kid' or null }
export function finishQuest(done, questId) {
  const quest = questById(questId);
  const list = done || [];
  if (!quest || list.includes(questId)) return null;
  const quests = [...list, questId];
  const complete = STARTER_QUESTS.every((q) => quests.includes(q.id));
  return {
    quests,
    tickets: quest.tickets + (complete ? QUEST_BONUS : 0),
    trophy: complete ? 'new-kid' : null,
  };
}
