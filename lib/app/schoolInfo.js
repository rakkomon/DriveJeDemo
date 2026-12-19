import { fromPrice } from "./pricing";

// Facts derived from a school's data for the listing and school pages: open-now, nearby, directions and the rows
// shown on the booking home.

const TIME_ZONE = "Asia/Kuala_Lumpur";
const DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

// The current day and minutes since midnight in Malaysia, whatever the visitor's own time zone.
export function malaysiaClock(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((part) => [part.type, part.value])
  );
  return { day: DAY_INDEX[parts.weekday], minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// { open: true, closesAt } while open; { open: false, opensAt, opensDay } otherwise; null when hours aren't published.
export function openStatus(hours, now = new Date()) {
  if (!hours) return null;
  const { day, minutes } = malaysiaClock(now);
  const today = hours.days[day];
  if (today && minutes >= toMinutes(today[0]) && minutes < toMinutes(today[1])) {
    return { open: true, closesAt: today[1] };
  }
  if (today && minutes < toMinutes(today[0])) return { open: false, opensAt: today[0], opensDay: day };
  for (let offset = 1; offset <= 7; offset += 1) {
    const next = (day + offset) % 7;
    if (hours.days[next]) return { open: false, opensAt: hours.days[next][0], opensDay: next };
  }
  return { open: false };
}

export function formatTime(time, language) {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2026, 0, 1, hours, minutes).toLocaleTimeString(language === "bm" ? "ms-MY" : "en-MY", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function distanceKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function nearbySchools(school, schools, count = 4) {
  if (!school.coords) return [];
  return schools
    .filter((other) => other.id !== school.id && other.coords)
    .map((other) => ({ school: other, km: distanceKm(school.coords, other.coords) }))
    .sort((a, b) => a.km - b.km || (b.school.google?.rating||0) - (a.school.google?.rating||0))
    .slice(0, count)
    .map(({ school: other }) => other);
}

export function directionsUrl(school) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${school.name}, ${school.address}`)}`;
}

export function mapEmbedUrl(school) {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${school.name}, ${school.address}`)}&output=embed`;
}

// Google ratings pulled toward the average by review count, so a handful of 5-star reviews doesn't top the list.
export function weightedRating(school, mean = 3.9, prior = 200) {
  const { rating, count } = school.google;
  return (rating * count + mean * prior) / (count + prior);
}

// The rows on the booking home, each from real data. Rows with fewer than 2 schools are dropped.
export function homeRows(schools) {
  const topRated = schools.filter(school=>Number.isFinite(school.google?.rating)).sort((a, b) => weightedRating(b) - weightedRating(a)).slice(0, 8);
  const bookable = schools.filter((school) => school.packages.length > 0);
  const bestValue = bookable
    .filter((school) => fromPrice(school, "car") !== null)
    .sort((a, b) => fromPrice(a, "car") - fromPrice(b, "car"))
    .slice(0, 8);
  const tiers = bookable.filter((school) => new Set(school.packages.map((pkg) => pkg.licenceClass)).size < school.packages.length);

  const byArea = {};
  for (const school of schools) (byArea[school.area] ??= []).push(school);
  const areaRows = Object.entries(byArea)
    .filter(([, list]) => list.length >= 2)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([area, list]) => ({ key: `area-${area}`, titleKey: "rows.area", area, schools: list }));

  return [
    { key: "top-rated", titleKey: "rows.topRated", schools: topRated },
    { key: "best-value", titleKey: "rows.bestValue", schools: bestValue },
    { key: "bookable", titleKey: "rows.bookable", schools: bookable },
    { key: "tiers", titleKey: "rows.tiers", schools: tiers },
    ...areaRows,
  ].filter((row) => row.schools.length >= 2);
}

const GENERIC_WORDS = ["Sdn", "Bhd", "Driving", "Academy", "Institut", "Institute", "Memandu", "Pusat", "Latihan", "Akademi", "Kenderaan"];

// For the placeholder art: an acronym name keeps its acronym ("IKMAS"), others use up to two initials of the
// distinctive words ("Shah Bandar" -> "SB").
export function initials(name) {
  const words = name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter((word) => /^[A-Za-z]/.test(word) && !GENERIC_WORDS.includes(word));
  if (words[0] && /^[A-Z]{3,6}$/.test(words[0])) return words[0];
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("") || name[0];
}
