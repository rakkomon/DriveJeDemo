import {readStaffInTransaction} from './booking.js';
import {operationalRecord} from '../operationalRecord.js';
import {PIPELINE_STAGES} from '../../app/pipelineStages.js';
import {perfCommand} from '../perf.js';
import {logSummaryMissing, usableSummary} from '../enrolmentSummary.js';

// Overview numbers for one school, computed only from records that exist. Anything DriveJe does not record yet
// (listing views, bookings started on the website, lesson counts, revenue trends) is listed in `notTracked` and the
// screen says so; no figure is estimated or invented. Admin only, because it includes money.
const DAY = 86400000;
const stamp = v => v?.toDate?.() || (v ? new Date(v) : null);
const LIMIT = 100;
export const NOT_TRACKED = ['listingViews', 'bookingStarted', 'lessonsBooked', 'revenueTrend'];
export const portalOverview = perfCommand('portalOverview', overview);
async function overview({db, actor, now = new Date()}) {
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const schoolId = actor.schoolId;
    const [bookingDocs, enrolmentDocs, classDocs] = await Promise.all([
      tx.get(db.collection('bookings').where('schoolId', '==', schoolId).limit(LIMIT)),
      tx.get(db.collection('enrolments').where('schoolId', '==', schoolId).limit(LIMIT)),
      tx.get(db.collection(`schools/${schoolId}/classes`).orderBy('start').limit(LIMIT)),
    ]);
    const bookings = bookingDocs.docs.filter(d => operationalRecord(d.data())).map(d => ({id: d.id, ...d.data(), createdAt: stamp(d.data().createdAt)}))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const enrolments = enrolmentDocs.docs.filter(d => operationalRecord(d.data()) && !['declined', 'awaitingSchool'].includes(d.data().status)).map(d => ({id: d.id, ref: d.ref, ...d.data()}));
    // The enrolment summary replaces two reads per learner; records without one are read the old way.
    let missing = 0;
    const extra = await Promise.all(enrolments.map(async e => {
      const summary = usableSummary(e);
      if (summary) return {verified: summary.registrationStatus === 'verified', received: summary.receivedSen};
      missing += 1;
      const [registration, balances] = await Promise.all([tx.get(db.doc(`registrations/${e.id}`)), tx.get(e.ref.collection('stageBalances'))]);
      return {verified: registration.data()?.status === 'verified', received: balances.docs.reduce((n, b) => n + (Number.isSafeInteger(b.data().receivedSen) ? b.data().receivedSen : 0), 0)};
    }));
    logSummaryMissing('portalOverview', missing);
    const by = status => bookings.filter(b => b.status === status).length;
    const accepted = by('accepted'), declined = by('declined');
    const weekAgo = +now - 7 * DAY;
    const stageCounts = Object.fromEntries(PIPELINE_STAGES.map(([key]) => [key, 0])), classCounts = {};
    enrolments.forEach(e => {
      const stage = Object.hasOwn(stageCounts, e.currentStage || 'registered') ? (e.currentStage || 'registered') : 'registered';
      stageCounts[stage] += 1; classCounts[e.licenceClass || '—'] = (classCounts[e.licenceClass || '—'] || 0) + 1;
    });
    let total = 0;
    enrolments.forEach(e => { if (Array.isArray(e.snapshot?.stages)) total += e.snapshot.stages.reduce((n, s) => n + (Number.isSafeInteger(s.amountSen) ? s.amountSen : 0), 0); });
    const collected = extra.reduce((n, x) => n + x.received, 0);
    return {
      bounded: [bookingDocs, enrolmentDocs, classDocs].some(q => q.size === LIMIT),
      requests: {
        total: bookings.length, requested: by('requested'), accepted, declined,
        lastSevenDays: bookings.filter(b => b.createdAt && +b.createdAt >= weekAgo).length,
        acceptanceRate: accepted + declined ? Math.round(accepted / (accepted + declined) * 100) : null,
        recent: bookings.slice(0, 5).map(b => ({id: b.id, name: b.contact?.fullName || '', licenceClass: b.snapshot?.licenceClass || '', status: b.status, totalSen: b.snapshot?.totalSen ?? null, createdAt: b.createdAt?.toISOString() || null, enrolmentId: b.enrolmentId || null})),
      },
      funnel: [
        ['requested', bookings.length], ['accepted', accepted], ['registrationVerified', extra.filter(x => x.verified).length],
        ['firstStagePaid', enrolments.filter(e => e.firstStagePaid).length], ['placed', enrolments.filter(e => e.intakeId).length],
      ].map(([key, count]) => ({key, count})),
      learners: enrolments.length,
      byStage: PIPELINE_STAGES.map(([key]) => ({key, count: stageCounts[key]})),
      byClass: Object.entries(classCounts).map(([licenceClass, count]) => ({licenceClass, count})).sort((a, b) => b.count - a.count),
      money: {collectedSen: collected, outstandingSen: Math.max(0, total - collected), learnersWithBalance: enrolments.filter((e, i) => Array.isArray(e.snapshot?.stages) && e.snapshot.stages.reduce((n, s) => n + (s.amountSen || 0), 0) > extra[i].received).length},
      upcoming: classDocs.docs.map(d => ({id: d.id, ...d.data(), start: stamp(d.data().start)})).filter(c => c.start && +c.start >= +now && +c.start <= +now + 7 * DAY && c.status !== 'closed')
        .map(c => ({id: c.id, start: c.start.toISOString(), capacity: c.capacity, reserved: c.reservedCount || 0, status: c.status})),
      notTracked: NOT_TRACKED,
    };
  }, {readOnly: true});
}
