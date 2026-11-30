// Open hours set by Renee: { days: [0..6], start: 'HH:MM', end: 'HH:MM' } in New York time.
// No hours set means always open.
export function isOpenNow(hours, date = new Date()) {
  if (!hours || !hours.start || !hours.end) return true;
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  if (Array.isArray(hours.days) && !hours.days.includes(day)) return false;
  const now = `${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
  return now >= hours.start && now < hours.end;
}
