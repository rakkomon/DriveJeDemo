import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {seedLocalFixtures} from '../../scripts/portal-local-fixtures.mjs';
import {seedMetroDemo} from '../../scripts/portal-local-scenarios.mjs';
import {readRegistration, saveRegistration} from '../../lib/server/commands/registration.js';
import {whatsappNudge} from '../../lib/server/commands/nudges.js';
import {staffCopy} from '../../lib/portal/staffCopy.js';

// Learners -> Review registration on metro-demo: every learner the school accepted opens the staff review; a request
// that is not accepted yet (or was declined) points to its Inbox request. Staff never get the learner's message.
const projectId = 'demo-driveje';
const schoolId = 'metro-puchong';
const actor = {uid: 'local-admin', schoolId, role: 'schoolAdmin', authVersion: 1};
const clearAuth = () => fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`, {method: 'DELETE'});
let env, context, db, bookings;

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:8080' && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  env = await initializeTestEnvironment({projectId, firestore: {host: '127.0.0.1', port: 8080}});
  await env.clearFirestore(); await clearAuth();
  context = await seedLocalFixtures({generateDefaultClasses: false});
  db = context.db;
  await seedMetroDemo(context);
  bookings = (await db.collection('bookings').where('schoolId', '==', schoolId).get()).docs.map(d => ({id: d.id, ...d.data()}));
});
after(async () => { await context?.close(); await env.clearFirestore(); await env.cleanup(); await clearAuth(); });

test('every accepted metro-demo learner opens the staff review with fields, Verify and the WhatsApp picker', async () => {
  const accepted = bookings.filter(b => b.status === 'accepted');
  assert.equal(accepted.length, 30);
  const learnerText = new RegExp([staffCopy.en.regUnavailable, staffCopy.bm.regUnavailable].map(s => s.slice(0, 20)).join('|'));
  for (const booking of accepted) {
    const review = await readRegistration({db, actor, id: booking.enrolmentId, admin: true});
    assert.equal(review.pending, undefined, booking.enrolmentId);
    assert.ok(review.schema.fields.length > 0 && review.schema.fields.every(f => f.id && f.label.en), booking.enrolmentId);
    assert.ok(Number.isInteger(review.revision) && Array.isArray(review.missingFieldIds));
    assert.doesNotMatch(JSON.stringify(review), learnerText);
    // The template picker works for each of them (the server builds the link; only the template ID is audited).
    const nudge = await whatsappNudge({db, actor, admin: true, payload: {id: booking.enrolmentId, action: 'nudge', template: 'bookingAccepted'},
      websiteOrigin: 'http://localhost:4180'}).catch(error => ({error: error.code}));
    assert.ok(nudge.url?.startsWith('https://wa.me/') || nudge.error === 'templateUnavailable', booking.enrolmentId + ' ' + nudge.error);
  }
  const completed = (await db.collection('enrolments').where('schoolId', '==', schoolId).where('status', '==', 'completed').get()).docs;
  assert.equal(completed.length, 4);
  for (const doc of completed) {
    const review = await readRegistration({db, actor, id: doc.id, admin: true});
    assert.equal(review.completed, true); assert.equal(review.status, 'verified');
  }
  const done = await readRegistration({db, actor, id: completed[0].id, admin: true});
  // Verify cannot change a completed course; the page shows that in staff words.
  await assert.rejects(saveRegistration({db, actor, admin: true, idempotencyKey: 'review-completed-verify-1',
    payload: {id: completed[0].id, revision: done.revision, action: 'verify', values: {}, reasonCode: 'evidence_verified'}}), {code: 'registrationUnavailable'});
});

test('a request not accepted yet, or declined, gives staff its Inbox request instead of the registration', async () => {
  const waiting = bookings.filter(b => b.status === 'requested'), declined = bookings.filter(b => b.status === 'declined');
  assert.equal(waiting.length, 5); assert.equal(declined.length, 2);
  for (const booking of waiting) {
    assert.deepEqual(await readRegistration({db, actor, id: booking.enrolmentId, admin: true}),
      {id: booking.enrolmentId, pending: 'awaitingAcceptance', bookingId: booking.id, licenceClass: booking.snapshot.licenceClass});
  }
  for (const booking of declined) assert.equal((await readRegistration({db, actor, id: booking.enrolmentId, admin: true})).pending, 'declined');
  // Learners still get the refusal (their page shows the learner message), and other schools see nothing.
  const learner = {uid: waiting[0].learnerUid, emailVerified: true};
  await assert.rejects(readRegistration({db, actor: learner, id: waiting[0].enrolmentId}), {code: 'registrationUnavailable'});
  await assert.rejects(readRegistration({db, actor: {...actor, uid: 'local-other', schoolId: 'other-school'}, id: waiting[0].enrolmentId, admin: true}), {code: 'notFound'});
});
