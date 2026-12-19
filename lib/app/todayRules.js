import {HOURS_STAGES, minimumMinutes} from './jpjRequirements.js';

// The rules behind each "Today at <school>" line. The server command and the screens the lines link to both use
// these, so a count on the card is the number of rows the linked filter shows. A row has the Pipeline row shape:
// {stage, registrationStatus, registrationVerified, firstStagePaid, intakeId, hold, completed, licenceClass,
//  hours, ldl: {expiresOn}, awaitingSince}.
export const UNFINISHED_AFTER_HOURS = 48;
export const LDL_SOON_DAYS = 60;
const DAY = 86400000;

// Calendar date in Malaysia (UTC+8, no daylight saving), as YYYY-MM-DD.
export const malaysiaDate = now => new Date(+new Date(now) + 8 * 3600000).toISOString().slice(0, 10);
export const addDays = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10);

export const registrationSubmitted = row => row.registrationStatus === 'submitted';

// Accepted, registration not yet submitted, and accepted at least 48 hours ago.
export function registrationUnfinished(row, now) {
  if (!row.awaitingSince || ['submitted', 'verified'].includes(row.registrationStatus)) return false;
  return +new Date(now) - Date.parse(row.awaitingSince) >= UNFINISHED_AFTER_HOURS * 3600000;
}

// LDL expiry date from today up to 60 days ahead, for a learner who has not finished.
export function ldlExpiringSoon(row, now) {
  const expires = row.ldl?.expiresOn, today = malaysiaDate(now);
  return Boolean(expires) && !row.completed && row.stage !== 'pdl' && expires >= today && expires <= addDays(today, LDL_SOON_DAYS);
}

// Ready for the next step: verified and paid but not yet in a KPP01 week, or enough practical hours logged for the
// stage's milestone. Learners on hold are never "ready".
export function readyForNextStep(row) {
  if (row.hold || row.completed) return false;
  if (row.stage === 'registered') return row.registrationVerified && row.firstStagePaid && !row.intakeId;
  if (HOURS_STAGES.includes(row.stage)) {
    const need = minimumMinutes(row.stage, row.licenceClass);
    return need !== null && (row.hours?.[row.stage] || 0) >= need;
  }
  return false;
}

// The stage payable now, as on the Payments screen: the first unpaid stage once every earlier stage is paid, and only
// for a verified registration. No due dates are invented.
export function payableStage({stages, receivedSen, registrationVerified}) {
  if (!registrationVerified || !Array.isArray(stages)) return null;
  for (const stage of stages) {
    const paid = stage.amountSen > 0 && (receivedSen[stage.id] || 0) >= stage.amountSen;
    if (!paid) return stage;
  }
  return null;
}

// Saturday and Sunday of this weekend (on a weekday, the coming weekend), as Malaysian dates.
export function thisWeekend(now) {
  const today = malaysiaDate(now), weekday = new Date(today + 'T00:00:00Z').getUTCDay();
  const saturday = weekday === 0 ? addDays(today, -1) : addDays(today, 6 - weekday);
  return {saturday, sunday: addDays(saturday, 1)};
}

// A KPP01 batch's learners as the Pipeline shows them: rows whose enrolment holds that class.
export const inBatch = (row, classId) => row.intakeId === classId;

// Waiting for a KPP01 class: verified, stage 1 paid, not on hold, no class yet (as on the KPP01 stage view).
export const waitingForClass = row => Boolean(row.registrationVerified && row.firstStagePaid && !row.hold && !row.intakeId && !row.completed && ['registered', 'kpp01_theory'].includes(row.stage));
