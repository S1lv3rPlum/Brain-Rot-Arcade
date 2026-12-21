// Leaderboard period keys, in New York time. Shared by the app and functions.
// Weekly boards reset Monday morning; monthly on the 1st.

const TZ = 'America/New_York';

function nyParts(date) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}

export function monthKey(date = new Date()) {
  const { y, m } = nyParts(date);
  return `${y}-${String(m).padStart(2, '0')}`;
}

// The Monday that starts this week, as YYYY-MM-DD.
export function weekKey(date = new Date()) {
  const { y, m, d, wd } = nyParts(date);
  const back = (wd + 6) % 7;
  const monday = new Date(Date.UTC(y, m - 1, d - back));
  return monday.toISOString().slice(0, 10);
}

// On Saturday or Sunday (New York time): that Saturday as YYYY-MM-DD. Otherwise null.
export function weekendKey(date = new Date()) {
  const { y, m, d, wd } = nyParts(date);
  if (wd !== 6 && wd !== 0) return null;
  const sat = new Date(Date.UTC(y, m - 1, d - (wd === 0 ? 1 : 0)));
  return sat.toISOString().slice(0, 10);
}

// Today in New York, as YYYY-MM-DD.
export function dayKey(date = new Date()) {
  const { y, m, d } = nyParts(date);
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export const periodKeys = (date = new Date()) => ({ week: weekKey(date), month: monthKey(date), all: 'all' });
