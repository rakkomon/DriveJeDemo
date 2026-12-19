import {DAYS, DEFAULT_SPAN, usableHours} from './schoolHours.js';

// A learner's availability is a list of slots "<day>:<window>", e.g. "sat:morning". Labels are shared by the learner
// booking form, the Inbox chips and the Schedule page. Language: "bm" (or "ms") is Bahasa Malaysia, anything else English.
export const WINDOWS = [['morning', '06:00', '12:00'], ['afternoon', '12:00', '17:00'], ['evening', '17:00', '22:00']];
// A window shorter than this after clipping to the day's hours is not offered (e.g. 17:00-18:00 evening).
export const MIN_WINDOW_MINUTES = 120;
const minutes = time => +time.slice(0, 2) * 60 + +time.slice(3, 5);
const LABELS = {
  en: {days: {mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun'}, windows: {morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening'}},
  bm: {days: {mon: 'Isn', tue: 'Sel', wed: 'Rab', thu: 'Kha', fri: 'Jum', sat: 'Sab', sun: 'Ahd'}, windows: {morning: 'Pagi', afternoon: 'Petang', evening: 'Malam'}},
};
const lang = language => (language === 'bm' || language === 'ms' ? 'bm' : 'en');

export function parseSlot(slot) {
  const [day, window] = typeof slot === 'string' ? slot.split(':') : [];
  return DAYS.includes(day) && WINDOWS.some(w => w[0] === window) ? {day, window} : null;
}
export const dayLabel = (day, language) => LABELS[lang(language)].days[day];
export const windowLabel = (window, language) => LABELS[lang(language)].windows[window];
export function slotLabel(slot, language) {
  const parsed = parseSlot(slot);
  return parsed ? `${dayLabel(parsed.day, language)} · ${windowLabel(parsed.window, language)}` : null;
}
// Slots in calendar order (Mon..Sun, morning..evening), unknown values dropped, duplicates removed.
export function sortSlots(slots) {
  const order = s => { const p = parseSlot(s); return DAYS.indexOf(p.day) * 3 + WINDOWS.findIndex(w => w[0] === p.window); };
  return [...new Set((Array.isArray(slots) ? slots : []).filter(parseSlot))].sort((a, b) => order(a) - order(b));
}

// The availability a learner may choose, from the school's opening hours (Setup -> Hours; null or unset: the default
// 08:00-18:00 every day, as on the Schedule page). One row per open weekday; closed weekdays are left out. Each
// window is clipped to that day's hours, and a window shorter than 2 hours after clipping is not offered.
export function availabilityOptions(schoolHours) {
  const hours = usableHours(schoolHours);
  const weekly = hours ? hours.weekly : Object.fromEntries(DAYS.map(d => [d, DEFAULT_SPAN]));
  return DAYS.filter(day => weekly[day]).map(day => {
    const [open, close] = weekly[day];
    const windows = WINDOWS.map(([id, from, to]) => {
      const start = from > open ? from : open, end = to < close ? to : close;
      return minutes(end) - minutes(start) >= MIN_WINDOW_MINUTES ? {id, slot: `${day}:${id}`, start, end} : null;
    }).filter(Boolean);
    return {day, windows};
  }).filter(row => row.windows.length);
}
// Chip text for a chosen slot: "Sat · Morning 08:00–12:00" with the window clipped to the school's hours (from
// availabilityOptions). A slot the school's current hours no longer offer keeps its label and is flagged.
export function slotText(slot, options, language) {
  const label = slotLabel(slot, language), window = (options || []).flatMap(row => row.windows).find(w => w.slot === slot);
  return {label: window ? `${label} ${window.start}–${window.end}` : label, offered: Boolean(window)};
}
export const optionSlots = options => new Set(options.flatMap(row => row.windows.map(w => w.slot)));

// null when every slot is valid and inside opening hours; otherwise the refusal code.
export function availabilityProblem(slots, schoolHours) {
  if (!Array.isArray(slots) || slots.length > 21 || !slots.every(s => typeof s === 'string' && parseSlot(s))) return 'invalidRequest';
  const allowed = optionSlots(availabilityOptions(schoolHours));
  return slots.every(s => allowed.has(s)) ? null : 'availabilityOutsideHours';
}
