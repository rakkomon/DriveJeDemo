import {readStaffInTransaction} from './booking.js';
import {requireValue} from '../errors.js';
import {perfCommand} from '../perf.js';
import {validId} from '../rules/staff.js';
import {operationalRecord} from '../operationalRecord.js';
import {logSummaryMissing, usableSummary} from '../enrolmentSummary.js';
import {waitingForClass} from '../../app/todayRules.js';
import {availabilityOptions, parseSlot, sortSlots} from '../../app/availability.js';
import {DEFAULT_SPAN, addDays, malaysiaDate, malaysiaTime, mondayOf, pickHours, validDate, weekDays} from '../../app/schoolHours.js';

// Read-only weekly calendar for one school: opening hours, closed days and holidays, and the week's classes.
// School admins only (the office uses that role); instructors are refused by readStaffInTransaction.
const stamp = v => v?.toDate?.() || (v ? new Date(v) : null);
const hourOf = time => Number(time.slice(0, 2)), ceilHour = time => Number(time.slice(0, 2)) + (time.slice(3) === '00' ? 0 : 1);

export const scheduleWeek = perfCommand('scheduleWeek', week);
async function week({db, actor, weekStart = null, now = new Date()}) {
  requireValue(weekStart === null || weekStart === undefined || validDate(weekStart), 'invalidRequest');
  const monday = mondayOf(weekStart || malaysiaDate(now)), thisWeek = mondayOf(malaysiaDate(now));
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const schoolId = actor.schoolId, from = new Date(monday + 'T00:00:00+08:00'), to = new Date(addDays(monday, 7) + 'T00:00:00+08:00');
    const [hoursDocs, classDocs, enrolmentDocs] = await Promise.all([
      tx.get(db.collection(`schools/${schoolId}/hours`).limit(10)),
      tx.get(db.collection(`schools/${schoolId}/classes`).where('start', '>=', from).where('start', '<', to).limit(200)),
      tx.get(db.collection('enrolments').where('schoolId', '==', schoolId).limit(100)),
    ]);
    const hours = pickHours(hoursDocs.docs), days = weekDays(monday, hours);
    // Learners waiting for a class (verified, stage 1 paid, no class), with the times they gave. Read-only:
    // placement stays automatic. The registration is read only for records without a summary.
    const visible = enrolmentDocs.docs.filter(d => operationalRecord(d.data()) && !['declined', 'awaitingSchool'].includes(d.data().status));
    const summaries = visible.map(d => usableSummary(d.data()));
    logSummaryMissing('scheduleWeek', summaries.filter(s => !s).length);
    const registrations = await Promise.all(visible.map((d, i) => summaries[i] ? null : tx.get(db.doc(`registrations/${d.id}`))));
    const waiting = visible.map((d, i) => {
      const e = d.data(), status = summaries[i] ? summaries[i].registrationStatus : registrations[i].data()?.status || null;
      return {id: d.id, e, row: {stage: e.currentStage || 'registered', registrationVerified: status === 'verified', firstStagePaid: Boolean(e.firstStagePaid),
        hold: Boolean(e.pipelineHold), intakeId: e.intakeId || null, completed: e.status === 'completed'}};
    }).filter(x => waitingForClass(x.row)).map(({id, e}) => ({id, name: e.learner?.fullName || '', licenceClass: e.licenceClass || '',
      waitingSince: (stamp(e.firstPaidAt) || stamp(e.updatedAt))?.toISOString() || null, preferredTimes: sortSlots(e.preferredTimes)}))
      .sort((a, b) => String(a.waitingSince).localeCompare(String(b.waitingSince)) || a.name.localeCompare(b.name));
    // "N waiting learners free" on an open day: learners who gave at least one time on that weekday.
    days.forEach(day => { day.waitingFree = day.open ? waiting.filter(w => w.preferredTimes.some(s => parseSlot(s).day === day.day)).length : 0; });
    const classes = classDocs.docs.map(d => ({id: d.id, ...d.data()})).filter(c => c.schoolId === schoolId && stamp(c.start))
      .map(c => {
        const start = stamp(c.start), end = stamp(c.end) || new Date(+start + 3600000);
        return {id: c.id, type: c.type || 'Class', name: typeof c.name === 'string' && c.name.trim() ? c.name.trim() : null,
          date: malaysiaDate(start), endDate: malaysiaDate(end), start: start.toISOString(), end: end.toISOString(), startTime: malaysiaTime(start), endTime: malaysiaTime(end),
          capacity: c.capacity || 0, reserved: c.reservedCount || 0, status: c.status || 'open'};
      }).sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
    // Hour rows run from the earliest opening to the latest closing; a class outside them widens the grid.
    const spans = hours ? Object.values(hours.weekly).filter(Boolean) : [DEFAULT_SPAN];
    const times = [...spans, ...classes.map(c => [c.startTime, c.date === c.endDate ? c.endTime : '23:59'])];
    const startHour = Math.min(...times.map(s => hourOf(s[0]))), endHour = Math.max(...times.map(s => ceilHour(s[1])));
    return {weekStart: monday, thisWeek, prevWeek: addDays(monday, -7), nextWeek: addDays(monday, 7), today: malaysiaDate(now),
      hoursSet: Boolean(hours), grid: {startHour, endHour: Math.min(24, Math.max(endHour, startHour + 1))}, days, classes,
      waiting, availability: availabilityOptions(hours), bounded: classDocs.size === 200 || enrolmentDocs.size === 100};
  }, {readOnly: true});
}

// Who is in one class: the learners whose enrolment holds this class (enrolments/{id}.intakeId), with the same
// visibility as the Pipeline screen, so the list equals Pipeline filtered to the batch (?batch=<classId>).
export const scheduleClass = perfCommand('scheduleClass', classDetail);
async function classDetail({db, actor, classId}) {
  requireValue(validId(classId), 'invalidRequest');
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const schoolId = actor.schoolId, ref = db.doc(`schools/${schoolId}/classes/${classId}`);
    const [saved, enrolmentDocs] = await Promise.all([tx.get(ref), tx.get(db.collection('enrolments').where('schoolId', '==', schoolId).where('intakeId', '==', classId).limit(200))]);
    const c = saved.data();
    requireValue(c?.schoolId === schoolId, 'notFound', 404);
    const start = stamp(c.start), end = stamp(c.end) || new Date(+start + 3600000);
    // Instructor and vehicle are shown only when the class record names them (classes do not store them yet).
    const [instructor, vehicle] = await Promise.all([
      validId(c.instructorUid) ? tx.get(db.doc(`schools/${schoolId}/staff/${c.instructorUid}`)) : null,
      validId(c.vehicleId) ? tx.get(db.doc(`schools/${schoolId}/vehicles/${c.vehicleId}`)) : null,
    ]);
    const visible = enrolmentDocs.docs.filter(d => operationalRecord(d.data()) && !['declined', 'awaitingSchool'].includes(d.data().status));
    let missing = 0;
    const learners = await Promise.all(visible.map(async d => {
      const e = d.data(), stages = Array.isArray(e.snapshot?.stages) ? e.snapshot.stages : [];
      let summary = usableSummary(e);
      if (!summary) {
        missing += 1;
        const balances = await tx.get(d.ref.collection('stageBalances'));
        const received = Object.fromEntries(balances.docs.map(b => [b.id, b.data().receivedSen || 0]));
        summary = {paidStageCount: stages.filter(s => s.amountSen > 0 && (received[s.id] || 0) >= s.amountSen).length};
      }
      return {id: d.id, name: e.learner?.fullName || '', licenceClass: e.licenceClass || '', stage: e.currentStage || 'registered',
        hold: Boolean(e.pipelineHold), completed: e.status === 'completed',
        payment: {paidStages: summary.paidStageCount || 0, stages: stages.length, status: !stages.length ? 'none' : summary.paidStageCount >= stages.length ? 'paid' : summary.paidStageCount > 0 ? 'part' : 'unpaid'}};
    }));
    logSummaryMissing('scheduleClass', missing);
    const staff = instructor?.data(), car = vehicle?.data();
    return {class: {id: classId, type: c.type || 'Class', name: typeof c.name === 'string' && c.name.trim() ? c.name.trim() : null,
      date: malaysiaDate(start), endDate: malaysiaDate(end), start: start.toISOString(), end: end.toISOString(), startTime: malaysiaTime(start), endTime: malaysiaTime(end),
      capacity: c.capacity || 0, reserved: c.reservedCount || 0, status: c.status || 'open',
      instructor: staff?.name || null, vehicle: car ? [car.registration, car.model].filter(Boolean).join(' · ') || null : null},
    learners: learners.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)), bounded: enrolmentDocs.size === 200};
  }, {readOnly: true});
}

// The availability choices for a learner booking at a school: computed from its opening hours, nothing else.
// No sign-in needed (the booking page shows it before sign-in); only bookable schools answer.
export async function bookingAvailability({db, schoolId}) {
  requireValue(validId(schoolId), 'invalidRequest');
  const [school, hours] = await Promise.all([db.doc(`schools/${schoolId}`).get(), db.collection(`schools/${schoolId}/hours`).limit(10).get()]);
  const s = school.data();
  requireValue(s?.listed === true && s?.partnerStatus === 'partner' && s?.portal?.status === 'active', 'schoolUnavailable', 404);
  const picked = pickHours(hours.docs);
  return {hoursSet: Boolean(picked), options: availabilityOptions(picked)};
}
