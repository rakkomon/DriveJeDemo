import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {seedLocalFixtures} from '../../scripts/portal-local-fixtures.mjs';
import {seedMetroDemo} from '../../scripts/portal-local-scenarios.mjs';
import {bookingAvailability, scheduleClass, scheduleWeek} from '../../lib/server/commands/schedule.js';
import {listBookings, requestBooking} from '../../lib/server/commands/booking.js';
import {pipelineOverview} from '../../lib/server/commands/pipeline.js';
import {inBatch, waitingForClass} from '../../lib/app/todayRules.js';
import {updateClass} from '../../lib/server/commands/setup.js';
import {recordPayment} from '../../lib/server/commands/payments.js';
import {saveSetup} from '../../lib/server/commands/setup.js';
import {addDays, malaysiaDate, thisWeekend} from '../../lib/app/todayRules.js';

// Metro demo scenario seeded for the day the test runs: its dates are relative to today (Malaysia time).
const projectId = 'demo-driveje';
const schoolId = 'metro-puchong';
const actor = {uid: 'local-admin', schoolId, role: 'schoolAdmin', authVersion: 1};
const other = {uid: 'local-other', schoolId: 'other-school', role: 'schoolAdmin', authVersion: 1};
const instructor = {uid: 'local-instructor', schoolId, role: 'instructor', authVersion: 1};
const now = new Date();
const saturday = thisWeekend(now).saturday, monday = addDays(saturday, -5);
let seeded;
const clearAuth = () => fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`, {method: 'DELETE'});
let env, context, db;

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:8080' && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  env = await initializeTestEnvironment({projectId, firestore: {host: '127.0.0.1', port: 8080}});
  await env.clearFirestore(); await clearAuth();
  context = await seedLocalFixtures({generateDefaultClasses: false});
  db = context.db;
  seeded = await seedMetroDemo({...context, now});
});
after(async () => { await context?.close(); await env.clearFirestore(); await env.cleanup(); await clearAuth(); });

test('the week calendar shows this weekend and next weekend with their seat counts, on Metro\'s demo hours', async () => {
  const week = await scheduleWeek({db, actor, now});
  assert.deepEqual([week.weekStart, week.thisWeek, week.prevWeek, week.nextWeek, week.today], [monday, monday, addDays(monday, -7), addDays(monday, 7), malaysiaDate(now)]);
  assert.equal(week.hoursSet, true); // fictional demo hours: Mon-Fri 09:00-18:00, Sat-Sun 08:00-17:00
  assert.deepEqual(week.grid, {startHour: 8, endHour: 18});
  assert.deepEqual(week.days.map(d => d.open.join('-')), [...Array(5).fill('09:00-18:00'), '08:00-17:00', '08:00-17:00']);
  assert.ok(week.days.every(d => !d.closed && !d.holiday));
  const sunday = addDays(saturday, 1);
  assert.deepEqual(week.classes.map(c => [c.id, c.type, c.date, c.startTime, c.endTime, c.reserved, c.capacity]),
    [['kpp01-' + saturday, 'KPP01', saturday, '10:00', '16:00', 7, 10], ['kpp01-' + sunday, 'KPP01', sunday, '10:00', '16:00', 0, 10]]);
  assert.equal(seeded.thisWeekendClassId, 'kpp01-' + saturday);
  const next = await scheduleWeek({db, actor, weekStart: addDays(monday, 7), now});
  assert.deepEqual(next.classes.map(c => [c.id, c.reserved]), [[seeded.nextWeekendClassId, 4], ['kpp01-' + addDays(saturday, 8), 0]]);

  // Every week of the scenario's 8-week calendar: 16 Saturday/Sunday classes of 10 seats, seat counts as stored.
  const stored = (await db.collection(`schools/${schoolId}/classes`).get()).docs.map(d => ({id: d.id, ...d.data()}));
  const seen = [];
  for (let week = addDays(monday, -42); week <= addDays(monday, 7); week = addDays(week, 7)) {
    const result = await scheduleWeek({db, actor, weekStart: week, now});
    assert.equal(result.weekStart, week);
    seen.push(...result.classes);
  }
  assert.equal(seen.length, 16);
  assert.deepEqual(seen.map(c => c.id).sort(), stored.map(c => c.id).sort());
  for (const c of seen) {
    const doc = stored.find(s => s.id === c.id), seats = await db.collection(`schools/${schoolId}/classes/${c.id}/seats`).count().get();
    assert.deepEqual([c.reserved, c.capacity, c.status], [doc.reservedCount, doc.capacity, doc.status]);
    assert.equal(c.reserved, seats.data().count, c.id);
  }
  // The scenario's full class: the Sunday six weekends ago, 10 of 10 seats.
  assert.deepEqual(seen.filter(c => c.reserved === c.capacity).map(c => c.id), ['kpp01-' + addDays(saturday, -41)]);
  // Any day of the week gives the same Monday; a bad date is refused.
  assert.equal((await scheduleWeek({db, actor, weekStart: addDays(monday, 3), now})).weekStart, monday);
  await assert.rejects(scheduleWeek({db, actor, weekStart: '2026-11-31', now}), {code: 'invalidRequest'});
});

test('another school sees none of Metro\'s classes; its own hours grey out closed days and holidays', async () => {
  assert.deepEqual((await scheduleWeek({db, actor: other, now})).classes, []);
  const weekly = {mon: ['09:00', '17:00'], tue: ['09:00', '17:00'], wed: ['09:00', '17:00'], thu: ['09:00', '17:00'], fri: ['09:00', '17:00'], sat: ['08:00', '13:00'], sun: null};
  await saveSetup({db, actor: other, idempotencyKey: 'schedule-other-hours-1', now,
    payload: {kind: 'hours', id: 'hours', revision: 0, data: {weekly, closures: [addDays(monday, 4)], holidayPolicy: 'Closed on public holidays', lessonMinutes: 60}}});
  const week = await scheduleWeek({db, actor: other, now});
  assert.equal(week.hoursSet, true);
  assert.deepEqual(week.grid, {startHour: 8, endHour: 17});
  assert.deepEqual(week.days.map(d => [d.day, d.open?.join('-') || null, d.closed, d.holiday]), [
    ['mon', '09:00-17:00', false, false], ['tue', '09:00-17:00', false, false], ['wed', '09:00-17:00', false, false], ['thu', '09:00-17:00', false, false],
    ['fri', null, false, true], ['sat', '08:00-13:00', false, false], ['sun', null, true, false]]);
  // Metro's calendar is unchanged by the other school's hours.
  assert.deepEqual((await scheduleWeek({db, actor, now})).days.map(d => d.open?.join('-')), [...Array(5).fill('09:00-18:00'), '08:00-17:00', '08:00-17:00']);
});

test('an instructor is refused', async () => {
  await assert.rejects(scheduleWeek({db, actor: instructor, now}), {code: 'schoolAdminRequired'});
  await assert.rejects(scheduleWeek({db, actor: {...actor, schoolId: 'other-school'}, now}), {code: 'notSchoolStaff'});
});

test('each class panel lists exactly the learners Pipeline shows for that batch', async () => {
  const pipeline = await pipelineOverview({db, actor, now});
  assert.equal(pipeline.bounded, false);
  const classes = (await db.collection(`schools/${schoolId}/classes`).get()).docs.map(d => d.id);
  let seated = 0;
  for (const id of classes) {
    const panel = await scheduleClass({db, actor, classId: id});
    const batch = pipeline.rows.filter(r => inBatch(r, id));
    assert.deepEqual(panel.learners.map(l => l.id).sort(), batch.map(r => r.id).sort(), id);
    for (const learner of panel.learners) {
      const row = batch.find(r => r.id === learner.id);
      assert.deepEqual([learner.name, learner.licenceClass, learner.stage, learner.hold, learner.completed], [row.name, row.licenceClass, row.stage, row.hold, row.completed]);
      assert.ok(['paid', 'part', 'unpaid'].includes(learner.payment.status));
      assert.equal(learner.payment.status === 'unpaid', !row.firstStagePaid);
    }
    assert.equal(panel.class.id, id);
    assert.deepEqual([panel.class.instructor, panel.class.vehicle], [null, null]); // classes store neither yet
    seated += panel.learners.length;
  }
  // The full class six weekends ago: 10 learners, one per seat; every scenario learner with a class appears once.
  const full = await scheduleClass({db, actor, classId: seeded.fullClass.id});
  assert.deepEqual([full.class.reserved, full.class.capacity, full.learners.length], [10, 10, 10]);
  // This weekend (7) and next weekend (4): learners at their real KPP01 stage, as in Pipeline.
  for (const [id, count] of [[seeded.thisWeekendClassId, 7], [seeded.nextWeekendClassId, 4]]) {
    const panel = await scheduleClass({db, actor, classId: id});
    assert.deepEqual([panel.class.reserved, panel.learners.length], [count, count], id);
    assert.ok(panel.learners.every(l => l.stage === 'kpp01_theory' && !l.completed), id);
  }
  assert.equal(seated, pipeline.rows.filter(r => r.intakeId).length);
  assert.ok(seated > 10);
});

test('a class panel is school-scoped and refused to instructors', async () => {
  await assert.rejects(scheduleClass({db, actor: other, classId: seeded.fullClass.id}), {code: 'notFound'});
  await assert.rejects(scheduleClass({db, actor: instructor, classId: seeded.thisWeekendClassId}), {code: 'schoolAdminRequired'});
  await assert.rejects(scheduleClass({db, actor, classId: '../x'}), {code: 'invalidRequest'});
  await assert.rejects(scheduleClass({db, actor, classId: 'kpp01-2030-01-05'}), {code: 'notFound'});
});

// Runs last: it fills the remaining KPP01 seats and pays one learner, so that learner waits for a class.
test('learners waiting for a class: verified, stage 1 paid, no class; with their times and per-day free counts', async () => {
  const before = await scheduleWeek({db, actor, now});
  const pipeline = await pipelineOverview({db, actor, now});
  assert.deepEqual(before.waiting.map(w => w.id), pipeline.rows.filter(waitingForClass).map(r => r.id)); // metro-demo: everyone paid is placed
  assert.deepEqual(before.waiting, []);
  assert.ok(before.days.every(d => d.waitingFree === 0));

  // No free seat anywhere ahead: empty future classes are closed, the others are capped at their seats.
  for (const doc of (await db.collection(`schools/${schoolId}/classes`).get()).docs) {
    const c = doc.data();
    if (c.start.toDate() <= now || c.status !== 'open') continue;
    await updateClass({db, actor, now, payload: {id: doc.id, revision: c.revision, capacity: Math.max(1, c.reservedCount), status: c.reservedCount ? 'open' : 'closed'}});
  }
  const verified = pipeline.rows.find(r => r.registrationVerified && !r.firstStagePaid && !r.hold && !r.intakeId);
  const enrolment = (await db.doc(`enrolments/${verified.id}`).get()).data();
  await db.doc(`enrolments/${verified.id}`).update({preferredTimes: ['sat:morning', 'tue:evening', 'sat:morning']});
  const stage = enrolment.snapshot.stages[0];
  await recordPayment({db, actor, now, idempotencyKey: 'schedule-waiting-pay-1', payload: {id: verified.id, stageId: stage.id, amountSen: stage.amountSen, action: 'record', method: 'cash', reference: 'schedule-test'}});
  assert.equal((await db.doc(`schools/${schoolId}/seatAssignments/${verified.id}`).get()).data().status, 'waitlisted');

  const after = await scheduleWeek({db, actor, now});
  const rows = (await pipelineOverview({db, actor, now})).rows.filter(waitingForClass);
  assert.deepEqual(after.waiting.map(w => w.id), rows.map(r => r.id));
  assert.deepEqual(after.waiting.map(w => [w.id, w.name, w.licenceClass, w.preferredTimes, w.waitingSince]),
    [[verified.id, verified.name, verified.licenceClass, ['tue:evening', 'sat:morning'], now.toISOString()]]);
  assert.deepEqual(after.days.map(d => [d.day, d.waitingFree]), [['mon', 0], ['tue', 1], ['wed', 0], ['thu', 0], ['fri', 0], ['sat', 1], ['sun', 0]]);
  // Read-only: the calendar changed no seat or class.
  assert.deepEqual(after.classes, (await scheduleWeek({db, actor, now})).classes);
  assert.deepEqual((await scheduleWeek({db, actor: other, now})).waiting, []);
});

// Runs after the calendar tests: it changes Metro's opening hours.
test('availability follows the opening hours: seeded times, options, Inbox chips, and the server refusal', async () => {
  // metro-demo learners carry fictional times inside Metro's fictional demo hours.
  const inbox = await listBookings({db, actor, status: 'requested'});
  const seeded = inbox.bookings.filter(b => b.preferredTimes.length);
  assert.ok(seeded.length >= 4);
  assert.ok(seeded.every(b => b.preferredTimes.every(s => inbox.availability.some(r => r.windows.some(w => w.slot === s)))));
  assert.equal(inbox.availability.length, 7);
  const enrolments = (await db.collection('enrolments').where('schoolId', '==', schoolId).get()).docs.map(d => d.data());
  assert.ok(enrolments.filter(e => e.preferredTimes?.length).length >= 36);

  const weekly = {mon: ['09:00', '18:00'], tue: ['09:00', '18:00'], wed: null, thu: ['09:00', '18:00'], fri: ['09:00', '18:00'], sat: ['08:00', '12:00'], sun: ['08:00', '16:00']};
  await saveSetup({db, actor, idempotencyKey: 'schedule-metro-hours-1', now, payload: {kind: 'hours', id: 'hours', revision: 1, data: {weekly, closures: [], holidayPolicy: 'Closed on public holidays', lessonMinutes: 60}}});
  const {hoursSet, options} = await bookingAvailability({db, schoolId});
  assert.equal(hoursSet, true);
  assert.deepEqual(options.map(r => r.day), ['mon', 'tue', 'thu', 'fri', 'sat', 'sun']);
  assert.deepEqual(options.find(r => r.day === 'sat').windows.map(w => [w.slot, w.start, w.end]), [['sat:morning', '08:00', '12:00']]);
  await assert.rejects(bookingAvailability({db, schoolId: 'no-such-school'}), {code: 'schoolUnavailable'});

  // A new learner books: a Wednesday or Saturday-afternoon time is refused, Saturday morning is accepted.
  const uid = 'schedule-new-learner';
  await db.doc(`learnerProfiles/${uid}`).set({complete: true, fullName: 'Nadia Contoh', phoneE164: '+60100009999'});
  const version = (await db.collection(`schools/${schoolId}/packageVersions`).where('packageId', '==', 'da').where('published', '==', true).get()).docs
    .find(d => d.data().name === 'Automatic Car Licence');
  const payload = times => ({schemaVersion: 2, schoolId, packageId: 'da', packageVersionId: version.id, consentVersion: version.data().consentVersion, preferredTimes: times});
  const learner = {uid, emailVerified: true};
  await assert.rejects(requestBooking({db, actor: learner, payload: payload(['wed:morning']), idempotencyKey: 'schedule-book-wed-0001', now}), {code: 'availabilityOutsideHours'});
  await assert.rejects(requestBooking({db, actor: learner, payload: payload(['sat:afternoon', 'mon:morning']), idempotencyKey: 'schedule-book-sat-0001', now}), {code: 'availabilityOutsideHours'});
  await assert.rejects(requestBooking({db, actor: learner, payload: payload(['sat:noon']), idempotencyKey: 'schedule-book-bad-0001', now}), {code: 'invalidRequest'});
  const booked = await requestBooking({db, actor: learner, payload: payload(['sat:morning', 'mon:afternoon', 'sat:morning']), idempotencyKey: 'schedule-book-ok-00001', now});
  assert.deepEqual((await db.doc(`bookings/${booked.bookingId}`).get()).data().preferredTimes, ['mon:afternoon', 'sat:morning']);
  assert.deepEqual((await db.doc(`enrolments/${booked.enrolmentId}`).get()).data().preferredTimes, ['mon:afternoon', 'sat:morning']);
  const row = (await listBookings({db, actor, status: 'requested'})).bookings.find(b => b.id === booked.bookingId);
  assert.deepEqual(row.preferredTimes, ['mon:afternoon', 'sat:morning']);
  // Another school's Inbox shows none of it.
  assert.ok((await listBookings({db, actor: other, status: 'requested'})).bookings.every(b => b.id !== booked.bookingId));
});
