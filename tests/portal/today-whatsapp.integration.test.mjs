import {schoolPaymentSummary} from '../../lib/server/paymentOverviewSummary.js';
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {seedLocalFixtures} from '../../scripts/portal-local-fixtures.mjs';
import {seedMetroDemo} from '../../scripts/portal-local-scenarios.mjs';
import {todayAtSchool, TODAY_LINKS} from '../../lib/server/commands/today.js';
import {paymentOverview} from '../../lib/server/commands/payments.js';
import {pipelineOverview} from '../../lib/server/commands/pipeline.js';
import {HOURS_STAGES, minimumMinutes} from '../../lib/app/jpjRequirements.js';
import {ldlExpiringSoon, readyForNextStep, registrationSubmitted, registrationUnfinished, thisWeekend} from '../../lib/app/todayRules.js';

// Metro demo scenario seeded for the day the test runs: its dates are relative to today (Malaysia time).
const projectId = 'demo-driveje';
const schoolId = 'metro-puchong';
const actor = {uid: 'local-admin', schoolId, role: 'schoolAdmin', authVersion: 1};
const other = {uid: 'local-other', schoolId: 'other-school', role: 'schoolAdmin', authVersion: 1};
const instructor = {uid: 'local-instructor', schoolId, role: 'instructor', authVersion: 1};
const now = new Date();
const clearAuth = () => fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`, {method: 'DELETE'});
let env, context, db;

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:8080' && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  env = await initializeTestEnvironment({projectId, firestore: {host: '127.0.0.1', port: 8080}});
  await env.clearFirestore(); await clearAuth();
  context = await seedLocalFixtures({generateDefaultClasses: false});
  db = context.db;
  await seedMetroDemo({...context, now});
});
after(async () => { await context?.close(); await env.clearFirestore(); await env.cleanup(); await clearAuth(); });

const MYT = d => new Date(+d + 8 * 3600000).toISOString().slice(0, 10);
const lineOf = (result, key) => result.lines.find(l => l.key === key);

// Independent recomputation from the raw records (not through the Today rules module).
async function expectedToday(at) {
  const day = MYT(at), plus60 = MYT(new Date(+at + 60 * 86400000));
  const bookings = (await db.collection('bookings').where('schoolId', '==', schoolId).get()).docs.map(d => d.data()).filter(b => b.status === 'requested');
  const enrolments = (await db.collection('enrolments').where('schoolId', '==', schoolId).get()).docs
    .filter(d => !['declined', 'awaitingSchool'].includes(d.data().status));
  const registrations = Object.fromEntries((await db.collection('registrations').where('schoolId', '==', schoolId).get()).docs.map(d => [d.id, d.data().status]));
  let payableCount = 0, payableSen = 0, ready = 0, ldl = 0, submitted = 0, unfinished = 0;
  for (const d of enrolments) {
    const e = d.data(), status = registrations[d.id] || null, stage = e.currentStage || 'registered';
    if (status === 'submitted') submitted += 1;
    if (e.status === 'awaitingRegistration' && !['submitted', 'verified'].includes(status) && +at - e.statusChangedAt.toDate() >= 48 * 3600000) unfinished += 1;
    if (e.ldl?.expiresOn && e.status !== 'completed' && stage !== 'pdl' && e.ldl.expiresOn >= day && e.ldl.expiresOn <= plus60) ldl += 1;
    if (!e.pipelineHold && e.status !== 'completed') {
      if (stage === 'registered' && status === 'verified' && e.firstStagePaid && !e.intakeId) ready += 1;
      if (HOURS_STAGES.includes(stage) && (e.hours?.[stage] || 0) >= minimumMinutes(stage, e.licenceClass)) ready += 1;
    }
    if (status === 'verified') {
      const balances = Object.fromEntries((await d.ref.collection('stageBalances').get()).docs.map(b => [b.id, b.data().receivedSen || 0]));
      const open = e.snapshot.stages.find(s => !(s.amountSen > 0 && (balances[s.id] || 0) >= s.amountSen));
      if (open) { payableCount += 1; payableSen += open.amountSen; }
    }
  }
  return {bookings: bookings.length, oldest: Math.min(...bookings.map(b => +b.createdAt.toDate())), submitted, unfinished, payableCount, payableSen, ldl, ready};
}

test('Today counts on metro-demo match the scenario, the raw records and the linked screens', async () => {
  const today = await todayAtSchool({db, actor, now});
  const expected = await expectedToday(now);
  assert.deepEqual(today.lines.map(l => [l.key, l.href]), Object.entries(TODAY_LINKS));
  // Fixed by the scenario: 4 Metro requests + the launcher's pending booking; 2 submitted; 3 accepted 18-24 days ago.
  assert.equal(lineOf(today, 'bookingsWaiting').count, 5);
  assert.equal(lineOf(today, 'registrationsSubmitted').count, 2);
  assert.equal(lineOf(today, 'registrationsUnfinished').count, 3);
  assert.equal(lineOf(today, 'bookingsWaiting').oldestAt, new Date(expected.oldest).toISOString());
  assert.equal(lineOf(today, 'registrationsSubmitted').count, expected.submitted);
  assert.equal(lineOf(today, 'registrationsUnfinished').count, expected.unfinished);
  assert.deepEqual([lineOf(today, 'stagePayable').count, lineOf(today, 'stagePayable').totalSen], [expected.payableCount, expected.payableSen]);
  // Pinned scenario values at this clock: 16 verified learners owe a stage (RM16,551.00); no LDL is near expiry;
  // every paid learner already holds a KPP01 seat and no practical stage has reached its minimum hours.
  assert.deepEqual([lineOf(today, 'stagePayable').count, lineOf(today, 'stagePayable').totalSen, lineOf(today, 'ldlExpiring').count, lineOf(today, 'readyForNext').count], [16, 1655100, 0, 0]);
  assert.equal(lineOf(today, 'bookingsWaiting').oldestHours, Math.floor((+now - expected.oldest) / 3600000));
  assert.equal(lineOf(today, 'ldlExpiring').count, expected.ldl);
  assert.equal(lineOf(today, 'readyForNext').count, expected.ready);

  // This weekend: two KPP01 classes of 10 seats; the Saturday class has 7 learners.
  const weekend = lineOf(today, 'weekendClasses'), {saturday, sunday} = thisWeekend(now);
  const classes = await Promise.all([saturday, sunday].map(d => db.doc(`schools/${schoolId}/classes/kpp01-${d}`).get().then(s => s.data())));
  assert.deepEqual([weekend.saturday, weekend.sunday, weekend.count], [saturday, sunday, 2]);
  assert.deepEqual([weekend.seatsUsed, weekend.capacity], [classes.reduce((n, c) => n + c.reservedCount, 0), 20]);
  assert.equal(weekend.seatsUsed, 7);
  assert.equal(today.allClear, false);

  // The linked filters show the same number of rows.
  const pipeline = await pipelineOverview({db, actor, now});
  assert.equal(pipeline.rows.filter(registrationSubmitted).length, lineOf(today, 'registrationsSubmitted').count);
  assert.equal(pipeline.rows.filter(r => registrationUnfinished(r, now)).length, lineOf(today, 'registrationsUnfinished').count);
  assert.equal(pipeline.rows.filter(readyForNextStep).length, lineOf(today, 'readyForNext').count);
  assert.equal(pipeline.rows.filter(r => ldlExpiringSoon(r, now)).length, lineOf(today, 'ldlExpiring').count);
  let page = await paymentOverview({db, actor}), rows = [...page.rows];
  while (page.nextCursor) { page = await paymentOverview({db, actor, cursor: page.nextCursor}); rows.push(...page.rows); }
  const payable = rows.filter(r => r.registrationVerified).map(r => r.stages.find(s => !(s.amountSen > 0 && s.receivedSen >= s.amountSen))).filter(Boolean);
  assert.deepEqual([payable.length, payable.reduce((n, s) => n + s.amountSen, 0)], [lineOf(today, 'stagePayable').count, lineOf(today, 'stagePayable').totalSen]);
});

test('LDLs near expiry are counted when the clock reaches them', async () => {
  const ldls = (await db.collection('enrolments').where('schoolId', '==', schoolId).get()).docs.map(d => d.data())
    .filter(e => e.ldl?.expiresOn && e.status !== 'completed' && e.currentStage !== 'pdl').map(e => e.ldl.expiresOn).sort();
  assert.ok(ldls.length > 0);
  const later = new Date(ldls[0] + 'T00:00:00+08:00'), result = await todayAtSchool({db, actor, now: new Date(+later - 30 * 86400000)});
  assert.equal(lineOf(result, 'ldlExpiring').count, (await expectedToday(new Date(+later - 30 * 86400000))).ldl);
  assert.ok(lineOf(result, 'ldlExpiring').count > 0);
});

test('another school sees zero on every line, and an instructor is refused', async () => {
  const result = await todayAtSchool({db, actor: other, now});
  assert.ok(result.lines.every(l => l.count === 0));
  assert.equal(result.allClear, true);
  assert.equal(lineOf(result, 'stagePayable').totalSen, 0);
  await assert.rejects(todayAtSchool({db, actor: instructor, now}), {code: 'schoolAdminRequired'});
  await assert.rejects(todayAtSchool({db, actor: {...actor, schoolId: 'other-school'}, now}), {code: 'notSchoolStaff'});
});

test('WhatsApp templates on metro-demo: right language and values, refusals, and an audit with the template ID only', async () => {
  const {whatsappNudge} = await import('../../lib/server/commands/nudges.js');
  const origin = 'http://localhost:4180';
  const enrolments = (await db.collection('enrolments').where('schoolId', '==', schoolId).get()).docs;
  const regStatus = async id => (await db.doc(`registrations/${id}`).get()).data()?.status || null;
  const languageOf = async id => (await db.doc(`learners/${id}/restricted/registration`).get()).data()?.values?.language || (await db.doc(`learners/${id}`).get()).data().language;
  const textOf = url => decodeURIComponent(new URL(url).searchParams.get('text'));
  const send = (id, template, at = now, who = actor) => whatsappNudge({db, actor: who, payload: {id, action: 'nudge', template}, websiteOrigin: origin, now: at});
  const auditBefore = (await db.collection('auditLog').where('channel', '==', 'whatsapp').get()).size;
  const sent = [];

  const accepted = enrolments.find(d => d.data().status === 'awaitingRegistration');
  for (const template of ['bookingAccepted', 'finishRegistration']) {
    const {url} = await send(accepted.id, template), text = textOf(url);
    assert.match(url, /^https:\/\/wa\.me\/60\d+\?text=/);
    assert.ok(text.includes(`/app/registration?id=${accepted.id}`));
    assert.ok(text.startsWith((await languageOf(accepted.id)) === 'en' ? 'Hi ' : 'Hai '));
    sent.push([accepted.id, template, url]);
  }

  const payable = [];
  for (const d of enrolments) if (await regStatus(d.id) === 'verified') payable.push(d);
  const languages = new Set();
  // Every verified learner: those still owing a stage get the message, the rest are refused.
  for (const d of payable) {
    const e = d.data(), balances = Object.fromEntries((await d.ref.collection('stageBalances').get()).docs.map(b => [b.id, b.data().receivedSen || 0]));
    const index = e.snapshot.stages.findIndex(s => !(s.amountSen > 0 && (balances[s.id] || 0) >= s.amountSen));
    if (index < 0) { await assert.rejects(send(d.id, 'stagePayable'), {code: 'templateUnavailable'}); continue; }
    const language = await languageOf(d.id), text = textOf((await send(d.id, 'stagePayable')).url), amount = 'RM' + (e.snapshot.stages[index].amountSen / 100).toLocaleString('en-MY', {minimumFractionDigits: 2});
    languages.add(language);
    assert.ok(text.includes(amount), text);
    assert.ok(text.includes(language === 'en' ? `Stage ${index + 1}` : `Peringkat ${index + 1}`), text);
    sent.push([d.id, 'stagePayable']);
  }
  assert.deepEqual([...languages].sort(), ['en', 'ms']);
  await assert.rejects(send(accepted.id, 'stagePayable'), {code: 'templateUnavailable'});

  // A placed learner, the day before the class: date, 10:00–16:00 and the school's address.
  const placed = enrolments.find(d => d.data().intakeId);
  const klass = (await db.doc(`schools/${schoolId}/classes/${placed.data().intakeId}`).get()).data(), start = klass.start.toDate();
  const text = textOf((await send(placed.id, 'kpp01Reminder', new Date(+start - 86400000))).url);
  assert.ok(text.includes('10:00–16:00') && text.includes('Local practice address') && text.includes(String(new Date(+start + 8 * 3600000).getUTCDate())), text);
  sent.push([placed.id, 'kpp01Reminder']);
  await assert.rejects(send(placed.id, 'kpp01Reminder', new Date(+start + 2 * 86400000)), {code: 'templateUnavailable'});
  await assert.rejects(send(accepted.id, 'kpp01Reminder'), {code: 'templateUnavailable'});

  // Scope: another school and an instructor are refused; an unknown template is invalid.
  await assert.rejects(send(accepted.id, 'finishRegistration', now, other), {code: 'notFound'});
  await assert.rejects(send(accepted.id, 'finishRegistration', now, instructor), {code: 'schoolAdminRequired'});
  await assert.rejects(send(accepted.id, 'promo'), {code: 'invalidRequest'});

  // The audit: one entry per message sent, template ID only, no phone number or message text anywhere.
  const audits = (await db.collection('auditLog').where('channel', '==', 'whatsapp').get()).docs.map(d => d.data());
  assert.equal(audits.length - auditBefore, sent.length);
  const commands = {bookingAccepted: 'registration.nudge_sent', finishRegistration: 'registration.nudge_sent', stagePayable: 'payment.nudge_sent', kpp01Reminder: 'intake.nudge_sent'};
  for (const [id, template] of sent) {
    const entry = audits.find(a => a.target === id && a.templateId === template);
    assert.ok(entry, template);
    assert.deepEqual(Object.keys(entry).sort(), ['actorUid', 'at', 'channel', 'command', 'delivery', 'schoolId', 'target', 'templateId']);
    assert.equal(entry.command, commands[template]);
    assert.equal(entry.delivery, 'unverified');
  }
  const phones = await Promise.all(sent.map(async ([id]) => (await db.doc(`learners/${id}`).get()).data().phone.replace(/\D/g, '')));
  const dump = JSON.stringify(audits);
  for (const phone of phones) assert.ok(!dump.includes(phone) && !dump.includes(phone.slice(-8)));
  for (const fragment of ['wa.me', 'Hai ', 'Hi ', 'RM', 'registration?id', 'Local practice address', '10:00']) assert.ok(!dump.includes(fragment), fragment);
});

// The per-row ledger reads paymentOverview used before the batched read (kept here as the reference).
async function perRowPayments(database, who, cursor = null) {
  const {usableSummary} = await import('../../lib/server/enrolmentSummary.js');
  const {operationalRecord} = await import('../../lib/server/operationalRecord.js');
  const {readStaffInTransaction} = await import('../../lib/server/commands/booking.js');
  const iso = v => { const date = v?.toDate?.() || (v ? new Date(v) : null); return date && Number.isFinite(+date) ? date.toISOString() : null; };
  return database.runTransaction(async tx => {
    await readStaffInTransaction(tx, database, who);
    let query = database.collection('enrolments').where('schoolId', '==', who.schoolId).orderBy('__name__'); if (cursor) query = query.startAfter(cursor);
    const page = await tx.get(query.limit(26)), rows = [];
    for (const item of page.docs.slice(0, 25)) {
      const e = item.data(); if (!operationalRecord(e) || !e.snapshot?.stages) continue;
      const summary = usableSummary(e);
      const [balances, entries, registration] = await Promise.all([summary ? null : tx.get(item.ref.collection('stageBalances')), tx.get(database.collection('paymentLedger').where('enrolmentId', '==', item.id).limit(100)), summary ? null : tx.get(database.doc(`registrations/${item.id}`))]);
      const received = s => summary ? summary.stageReceivedSen[s.id] || 0 : balances.docs.find(b => b.id === s.id)?.data().receivedSen || 0;
      rows.push({id: item.id, name: e.learner?.fullName || '', licenceClass: e.licenceClass || '', registrationVerified: summary ? summary.registrationStatus === 'verified' : registration.data()?.status === 'verified', stages: e.snapshot.stages.map(s => ({...s, receivedSen: received(s)})), entries: entries.docs.filter(d => d.data().schoolId === who.schoolId).map(d => ({id: d.id, ...d.data(), recordedAt: iso(d.data().recordedAt), occurredAt: iso(d.data().occurredAt)})).sort((x, y) => String(x.recordedAt).localeCompare(String(y.recordedAt)))});
    }
    return {rows, nextCursor: page.size > 25 ? page.docs[24].id : null, summary:await schoolPaymentSummary(tx,database,who.schoolId,new Date())};
  }, {readOnly: true});
}

test('Payments: one batched ledger read per page gives the same result as the per-row reads', async () => {
  const {countReads} = await import('../../lib/server/perf.js');
  const {FieldValue} = await import('firebase-admin/firestore');
  // A stray entry for a Metro enrolment but another school must stay hidden in both versions; one summary is removed
  // so the fallback path is compared too.
  const ids = (await db.collection('enrolments').where('schoolId', '==', schoolId).get()).docs.map(d => d.id).sort();
  await db.doc('paymentLedger/zz-foreign-entry').set({schoolId: 'other-school', enrolmentId: ids[0], stageId: 'stage-1', amountSen: 1, kind: 'recorded', recordedAt: now, occurredAt: now});
  await db.doc(`enrolments/${ids[1]}`).update({summary: FieldValue.delete()});
  try {
    let cursor = null, pages = 0, entries = 0;
    do {
      const counted = countReads(db), batched = await paymentOverview({db: counted.db, actor, cursor});
      const reference = countReads(db), old = await perRowPayments(reference.db, actor, cursor);
      assert.deepEqual(batched, old);
      assert.ok(counted.stats.operations < reference.stats.operations, `${counted.stats.operations} < ${reference.stats.operations}`);
      assert.equal(counted.stats.reads, reference.stats.reads);
      entries += batched.rows.reduce((n, r) => n + r.entries.length, 0); pages += 1; cursor = batched.nextCursor;
    } while (cursor);
    assert.equal(pages, 2);
    assert.ok(entries > 0);
    assert.deepEqual(await paymentOverview({db, actor: other}), await perRowPayments(db, other));
  } finally {
    await db.doc('paymentLedger/zz-foreign-entry').delete();
  }
});

test('Payments school summary equals Today across pages and schools', async () => {
  const first=await paymentOverview({db,actor,now}),today=await todayAtSchool({db,actor,now});
  assert.ok(first.nextCursor);
  assert.deepEqual([first.summary.payableN,first.summary.payable],[16,1655100]);
  assert.equal(first.summary.payable,lineOf(today,'stagePayable').totalSen);
  assert.equal(first.summary.counts.payable,lineOf(today,'stagePayable').count);
  const second=await paymentOverview({db,actor,now,cursor:first.nextCursor});
  assert.deepEqual(first.summary,second.summary);
  assert.equal(first.summary.counts.all,first.rows.length+second.rows.length);
  const isolated=await paymentOverview({db,actor:other,now});
  assert.equal(isolated.summary.payable,0);assert.equal(isolated.summary.collected,0);
  await assert.rejects(paymentOverview({db,actor:instructor,now}),{code:'schoolAdminRequired'});
  await assert.rejects(paymentOverview({db,actor:{...actor,schoolId:'other-school'},now}),{code:'notSchoolStaff'});
});
