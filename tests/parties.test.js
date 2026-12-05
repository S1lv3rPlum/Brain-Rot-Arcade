import { describe, it, expect } from 'vitest';
import { kidPartyBlock, KID_PARTY } from '../src/config/catalog.js';
import { dayKey } from '../src/lib/periods.js';

const NOW = Date.UTC(2026, 11, 5, 19, 0); // 2pm in New York
const today = '2026-12-05';

describe('kid-started dance parties', () => {
  it('uses the New York date', () => {
    expect(dayKey(new Date(NOW))).toBe(today);
    expect(dayKey(new Date(Date.UTC(2026, 11, 6, 3, 0)))).toBe(today); // 10pm NY
  });

  it('allows a party when nothing blocks it', () => {
    expect(kidPartyBlock({}, {}, today, NOW)).toBeNull();
    expect(kidPartyBlock({ party: { endsAt: NOW - 61 * 60000 } }, { partyStartedOn: '2026-12-04' }, today, NOW)).toBeNull();
  });

  it('blocks when off, live, already used today, or resting', () => {
    expect(kidPartyBlock({ kidParties: false }, {}, today, NOW).why).toBe('off');
    expect(kidPartyBlock({ party: { endsAt: NOW + 1000 } }, {}, today, NOW).why).toBe('live');
    expect(kidPartyBlock({}, { partyStartedOn: today }, today, NOW).why).toBe('used');
    const rest = kidPartyBlock({ party: { endsAt: NOW - 20 * 60000 } }, {}, today, NOW);
    expect(rest.why).toBe('rest');
    expect(rest.text).toBe(`Next party in ${KID_PARTY.restMinutes - 20} min`);
  });
});
