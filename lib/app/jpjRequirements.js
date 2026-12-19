// JPJ figures used by the pipeline stage views. Source: the JPJ KPP Gabungan FAQ and handbook, as supplied in the
// revision-3 handoff (13 Nov 2026). Metro must still confirm how it applies them locally (TO_CONFIRM in the docs).
// Car classes are D and DA; motorcycle classes are B2 and BFULL.
const MOTORCYCLE = ['B2', 'BFULL'];
export const vehicleKind = licenceClass => MOTORCYCLE.includes(licenceClass) ? 'motorcycle' : 'car';
// Computer test pass marks by number of questions: 42/50 (car or motorcycle) and 56/70 (combined test).
export const COMPUTER_TESTS = { 50: { total: 50, pass: 42 }, 70: { total: 70, pass: 56 } };
export const computerTestPassed = (score, total) => Number.isInteger(score) && Boolean(COMPUTER_TESTS[total]) && score >= 0 && score <= total && score >= COMPUTER_TESTS[total].pass;
// Minimum practical hours, in minutes, per stage and vehicle kind.
const MINUTES = { kpp02: { car: 330, motorcycle: 570 }, kpp03: { car: 600, motorcycle: 360 }, qti: { car: 30, motorcycle: 30 } };
export const HOURS_STAGES = Object.keys(MINUTES);
export function minimumMinutes(stage, licenceClass) { return MINUTES[stage]?.[vehicleKind(licenceClass)] ?? null; }
export const LDL_VALID_YEARS = 2;
export const LDL_WARNING_DAYS = 90;
export function ldlExpiry(issuedOn) { // issuedOn: YYYY-MM-DD, returns the date two years on (same day, 29 Feb falls to 28 Feb)
  const [y, m, d] = issuedOn.split('-').map(Number), target = new Date(Date.UTC(y + LDL_VALID_YEARS, m - 1, d));
  if (target.getUTCMonth() !== m - 1) target.setUTCDate(0);
  return target.toISOString().slice(0, 10);
}
export function ldlStatus(expiresOn, now = new Date()) {
  if (!expiresOn) return 'unknown';
  const days = Math.floor((Date.parse(expiresOn) - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / 86400000);
  return days < 0 ? 'expired' : days <= LDL_WARNING_DAYS ? 'expiring' : 'valid';
}
export const FAIL_REASONS = ['below_pass_mark', 'failed_circuit', 'failed_road', 'absent', 'other'];
export const hoursLabel = minutes => `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ''}`;
