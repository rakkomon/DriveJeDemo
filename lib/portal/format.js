// Dates and times in the portal are always shown in Malaysian time.
const TIME_ZONE = "Asia/Kuala_Lumpur";
const locale = (language) => (language === "bm" ? "ms-MY" : "en-MY");

export function formatDay(dayKey, language) {
  return new Date(`${dayKey}T12:00:00+08:00`).toLocaleDateString(locale(language), {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function formatTime(date, language) {
  return date.toLocaleTimeString(locale(language), { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
}

export function formatDateTime(date, language) {
  return date.toLocaleString(locale(language), {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatMonth(monthKey, language, style = "short") {
  return new Date(`${monthKey}-15T12:00:00+08:00`).toLocaleDateString(locale(language), { timeZone: TIME_ZONE, month: style, year: style === "long" ? "numeric" : undefined });
}

export function formatDate(dateKey, language) {
  return new Date(`${dateKey}T12:00:00+08:00`).toLocaleDateString(locale(language), { timeZone: TIME_ZONE, day: "numeric", month: "long", year: "numeric" });
}

// "2026-10-15" and "08:15" (as typed into date/time inputs) to the instant in Malaysian time.
export function malaysiaInstant(date, time) {
  return `${date}T${time}:00+08:00`;
}
