import { describe, it, expect } from 'vitest';
import { checkSuggestion, unreadMail, SUGGESTION_MAX_LEN } from '../src/config/suggestions.js';
import { gameById } from '../src/config/games.js';

describe('suggestion box', () => {
  it('needs a type and a message under the limit', () => {
    expect(checkSuggestion(null, 'hi')).toBe('Pick a type first');
    expect(checkSuggestion('game', '   ')).toBe('Type a message first');
    expect(checkSuggestion('game', 'x'.repeat(SUGGESTION_MAX_LEN + 1))).toMatch(/under/);
    expect(checkSuggestion('bug', 'The maze is stuck')).toBeNull();
  });

  it('counts replies newer than the last mailbox visit', () => {
    const kid = { mail: [{ at: 100 }, { at: 200 }, { at: 300 }], mailSeen: 150 };
    expect(unreadMail(kid)).toBe(2);
    expect(unreadMail({})).toBe(0);
  });

  it('links Mega-Ninja to its own site', () => {
    expect(gameById('mega-ninja').link).toBe('https://s1lv3rplum.github.io/Mega-Ninja/');
  });
});
