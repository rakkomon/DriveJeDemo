import {seedMonthlySlots} from "./portal-month-fixtures.mjs";
import {assertLocalTarget} from './portal-local-fixtures.mjs';
import {decideBooking, requestBooking} from '../lib/server/commands/booking.js';
import {publishExportMapping} from '../lib/server/commands/exports.js';
import {portalOverview} from '../lib/server/commands/overview.js';
import {recordPayment} from '../lib/server/commands/payments.js';
import {logHours, placeIntake, recordLdl, recordMilestone} from '../lib/server/commands/pipeline.js';
import {saveRegistration} from '../lib/server/commands/registration.js';
import {generateClasses, saveSetup} from '../lib/server/commands/setup.js';
import {minimumMinutes} from '../lib/app/jpjRequirements.js';
import {thisWeekend} from '../lib/app/todayRules.js';

const schoolId = 'metro-puchong';
const actor = {uid: 'local-admin', schoolId, role: 'schoolAdmin', authVersion: 1};
const day = 86_400_000;
const date = time => time.toISOString().slice(0, 10);
const offset = (time, days) => new Date(+time + days * day);
const pad = (number, width = 2) => String(number).padStart(width, '0');
const description = {en: 'Proposed – for Metro to confirm', bm: 'Cadangan – untuk pengesahan Metro'};
const consentVersion = 'local-terms-v1';
const packageSpecs = [
  {packageId: 'da', name: 'Automatic Car Licence', licenceClass: 'DA', transmission: 'auto', baseSen: 350000,
    practicalHours: {paid: 16, free: 4, total: 20}, vehicle: 'Proton Iriz', variants: []},
  {packageId: 'b2', name: 'Motorcycle Licence', licenceClass: 'B2', transmission: 'manual', baseSen: 80000,
    practicalHours: {min: 22, max: 26}, vehicle: 'Honda EX5', variants: [['learnerHasNoMyKad', 90000]]},
  {packageId: 'bfull', name: 'Superbike Licence', licenceClass: 'BFULL', transmission: 'manual', baseSen: 130000,
    practicalHours: {min: 22, max: 26}, vehicle: 'Kawasaki Z650', variants: [['holdsB2UnderTenYears', 90000]]},
];

function paymentStages(baseSen, licenceClass) {
  const total = baseSen * 108 / 100;
  const amounts = licenceClass === 'DA' ? [151200, 132300, 94500] : [total * 60 / 100, total * 40 / 100];
  const triggers = licenceClass === 'DA' ? ['Before KPP01', 'After LDL', 'Before KPP03'] : ['Before KPP01', 'After LDL'];
  return amounts.map((amountSen, i) => ({id: 'stage-' + (i + 1), amountSen, trigger: triggers[i]}));
}

const names = [
  'Aqil Bayu Fiksyen', 'Tan Yu Rekaan', 'Vithra Kavian Rekaan', 'Nura Embun Fiksyen',
  'Lim Mei Rekaan', 'Kavin Malar Rekaan', 'Dania Citra Fiksyen', 'Goh Wen Rekaan',
  'Meera Viyan Rekaan', 'Zafran Rimba Fiksyen', 'Ong Xin Rekaan', 'Anika Velan Rekaan',
  'Hana Suria Fiksyen', 'Teo Shan Rekaan', 'Surin Nilan Rekaan', 'Imran Awan Fiksyen',
  'Chia Ning Rekaan', 'Reva Thiran Rekaan', 'Liyana Bintang Fiksyen', 'Yap Ling Rekaan',
  'Arun Iniyan Rekaan', 'Faris Ranting Fiksyen', 'Khoo Le An Rekaan', 'Kavya Navin Rekaan',
  'Safiya Laut Fiksyen', 'Low Yun Rekaan', 'Ishaan Varan Rekaan', 'Rania Teduh Fiksyen',
  'Chong Hui Rekaan',
  // Added for the relative calendar: four who paid in full and asked for next weekend, three past learners.
  'Aisyah Pelangi Fiksyen', 'Ng Kai Rekaan', 'Tharani Selvan Rekaan', 'Irfan Senja Fiksyen',
  'Wong Jia Rekaan', 'Laila Kabus Fiksyen', 'Prem Arjun Rekaan',
];
const outcomes = [
  ...Array(4).fill('requested'), ...Array(2).fill('declined'), ...Array(3).fill('accepted'),
  ...Array(2).fill('submitted'), ...Array(3).fill('verified'), ...Array(6).fill('placed'),
  'computer', 'computer', 'computer', 'retake', 'practical', 'practical', 'practical', 'pdl', 'reversed',
  'nextWeek', 'nextWeek', 'nextWeek', 'nextWeek', 'pdl', 'pdl', 'pdl',
];
// When each learner paid stage 1, so placement (the real rule) puts them where the calendar needs them:
// HISTORY paid on the Saturday six weekends ago (its Sunday class fills; the last one overflows to the next Saturday).
// THIS_WEEKEND paid after last weekend's classes, so they get this weekend's Saturday. nextWeek learners paid then
// too and were moved by the office to next weekend's Saturday, because they asked for it.
const HISTORY = [20, 21, 22, 23, 24, 25, 26, 27, 33, 34, 35];
const THIS_WEEKEND = [14, 15, 16, 17, 18, 19, 28];
// Fictional opening hours (Setup -> Hours) and availability inside them; every window offered is at least 2 hours.
const metroHours = {weekly: {mon: ['09:00', '18:00'], tue: ['09:00', '18:00'], wed: ['09:00', '18:00'], thu: ['09:00', '18:00'],
  fri: ['09:00', '18:00'], sat: ['08:00', '17:00'], sun: ['08:00', '17:00']}, closures: [],
  holidayPolicy: 'Closed on public holidays (fictional demo policy)', lessonMinutes: 60};
const availability = [['sat:morning', 'sun:morning'], ['mon:afternoon', 'wed:afternoon'], ['sat:afternoon'], ['tue:morning', 'thu:morning', 'sat:morning'], ['fri:afternoon', 'sun:afternoon']];
const b2 = new Set([0, 3, 7, 10, 13, 16, 20, 24, 28, 29, 31, 34]);
const bfull = new Set([1, 12, 25, 30]);

function seededRandom() {
  let seed = 7429;
  return max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 2 ** 32 * max);
  };
}

async function createLearner({db, auth, uid, email, fullName, joined}) {
  try {
    await auth.createUser({uid, email, displayName: fullName, emailVerified: true});
  } catch (error) {
    if (error.code !== 'auth/uid-already-exists' || (await auth.getUser(uid)).email !== email) throw error;
  }
  const ref = db.doc('users/' + uid);
  await db.runTransaction(async tx => {
    if (!(await tx.get(ref)).exists) tx.create(ref, {schoolId, email, fullName, createdAt: joined});
  });
}

async function seedLearner({db, auth, person, packages, today, nextWeekClassId}) {
  const {i, fullName, birthday, score, firstPayment} = person;
  const outcome = outcomes[i];
  const pkg = packages[b2.has(i) ? 1 : bfull.has(i) ? 2 : 0];
  const suffix = pad(i + 1, 4);
  const uid = 'metro-local-' + suffix;
  const email = uid + '@example.invalid';
  const phone = '+6010000' + suffix;
  const learner = {uid, emailVerified: true};
  const joined = outcome === 'requested' ? offset(today, -i) :
    i >= 14 ? offset(firstPayment, -3 - (i % 4)) : offset(today, i === 4 ? -42 : -3 * i);
  const facts = {hasMyKad: i !== 0, licencesHeld: i === 1 ? ['B2'] : [],
    b2IssuedOn: i === 1 ? offsetYear(today, 2) : null, pickup: false, language: i % 3 === 0 ? 'ms' : 'en'};
  const input = (step, payload, now = joined, who = actor) =>
    ({db, actor: who, payload, now, idempotencyKey: uid + '-' + step});
  await createLearner({db, auth, uid, email, fullName, joined});
  const booking = input('request', {
    schemaVersion: 2, schoolId, packageId: pkg.packageId, packageVersionId: pkg.id,
    contact: {fullName, phone}, facts, consentVersion,
    preferredTimes: outcome === 'nextWeek' ? ['sat:morning', 'sat:afternoon'] : availability[i % availability.length],
  }, joined, learner);
  const {bookingId, enrolmentId: id} = await requestBooking(booking).catch(async error => {
    // The launcher also works in checkouts where the learner-profile gate has landed.
    if (error.code !== 'profileIncomplete') throw error;
    const {currentConsentVersion, saveLearnerProfile} = await import('../lib/server/commands/learnerProfile.js');
    await saveLearnerProfile(input('profile', {fullName, phone, consentVersion: currentConsentVersion()}, joined, learner));
    return requestBooking(booking);
  });
  if (outcome === 'requested') return id;
  await decideBooking(input('decide', outcome === 'declined'
    ? {bookingId, revision: 1, action: 'decline', reasonCode: 'capacity_unavailable'}
    : {bookingId, revision: 1, action: 'accept'}));
  if (['accepted', 'declined'].includes(outcome)) return id;
  const enrolment = db.doc('enrolments/' + id);
  if ((await enrolment.get()).data().status === 'completed') return id;

  const values = {fullName, phone, documentType: 'ic', dateOfBirth: birthday,
    documentNumber: birthday.slice(2).replaceAll('-', '') + '10' + suffix,
    address: (i + 1) + ', Jalan Rekaan', postcode: '47100', state: 'Selangor', language: facts.language};
  await saveRegistration(input('submit', {id, revision: 0, action: 'submit', values, noticeVersion: 'local-notice-v1'}, joined, learner));
  if (outcome === 'submitted') return id;
  if (pkg.variants.length) {
    await saveSetup(input('evidence', {kind: 'learners', id, revision: 1,
      data: {fullName, phone, ...facts, licenceClass: pkg.licenceClass, evidenceStatus: 'verified'}}));
  }
  await saveRegistration({...input('verify', {id, revision: 1, action: 'verify', values: {}, reasonCode: 'evidence_verified'}), admin: true});
  if (outcome === 'verified') return id;

  async function pay(index, time) {
    const {id: stageId, amountSen} = pkg.stages[index];
    const reference = uid + '-' + stageId;
    // A payment retry also reconciles intake. Skip that side effect for payments already seeded.
    const prior = await db.collection('paymentLedger').where('enrolmentId', '==', id).get();
    const entry = prior.docs.find(doc => doc.data().reference === reference && doc.data().schoolId === schoolId);
    if (entry) return {entryId: entry.id, stageId};
    return recordPayment(input(stageId, {id, stageId, amountSen, action: 'record', method: 'bank_transfer', reference}, time));
  }

  const beforePayment = (await enrolment.get()).data();
  const first = await pay(0, firstPayment);
  if (outcome === 'reversed') {
    if (!(await db.doc('paymentReversals/' + first.entryId).get()).exists) {
      await recordPayment(input('reverse', {id, stageId: first.stageId, sourceEntryId: first.entryId,
        action: 'reverse', reasonCode: 'duplicate_payment'}, firstPayment));
    }
    return id;
  }
  if (!beforePayment.intakeId) await placeIntake({db, actor, id, now: firstPayment});
  const {intakeStart} = (await enrolment.get()).data();
  if (!intakeStart) throw Error('No Metro KPP01 seat for ' + uid);
  if (outcome === 'placed') return id;
  if (outcome === 'nextWeek') {
    // Paid the whole package up front, then the office moved them to the weekend they asked for (an audited reason).
    for (let stage = 1; stage < pkg.stages.length; stage++) await pay(stage, new Date(+firstPayment + stage * 60000));
    if ((await enrolment.get()).data().intakeId !== nextWeekClassId) {
      await placeIntake({db, actor, id, classId: nextWeekClassId, reasonCode: 'learner_requested', evidenceRef: uid + '-week',
        now: new Date(+firstPayment + 600000)});
    }
    return id;
  }

  const intake = intakeStart.toDate();
  // Each scenario learner is placed once. Later revisions come from the milestone receipts.
  let revision = 1;
  async function milestone(step, time, result = 'passed', details) {
    const payload = {id, revision, result, occurredOn: date(time), evidenceRef: uid + '-' + step};
    if (details) payload.details = details;
    ({revision} = await recordMilestone(input(step, payload, time)));
  }
  await milestone('theory', offset(intake, 0.25));
  const testDate = offset(intake, 3);
  if (outcome === 'retake') {
    await milestone('computer', testDate, 'failed', {score: 38, total: 50, failReason: 'below_pass_mark',
      nextAttemptOn: date(offset(testDate, 7))});
    return id;
  }
  await milestone('computer', testDate, 'passed', {score, total: 50});
  if (outcome === 'computer') return id;
  const ldl = offset(intake, 5);
  await recordLdl(input('ldl', {id, revision, number: 'LOCAL ' + suffix, issuedOn: date(ldl)}, ldl));
  if (i === 24 || outcome === 'pdl') await pay(1, ldl);
  await milestone('ldl-pass', ldl);

  async function hours(stage, start, target) {
    for (let session = 0, remaining = target; remaining > 0; session++, remaining -= 300) {
      const minutes = Math.min(remaining, 300);
      const step = stage + '-' + session;
      const time = offset(start, session);
      await logHours(input(step, {id, revision, minutes, occurredOn: date(time), evidenceRef: uid + '-' + step}, time));
    }
  }
  await hours('kpp02', offset(ldl, 3), minimumMinutes('kpp02', pkg.licenceClass));
  await milestone('circuit', offset(ldl, 6));
  if (outcome === 'pdl' && pkg.stages.length === 3) await pay(2, offset(ldl, 7));
  await hours('kpp03', offset(ldl, 8), outcome === 'pdl' ? minimumMinutes('kpp03', pkg.licenceClass) : 120);
  if (outcome === 'practical') return id;
  await milestone('road', offset(ldl, 11));
  await hours('qti', offset(ldl, 13), minimumMinutes('qti', pkg.licenceClass));
  await milestone('qti-pass', offset(ldl, 13));
  await milestone('jpj', offset(ldl, 27));
  return id;
}

function offsetYear(time, years) {
  const result = new Date(time);
  result.setUTCFullYear(result.getUTCFullYear() - years);
  return date(result);
}

export async function seedMetroDemo({db, auth, now = new Date()}) {
  assertLocalTarget();
  if (db.projectId !== 'demo-driveje' || auth.app.options.projectId !== 'demo-driveje') {
    throw Error('Metro requires demo-driveje emulator clients.');
  }
  const malaysiaDate = date(new Date(+now + 8 * 3600000));
  const today = new Date(malaysiaDate + 'T00:00:00+08:00');
  // Every date follows the day it runs (Malaysia time). "This weekend" is Today's weekend: on a weekday the coming one,
  // on Saturday or Sunday the current one. Classes run from six weekends back to next weekend.
  const weekend = new Date(thisWeekend(now).saturday + 'T00:00:00Z');
  const firstSaturday = offset(weekend, -42);
  const lastSunday16 = new Date(+offset(weekend, -6) + 8 * 3600000);
  await generateClasses({db, actor, payload: {from: date(firstSaturday), weeks: 8, capacity: 10}, now: offset(today, -42)});
  await saveSetup({db, actor, idempotencyKey: 'metro-opening-hours-v1', now: offset(today, -42),
    payload: {kind: 'hours', id: 'hours', revision: 0, data: metroHours}});
  const packages = [];
  for (const spec of packageSpecs) {
    const {variants, ...base} = spec;
    const stages = paymentStages(base.baseSen, base.licenceClass);
    const saved = await saveSetup({db, actor, idempotencyKey: 'metro-package-' + base.packageId + '-v1', now: offset(today, -42),
      payload: {kind: 'packageVersions', revision: 0, data: {...base, description, consentVersion, published: true,
        untilPass: true, timeToComplete: '7–10 weeks', stages, variants: variants.map(([condition, baseSen]) =>
          ({condition, baseSen, stages: paymentStages(baseSen, base.licenceClass)}))}}});
    packages.push({...spec, id: saved.id, stages});
  }
  const random = seededRandom();
  const people = names.map((fullName, i) => ({i, fullName, score: 42 + random(9),
    birthday: (2000 + random(6)) + '-' + pad(1 + random(12)) + '-' + pad(1 + random(28)),
    // Stage 1 paid at 16:00 on the Saturday six weekends ago, or from 16:00 last Sunday (after its class), 20 minutes apart.
    firstPayment: HISTORY.includes(i) ? new Date(+firstSaturday + 8 * 3600000)
      : new Date(+lastSunday16 + (THIS_WEEKEND.includes(i) ? THIS_WEEKEND.indexOf(i) : 7 + i - 29) * 20 * 60000)}));
  const ids = [];
  const nextWeekClassId = 'kpp01-' + date(offset(weekend, 7));
  // Past learners first (the Sunday class fills and the last one overflows), then this weekend, then next weekend.
  const order = [...people.slice(0, 14), ...HISTORY.map(i => people[i]), ...THIS_WEEKEND.map(i => people[i]), ...people.slice(29, 33)];
  for (const person of order) ids[person.i] = await seedLearner({db, auth, person, packages, today, nextWeekClassId});
  await seedMonthlySlots(db, now);
  const mapping = await db.doc('schools/' + schoolId + '/exportConfig/current').get();
  if (!mapping.exists) await publishExportMapping({db, actor, payload: {profileId: 'driveje-standard-xlsx'}, now});
  const fullClassId = 'kpp01-' + date(offset(firstSaturday, 1));
  const overflowClassId = 'kpp01-' + date(offset(firstSaturday, 7));
  const fullClass = (await db.doc('schools/' + schoolId + '/classes/' + fullClassId).get()).data();
  return {overview: await portalOverview({db, actor, now}), fullClass, overflowClassId, overflowId: ids[35],
    thisWeekendClassId: 'kpp01-' + date(weekend), nextWeekendClassId: nextWeekClassId};
}

export function printMetroSummary({overview, fullClass, overflowClassId}) {
  const rm = new Intl.NumberFormat('en-MY', {style: 'currency', currency: 'MYR'});
  const {requests, byStage, money, upcoming} = overview;
  console.log('Metro Puchong | ' + requests.requested + ' pending, ' + requests.accepted + ' accepted, ' + requests.declined + ' declined');
  console.log(byStage.map(({key, count}) => key + ' ' + count).join(' | '));
  console.log('Collected ' + rm.format(money.collectedSen / 100) + ' | Outstanding ' + rm.format(money.outstandingSen / 100));
  console.log('Full ' + fullClass.id + ' ' + fullClass.reservedCount + '/' + fullClass.capacity + ' | Historical overflow ' + overflowClassId);
  console.log('Next classes ' + upcoming.map(c => c.id + ' ' + c.reserved + '/' + c.capacity).join(' | '));
}
