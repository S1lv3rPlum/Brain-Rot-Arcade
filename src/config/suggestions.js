// The Suggestion Box: kids send ideas and feedback that only Renee sees.
// Shared with Cloud Functions (copied by `npm run sync`), so no imports here.

export const SUGGESTION_TYPES = [
  { id: 'game', name: 'New game idea', icon: '🎮' },
  { id: 'bug', name: "Something's broken", icon: '🐞' },
  { id: 'love', name: 'I love this', icon: '❤️' },
  { id: 'other', name: 'Other', icon: '💬' },
];

export const SUGGESTION_MAX_LEN = 300;
export const SUGGESTIONS_PER_DAY = 5;
export const MAIL_KEEP = 20; // replies kept in a kid's mailbox
export const REPLY_MAX_LEN = 200;

// Quick replies on the admin dashboard (Renee can also type her own).
export const PRESET_REPLIES = [
  'Great idea!',
  'Added to the list!',
  'Fixed it! Thanks for telling me.',
  "Thanks! I'm so glad you like it!",
  "I'm working on it!",
];

// Is this a message we accept? Returns a reason string, or null if fine.
export function checkSuggestion(type, text) {
  if (!SUGGESTION_TYPES.some((t) => t.id === type)) return 'Pick a type first';
  const clean = String(text || '').trim();
  if (!clean) return 'Type a message first';
  if (clean.length > SUGGESTION_MAX_LEN) return `Keep it under ${SUGGESTION_MAX_LEN} letters`;
  return null;
}

// Unread replies: mail newer than the last time the kid opened their mailbox.
export const unreadMail = (kid) => (kid?.mail || []).filter((m) => (m.at || 0) > (kid?.mailSeen || 0)).length;
