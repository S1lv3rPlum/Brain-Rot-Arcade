import { describe, it, expect } from 'vitest';
import { CHALLENGES, activeEvents, eventGain, eventContext, WEEKEND, HOLIDAY_CROWNS } from '../src/config/events.js';
import { weekKey, weekendKey } from '../src/lib/periods.js';
import { HOLIDAYS, activeHoliday, huntKey } from '../src/config/holidays.js';
import { itemById, checkBuy, onSale } from '../src/config/items.js';
import { gameById } from '../src/config/games.js';

const ctxFor = (iso, holidaySetting = 'off') => {
  const date = new Date(iso);
  return eventContext({ date, weekKey, weekendKey, holiday: activeHoliday(holidaySetting, date), huntKey });
};

describe('events', () => {
  it('every challenge uses real games and a real event-only prize', () => {
    for (const c of CHALLENGES) {
      if (c.games !== 'any') for (const g of c.games) expect(gameById(g), `${c.id}: ${g}`).toBeTruthy();
      const prize = itemById(c.prize);
      expect(prize?.event, c.prize).toBe(true);
      expect(c.team).toBeGreaterThan(c.me);
    }
    expect(itemById(WEEKEND.prize)?.event).toBe(true);
    for (const h of HOLIDAYS) {
      expect(itemById(`event-crown-${h.id}`)?.event, h.id).toBe(true);
      expect(HOLIDAY_CROWNS[h.id]).toBeTruthy();
    }
  });

  it('event prizes can never be bought', () => {
    const prize = itemById('event-goat-horns');
    expect(onSale(prize)).toBe(false);
    expect(checkBuy(prize, { tickets: 1e9, aura: 99, inventory: [] }).ok).toBe(false);
  });

  it('weekdays: just the weekly event, the same one all week', () => {
    const mon = activeEvents(ctxFor('2026-12-21T15:00:00Z'));
    const fri = activeEvents(ctxFor('2026-12-25T15:00:00Z'));
    expect(mon.map((e) => e.kind)).toEqual(['weekly']);
    expect(fri[0].key).toBe(mon[0].key);
    const next = activeEvents(ctxFor('2026-12-28T15:00:00Z'));
    expect(next[0].key).not.toBe(mon[0].key);
  });

  it('weekends add a smaller, different challenge', () => {
    const sat = activeEvents(ctxFor('2026-12-26T15:00:00Z'));
    const sun = activeEvents(ctxFor('2026-12-27T15:00:00Z'));
    expect(sat.map((e) => e.kind)).toEqual(['weekly', 'weekend']);
    expect(sun[1].key).toBe(sat[1].key);
    expect(sat[1].id).not.toBe(sat[0].id);
    expect(sat[1].me).toBeLessThan(challengeMe(sat[1].id));
    expect(sat[1].prize).toBe(WEEKEND.prize);
  });

  it('holiday events run with the holiday theme', () => {
    const evs = activeEvents(ctxFor('2026-12-21T15:00:00Z', 'auto'));
    const h = evs.find((e) => e.kind === 'holiday');
    expect(h.prize).toBe('event-crown-winter');
    expect(activeEvents(ctxFor('2026-12-21T15:00:00Z', 'auto'), { holiday: 'off' }).some((e) => e.kind === 'holiday')).toBe(false);
  });

  it('Renee can pick or switch off an event', () => {
    const ctx = ctxFor('2026-12-26T15:00:00Z');
    const evs = activeEvents(ctx, { weekly: 'brain-gym', weekend: 'off' });
    expect(evs.map((e) => e.id)).toEqual(['brain-gym']);
    expect(evs[0].key).toContain('brain-gym');
    expect(activeEvents(ctx, { weekly: 'off', weekend: 'off' })).toEqual([]);
  });

  it('only matching games count; tickets events count tickets', () => {
    const goat = CHALLENGES.find((c) => c.id === 'goat-week');
    expect(eventGain(goat, 'goat-town', 40)).toBe(1);
    expect(eventGain(goat, 'flappy-nugget', 40)).toBe(0);
    expect(eventGain(goat, 'goat-town', 0)).toBe(0);
    expect(eventGain(CHALLENGES.find((c) => c.id === 'ticket-rush'), 'flappy-nugget', 40)).toBe(40);
  });

  it('weekendKey is the Saturday, only on weekends (New York time)', () => {
    expect(weekendKey(new Date('2026-12-26T15:00:00Z'))).toBe('2026-12-26');
    expect(weekendKey(new Date('2026-12-28T03:00:00Z'))).toBe('2026-12-26'); // Sunday night in NY
    expect(weekendKey(new Date('2026-12-28T15:00:00Z'))).toBe(null);
  });
});

const challengeMe = (id) => CHALLENGES.find((c) => c.id === id).me;
