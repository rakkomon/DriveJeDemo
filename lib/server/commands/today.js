import {readStaffInTransaction} from './booking.js';
import {operationalRecord} from '../operationalRecord.js';
import {perfCommand} from '../perf.js';
import {logSummaryMissing, usableSummary} from '../enrolmentSummary.js';
import {ldlExpiringSoon, payableStage, readyForNextStep, registrationSubmitted, registrationUnfinished, thisWeekend} from '../../app/todayRules.js';

// "Today at <school>": what the office should act on now, each line linked to the screen and filter that lists the
// same records. Read-only, one school, school admins only (the office works under that role; instructors are refused
// by readStaffInTransaction). Counts come from the enrolment `summary`; records without one are read the old way.
const LIMIT = 100;
const stamp = v => v?.toDate?.() || (v ? new Date(v) : null);
const iso = v => { const d = stamp(v); return d && Number.isFinite(+d) ? d.toISOString() : null; };
export const TODAY_LINKS = {
  bookingsWaiting: '/portal/requests?status=requested',
  registrationsSubmitted: '/portal/pipeline/registered?filter=submitted',
  registrationsUnfinished: '/portal/pipeline/registered?filter=unfinished',
  stagePayable: '/portal/payments?tab=payable',
  ldlExpiring: '/portal/pipeline?filter=ldlExpiring',
  readyForNext: '/portal/pipeline?filter=ready',
  weekendClasses: '/portal/pipeline/kpp01_theory',
};

export const todayAtSchool = perfCommand('todayAtSchool', today);
async function today({db, actor, now = new Date()}) {
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const schoolId = actor.schoolId, {saturday, sunday} = thisWeekend(now);
    const from = new Date(saturday + 'T00:00:00+08:00'), to = new Date(+new Date(sunday + 'T00:00:00+08:00') + 86400000);
    const [bookingDocs, enrolmentDocs, classDocs] = await Promise.all([
      tx.get(db.collection('bookings').where('schoolId', '==', schoolId).where('status', '==', 'requested').limit(LIMIT)),
      tx.get(db.collection('enrolments').where('schoolId', '==', schoolId).limit(LIMIT)),
      tx.get(db.collection(`schools/${schoolId}/classes`).where('start', '>=', from).where('start', '<', to).limit(LIMIT)),
    ]);
    const waiting = bookingDocs.docs.map(d => d.data()).filter(b => operationalRecord(b) && b.schoolId === schoolId && b.status === 'requested');
    const oldest = waiting.map(b => stamp(b.createdAt)).filter(Boolean).sort((a, b) => a - b)[0] || null;

    const visible = enrolmentDocs.docs.filter(d => operationalRecord(d.data()) && !['declined', 'awaitingSchool'].includes(d.data().status));
    let missing = 0;
    const rows = await Promise.all(visible.map(async d => {
      const e = d.data(), summary = usableSummary(e);
      let registrationStatus, receivedSen;
      if (summary) ({registrationStatus, stageReceivedSen: receivedSen} = summary);
      else {
        missing += 1;
        const [registration, balances] = await Promise.all([tx.get(db.doc(`registrations/${d.id}`)), tx.get(d.ref.collection('stageBalances'))]);
        registrationStatus = registration.data()?.status || null;
        receivedSen = Object.fromEntries(balances.docs.map(b => [b.id, b.data().receivedSen || 0]));
      }
      const expiresOn = summary ? summary.ldlExpiresOn : e.ldl?.expiresOn || null;
      return {stage: e.currentStage || 'registered', registrationStatus, registrationVerified: registrationStatus === 'verified',
        firstStagePaid: Boolean(e.firstStagePaid), intakeId: e.intakeId || null, hold: Boolean(e.pipelineHold), completed: e.status === 'completed',
        licenceClass: e.licenceClass, hours: e.hours || {}, ldl: expiresOn ? {expiresOn} : null,
        awaitingSince: e.status === 'awaitingRegistration' ? iso(e.statusChangedAt) : null,
        payable: payableStage({stages: e.snapshot?.stages, receivedSen, registrationVerified: registrationStatus === 'verified'})};
    }));
    logSummaryMissing('todayAtSchool', missing);
    const payable = rows.filter(r => r.payable);
    const classes = classDocs.docs.map(d => ({id: d.id, ...d.data()})).filter(c => c.schoolId === schoolId && c.type === 'KPP01' && c.status !== 'closed')
      .map(c => ({id: c.id, start: iso(c.start), reserved: c.reservedCount || 0, capacity: c.capacity || 0})).sort((a, b) => a.start.localeCompare(b.start));
    const count = (key, n, extra = {}) => ({key, count: n, href: TODAY_LINKS[key], ...extra});
    const lines = [
      count('bookingsWaiting', waiting.length, {oldestAt: oldest?.toISOString() || null, oldestHours: oldest ? Math.max(0, Math.floor((+now - oldest) / 3600000)) : null}),
      count('registrationsSubmitted', rows.filter(registrationSubmitted).length),
      count('registrationsUnfinished', rows.filter(r => registrationUnfinished(r, now)).length),
      count('stagePayable', payable.length, {totalSen: payable.reduce((n, r) => n + r.payable.amountSen, 0)}),
      count('ldlExpiring', rows.filter(r => ldlExpiringSoon(r, now)).length),
      count('readyForNext', rows.filter(readyForNextStep).length),
      count('weekendClasses', classes.length, {saturday, sunday, seatsUsed: classes.reduce((n, c) => n + c.reserved, 0), capacity: classes.reduce((n, c) => n + c.capacity, 0), classes}),
    ];
    return {now: new Date(now).toISOString(), lines, allClear: lines.every(l => l.count === 0),
      bounded: [bookingDocs, enrolmentDocs, classDocs].some(q => q.size === LIMIT)};
  }, {readOnly: true});
}
