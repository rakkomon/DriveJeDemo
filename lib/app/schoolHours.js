// School opening hours as saved by Setup -> Hours (schools/{id}/hours/{hours|school}):
// {weekly: {mon..sun: ['HH:MM', 'HH:MM'] | null}, closures: ['YYYY-MM-DD'], holidayPolicy, lessonMinutes}.
// Shared by the Schedule page, the availability options and the server. Dates are Malaysian calendar dates.
export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DEFAULT_SPAN = ['08:00', '18:00'];
const DAY = 86400000;

export const validDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
export const malaysiaDate = now => new Date(+new Date(now) + 8 * 3600000).toISOString().slice(0, 10);
export const malaysiaTime = at => new Date(+new Date(at) + 8 * 3600000).toISOString().slice(11, 16);
export const addDays = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10);
export const dayKey = date => DAYS[(new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7];
export const mondayOf = date => addDays(date, -DAYS.indexOf(dayKey(date)));
const validSpan = s => Array.isArray(s) && s.length === 2 && s.every(t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) && s[0] < s[1];

// Opening hours are usable once at least one weekday has a valid span; otherwise the school has not set them.
export function usableHours(hours) {
  if (!hours || typeof hours.weekly !== 'object' || !hours.weekly) return null;
  const weekly = Object.fromEntries(DAYS.map(d => [d, validSpan(hours.weekly[d]) ? hours.weekly[d] : null]));
  if (!DAYS.some(d => weekly[d])) return null;
  return {weekly, closures: Array.isArray(hours.closures) ? hours.closures.filter(validDate) : []};
}

// Setup -> Hours saves id "hours"; the Metro importer saves id "school". Prefer the screen's record.
export function pickHours(docs) {
  const usable = docs.map(d => ({id: d.id, hours: usableHours(d.data())})).filter(d => d.hours);
  return (usable.find(d => d.id === 'hours') || usable.find(d => d.id === 'school') || usable[0])?.hours || null;
}

// Seven days from Monday: open span (null when closed), closed weekday, holiday (closure date).
// Without opening hours every day shows the default 08:00-18:00 grid and nothing is greyed out.
export function weekDays(weekStart, hours) {
  return DAYS.map((day, i) => {
    const date = addDays(weekStart, i);
    if (!hours) return {date, day, open: DEFAULT_SPAN, closed: false, holiday: false};
    const span = hours.weekly[day], holiday = hours.closures.includes(date);
    return {date, day, open: span && !holiday ? span : null, closed: !span, holiday};
  });
}
