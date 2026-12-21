// Arcade events. Shared by the app and the server (functions copy this file),
// so it must not import anything: callers pass in the period keys.
//
// Three kinds can run at once:
//   weekly  - Monday to Sunday, one challenge picked by the week (or by Renee)
//   weekend - Saturday and Sunday, a smaller challenge
//   holiday - while a holiday theme is on
// Each event counts something you do when a game ends:
//   plays   - finishing a game (that paid any tickets)
//   tickets - tickets earned
// Hit your own goal: you get the event prize (or tickets if you have it).
// The whole arcade hits the team goal: everyone who helped can claim a bonus.

export const PRIZE_TICKETS = 200; // paid along with the prize
export const OWNED_PRIZE_TICKETS = 500; // paid instead if you already have the prize
export const TEAM_BONUS = 300;
export const CLAIM_DAYS = 14; // team bonus can still be claimed this long after an event ends

export const CHALLENGES = [
  { id: 'goat-week', name: 'Animal Week', emoji: '🐐', blurb: 'Play the animal games!', metric: 'plays', me: 12, team: 100, prize: 'event-goat-horns',
    games: ['goat-town', 'fanum-farm', 'kitty-dollhouse', 'cat-burglar', 'garden-rot', 'aura-farmer'] },
  { id: 'robot-rumble', name: 'Robot Rumble', emoji: '🤖', blurb: 'Blast, build and defend!', metric: 'plays', me: 12, team: 100, prize: 'event-robot-visor',
    games: ['mech-mayhem', 'aura-army', 'tower-takeover', 'pop-defense', 'sus-invaders', 'ohio-survivors'] },
  { id: 'brain-gym', name: 'Brain Gym', emoji: '🧠', blurb: 'Quizzes, math and memory!', metric: 'plays', me: 12, team: 100, prize: 'event-brain-hat',
    games: ['brain-rot-quiz', 'munch-math', 'mewing-memory', 'i-spy', 'daily-rot', 'whos-sus', 'rizz-four'] },
  { id: 'retro-week', name: 'Retro Week', emoji: '👾', blurb: 'Play the oldest arcade games!', metric: 'plays', me: 12, team: 100, prize: 'event-retro-shades',
    games: ['aura-maze', 'fanum-tax', 'rizz-reflex', 'sus-invaders', 'ohio-crossing', 'barrel-brainrot', 'ohio-dodge', 'block-rot', 'rizz-four'] },
  { id: 'speed-week', name: 'Speed Week', emoji: '🏎️', blurb: 'Go fast!', metric: 'plays', me: 12, team: 100, prize: 'event-racing-cape',
    games: ['nugget-kart', 'flappy-nugget', 'wobble-run', 'ohio-crossing', 'ohio-dodge', 'rizz-reflex', 'block-blitz', 'mow-town'] },
  { id: 'marathon', name: 'Arcade Marathon', emoji: '🎮', blurb: 'Any game counts!', metric: 'plays', me: 20, team: 150, prize: 'event-marathon-medal', games: 'any' },
  { id: 'ticket-rush', name: 'Ticket Rush', emoji: '🎟️', blurb: 'Earn tickets in any game!', metric: 'tickets', me: 5000, team: 40000, prize: 'event-ticket-pack', games: 'any' },
];

export const WEEKEND = { scale: 0.5, prize: 'event-weekend-sneakers' };
export const HOLIDAY_EVENT = { metric: 'plays', me: 10, team: 60, games: 'any' };

// Event-only crowns, one per holiday (colors for the crown).
export const HOLIDAY_CROWNS = {
  newyear: '#ffd23d', winter: '#bfe9ff', lunar: '#e8402f', valentine: '#ff7ad8', stpatrick: '#3cbf3c',
  spring: '#c8a0ff', july4: '#3d6bff', halloween: '#ff7a1a', fall: '#c8501a',
};

// The time context events need, from shared helpers the caller imports.
export function eventContext({ date, weekKey, weekendKey, holiday, huntKey }) {
  return { week: weekKey(date), weekend: weekendKey(date), holiday, holidayKey: holiday ? huntKey(holiday, date) : null };
}

export const challengeById = (id) => CHALLENGES.find((c) => c.id === id) || null;

// small stable hash so the week picks the same challenge everywhere
const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

// ctx: { week: 'YYYY-MM-DD' (Monday), weekend: 'YYYY-MM-DD' (Saturday) or null,
//        holiday: { id, name, emoji } or null, holidayKey }
// settings (Admin): { weekly, weekend: 'auto' | 'off' | challenge id, holiday: 'auto' | 'off' }
export function activeEvents(ctx, settings = {}) {
  const out = [];
  const pick = (setting, seed, avoid) => {
    if (setting === 'off') return null;
    if (setting && setting !== 'auto') return challengeById(setting);
    let i = hash(seed) % CHALLENGES.length;
    if (CHALLENGES[i].id === avoid) i = (i + 1) % CHALLENGES.length;
    return CHALLENGES[i];
  };
  const weekly = pick(settings.weekly, ctx.week, null);
  if (weekly) {
    out.push({ ...weekly, kind: 'weekly', key: `wk-${ctx.week}-${weekly.id}`, label: 'This week' });
  }
  if (ctx.weekend) {
    const c = pick(settings.weekend, `weekend-${ctx.weekend}`, weekly?.id);
    if (c) {
      out.push({
        ...c, kind: 'weekend', key: `we-${ctx.weekend}-${c.id}`, label: 'This weekend', name: `Weekend ${c.name}`,
        me: Math.ceil(c.me * WEEKEND.scale), team: Math.ceil(c.team * WEEKEND.scale), prize: WEEKEND.prize,
      });
    }
  }
  if (ctx.holiday && settings.holiday !== 'off') {
    const h = ctx.holiday;
    out.push({
      ...HOLIDAY_EVENT, id: `holiday-${h.id}`, kind: 'holiday', key: `ho-${ctx.holidayKey}`, label: 'Holiday event',
      name: `${h.name} Party`, emoji: h.emoji, blurb: 'Any game counts!', prize: `event-crown-${h.id}`,
    });
  }
  return out;
}

// How much one finished game adds to an event.
export function eventGain(ev, gameId, tickets) {
  if (!(tickets > 0)) return 0;
  if (ev.games !== 'any' && !ev.games.includes(gameId)) return 0;
  return ev.metric === 'tickets' ? tickets : 1;
}

export const eventUnit = (ev, n) => (ev.metric === 'tickets' ? `${n.toLocaleString('en-US')} tickets` : `${n} game${n === 1 ? '' : 's'}`);
