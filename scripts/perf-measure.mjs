// Emulator-only timing of the five office screens. `npm run portal:perf -- --out <file.json>` starts fresh Auth and
// Firestore emulators, seeds the metro-demo scenario (~28 synthetic learners), measures, then copies the learners
// within the same synthetic school up to 100 and measures again. No .env file is read; nothing leaves the emulators.
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const script = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(script), '..');
const EMULATOR_ENV = {FIREBASE_TARGET: 'emulator', FIREBASE_PROJECT_ID: 'demo-driveje', NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'demo-driveje',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', PERF_LOG: '0'};
const RUNS = 7;
const schoolId = 'metro-puchong';
const actor = {uid: 'local-admin', schoolId, role: 'schoolAdmin', authVersion: 1};
const now = new Date('2026-11-22T08:00:00Z');

function option(name) { const i = process.argv.indexOf(name); return i === -1 ? null : process.argv[i + 1]; }
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

async function measure(db) {
  const {countReads} = await import('../lib/server/perf.js');
  const {portalOverview} = await import('../lib/server/commands/overview.js');
  const {listBookings} = await import('../lib/server/commands/booking.js');
  const {pipelineOverview} = await import('../lib/server/commands/pipeline.js');
  const {paymentOverview} = await import('../lib/server/commands/payments.js');
  const {exportOverview} = await import('../lib/server/commands/exports.js');
  const screens = [
    ['Overview', 'portalOverview', input => portalOverview({...input, now})],
    ['Inbox', 'listBookings', input => listBookings(input)],
    ['Pipeline', 'pipelineOverview', input => pipelineOverview({...input, now})],
    ['Payments', 'paymentOverview', input => paymentOverview(input)],
    ['Export', 'exportOverview', input => exportOverview(input)],
  ];
  const rows = [];
  for (const [screen, command, run] of screens) {
    await run({db, actor});                       // warm-up: connections and first query plans
    const times = [];let reads = 0;
    for (let i = 0; i < RUNS; i++) {
      const counted = countReads(db), started = performance.now();
      await run({db: counted.db, actor});
      times.push(performance.now() - started);reads = counted.stats.reads;
    }
    rows.push({screen, command, medianMs: Math.round(median(times)), minMs: Math.round(Math.min(...times)), reads});
  }
  return rows;
}

// Copies of the visible metro learners (enrolment, registration, balances, restricted registration, booking) until the
// school has `target` learners on its screens. Synthetic data only, in the same emulator school.
async function growTo(db, target) {
  const enrolments = await db.collection('enrolments').where('schoolId', '==', schoolId).get();
  const visible = enrolments.docs.filter(d => !['declined', 'awaitingSchool'].includes(d.data().status));
  let count = visible.length, copy = 0;
  while (count < target) {
    const source = visible[copy % visible.length], id = `${source.id}-syn${Math.floor(copy / visible.length) + 1}`;
    const [registration, balances, restricted, learner] = await Promise.all([
      db.doc(`registrations/${source.id}`).get(), source.ref.collection('stageBalances').get(),
      db.doc(`learners/${source.id}/restricted/registration`).get(), db.doc(`learners/${source.id}`).get()]);
    const batch = db.batch(), bookingId = `${id}-booking`, data = source.data();
    batch.set(db.doc(`enrolments/${id}`), {...data, bookingId});
    if (registration.exists) batch.set(db.doc(`registrations/${id}`), registration.data());
    if (restricted.exists) batch.set(db.doc(`learners/${id}/restricted/registration`), restricted.data());
    if (learner.exists) batch.set(db.doc(`learners/${id}`), {...learner.data(), enrolmentId: id});
    balances.docs.forEach(b => batch.set(db.doc(`enrolments/${id}/stageBalances/${b.id}`), b.data()));
    const booking = data.bookingId ? (await db.doc(`bookings/${data.bookingId}`).get()).data() : null;
    if (booking) batch.set(db.doc(`bookings/${bookingId}`), {...booking, enrolmentId: id});
    await batch.commit();count++;copy++;
  }
  return count;
}

async function inner() {
  const {assertLocalTarget, seedLocalFixtures} = await import('./portal-local-fixtures.mjs');
  assertLocalTarget();
  const {seedMetroDemo} = await import('./portal-local-scenarios.mjs');
  const context = await seedLocalFixtures({generateDefaultClasses: false});
  try {
    const seeded = await seedMetroDemo({...context, now});
    const result = {measuredAt: new Date().toISOString(), runs: RUNS, node: process.version,
      metro: {learners: seeded.overview.learners, rows: await measure(context.db)}};
    const learners = await growTo(context.db, 100);
    result.synthetic100 = {learners, rows: await measure(context.db)};
    const out = option('--out');
    if (out) writeFileSync(path.resolve(root, out), JSON.stringify(result, null, 2) + '\n');
    for (const [label, part] of [['metro-demo', result.metro], ['synthetic', result.synthetic100]]) {
      console.log(`\n${label} (${part.learners} learners, median of ${RUNS})`);
      for (const r of part.rows) console.log(`  ${r.screen.padEnd(9)} ${String(r.medianMs).padStart(5)}ms ${String(r.reads).padStart(5)} reads`);
    }
  } finally { await context.close(); }
}

async function outer() {
  const env = {...process.env, ...EMULATOR_ENV};
  if (env.JAVA_HOME) { const key = Object.keys(env).find(k => k.toLowerCase() === 'path') || 'PATH'; env[key] = path.join(env.JAVA_HOME, 'bin') + path.delimiter + env[key]; }
  const command = 'node scripts/perf-measure.mjs --inner' + (option('--out') ? ' --out ' + option('--out') : '');
  const child = spawn(process.execPath, ['node_modules/firebase-tools/lib/bin/firebase.js', 'emulators:exec', '--only', 'auth,firestore', '--project', 'demo-driveje', command], {cwd: root, env, stdio: 'inherit'});
  child.on('exit', code => { process.exitCode = code ?? 1; });
}

if (process.argv.includes('--inner')) inner().catch(error => { console.error('portal:perf: ' + error.message); process.exitCode = 1; });
else outer();
