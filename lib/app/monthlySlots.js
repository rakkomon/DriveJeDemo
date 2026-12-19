import { formatMonth } from "../portal/format.js";

// Monthly slots: the booking rules shared by the enrol screens, the school portal and the server.
//
// A school gives DriveJe one number of slots per month (its intake), shared by all its packages. A learner picks a
// package and the month they start; a full month can't be picked. Booking holds a slot for HOLD_MINUTES while the
// learner pays the school and uploads the receipt; if no receipt arrives in time the hold lapses and the slot opens
// again. Months are Malaysian calendar months, keyed "YYYY-MM".

export const HOLD_MINUTES = 60;
export const BOOKABLE_MONTHS = 6; // this month and the next five
export const MAX_SLOTS = 999;

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

// The Malaysian calendar month `date` falls in. (lib/portal/metrics.js has the same helper, but importing it here
// would loop: metrics -> enrolment -> monthlySlots.)
export function monthKeyOf(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit" })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}`;
}

export function isMonthKey(value) {
  return typeof value === "string" && MONTH_KEY.test(value);
}

export function addMonths(monthKey, count) {
  const [year, month] = monthKey.split("-").map(Number);
  const index = year * 12 + (month - 1) + count;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

// The months a learner may book now, in order: the current month (bookable until its last day) and the next five.
export function bookableMonths(now, count = BOOKABLE_MONTHS) {
  const first = monthKeyOf(now);
  return Array.from({ length: count }, (_, index) => addMonths(first, index));
}

export function isBookableMonth(monthKey, now) {
  return bookableMonths(now).includes(monthKey);
}

// When a hold made at `now` lapses.
export function holdExpiresAt(now) {
  return new Date(+now + HOLD_MINUTES * 60 * 1000);
}

const toDate = (value) =>
  value instanceof Date ? value : typeof value?.toDate === "function" ? value.toDate() : value ? new Date(value) : null;

// Whether a booking takes up a slot at `now`. A secured booking always does (until it is cancelled); a hold does only
// until it lapses, so an unpaid hold frees its slot the moment its hour is up, before any clean-up job has run.
export function takesSlot(booking, now) {
  if (booking?.slotStatus === "secured") return true;
  if (booking?.slotStatus !== "held") return false;
  const expires = toDate(booking.holdExpiresAt);
  return Boolean(expires) && +expires > +now;
}

// A month's state for the picker. `slots` is the school's number for the month (missing until it gives one);
// `taken` counts its secured bookings and live holds.
export function monthState({ slots, taken = 0 }) {
  if (!Number.isInteger(slots) || slots < 0) return { state: "notOpen", slots: null, taken, remaining: 0 };
  const remaining = Math.max(0, slots - taken);
  return { state: remaining > 0 ? "open" : "full", slots, taken, remaining };
}

// Every bookable month's state, from the school's slots ({ "2027-01": 30, ... }) and its bookings.
export function monthStates({ slotsByMonth = {}, bookings = [], now }) {
  return bookableMonths(now).map((month) => {
    const taken = bookings.filter((booking) => booking.month === month && takesSlot(booking, now)).length;
    return { month, ...monthState({ slots: slotsByMonth[month], taken }) };
  });
}

// The first month after `month` that still has room, for "January is full; February has places".
export function nextOpenMonth(states, month) {
  const index = states.findIndex((entry) => entry.month === month);
  return states.slice(index + 1).find((entry) => entry.state === "open")?.month ?? null;
}

// A school can't give fewer slots than are already taken; setting the number to exactly that closes the month.
export function slotsProblem(slots, taken = 0) {
  if (!Number.isInteger(slots) || slots < 0 || slots > MAX_SLOTS) return "invalidSlots";
  if (slots < taken) return "slotsBelowBooked";
  return null;
}

// "January 2027" / "Januari 2027".
export function monthLabel(monthKey, language = "en") {
  return formatMonth(monthKey, language, "long");
}

// Minutes and seconds left on a hold, for the countdown; zero once it has lapsed.
export function holdRemaining(expiresAt, now) {
  const ms = Math.max(0, +toDate(expiresAt) - +now);
  return { ms, minutes: Math.floor(ms / 60000), seconds: Math.floor((ms % 60000) / 1000) };
}
