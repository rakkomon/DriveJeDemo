import { cheapestPackage, quote } from "./pricing.js";
import { SCHEDULE_CHOICES } from "./enrolment.js";

// "Find my match" ranks schools from the learner's answers. Schedule preferences are collected for enrolment but do
// not rank yet: no school has shared its lesson times.
export const MATCH_STORAGE_KEY = "driveje.matchPrefs";

export const LICENCE_CHOICES = ["D", "DA", "B2", "BFULL"];
export const PRIORITY_CHOICES = ["price", "rating", "popular"];
export { SCHEDULE_CHOICES };
export const BUDGET_CHOICES = [150000, 200000, 250000, null];

// Google ratings with few reviews are pulled towards the overall average so that 5.0 from 3 reviews does not outrank
// 4.8 from 8,000 (Bayesian average).
const PRIOR_REVIEWS = 200;

function weightedRating(google, mean) {
  return (google.rating * google.count + mean * PRIOR_REVIEWS) / (google.count + PRIOR_REVIEWS);
}

export function rankSchools(schools, prefs) {
  const offering = schools
    .map((school) => ({ school, pkg: cheapestPackage(school, prefs.licenceClass) }))
    .filter(({ pkg }) => pkg);
  if (offering.length === 0) return [];

  const mean = offering.reduce((sum, { school }) => sum + school.google.rating, 0) / offering.length;
  const totals = offering.map(({ pkg }) => quote(pkg).total);
  const minTotal = Math.min(...totals);
  const maxTotal = Math.max(...totals);
  const maxCount = Math.max(...offering.map(({ school }) => school.google.count));
  const priorities = prefs.priorities ?? [];
  const areas = prefs.areas ?? [];

  const scored = offering.map(({ school, pkg }) => {
    const total = quote(pkg).total;
    const priceScore = maxTotal === minTotal ? 1 : 1 - (total - minTotal) / (maxTotal - minTotal);
    const ratingScore = (weightedRating(school.google, mean) - 1) / 4;
    const popularScore = Math.log1p(school.google.count) / Math.log1p(maxCount);
    const inArea = areas.length === 0 || areas.includes(school.area);
    const withinBudget = prefs.budgetMax == null || total <= prefs.budgetMax;

    // A chosen priority should decide close calls, so it outweighs the other signals several times over.
    const weight = (key) => (priorities.includes(key) ? 6 : 1);
    const score = priceScore * weight("price") + ratingScore * weight("rating") + popularScore * weight("popular");

    const reasons = [];
    if (areas.length > 0 && inArea) reasons.push("inArea");
    if (prefs.budgetMax != null && withinBudget) reasons.push("withinBudget");
    return { school, pkg, total, score, inArea, withinBudget, reasons };
  });

  // Budget and area are the learner's hard preferences, so they group the results; the weighted score only orders
  // schools within a group. A school over budget never outranks one within it.
  scored.sort(
    (a, b) =>
      Number(b.withinBudget) - Number(a.withinBudget) ||
      Number(b.inArea) - Number(a.inArea) ||
      b.score - a.score ||
      a.total - b.total
  );

  // Label the stand-outs among the results rather than in absolute terms.
  const cheapest = Math.min(...scored.map((entry) => entry.total));
  const bestRated = scored.reduce((best, entry) =>
    weightedRating(entry.school.google, mean) > weightedRating(best.school.google, mean) ? entry : best
  );
  for (const entry of scored) {
    if (entry.total === cheapest) entry.reasons.push("lowestPrice");
    if (entry === bestRated) entry.reasons.push("topRated");
  }
  return scored;
}

export function readMatchPrefs() {
  try {
    const raw = window.localStorage.getItem(MATCH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeMatchPrefs(prefs) {
  try {
    window.localStorage.setItem(MATCH_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Matching still works for this visit without saving.
  }
}
