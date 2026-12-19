import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import ExcelJS from 'exceljs';
import {assertLocalTarget, seedLocalFixtures} from '../../scripts/portal-local-fixtures.mjs';
import {seedMetroDemo} from '../../scripts/portal-local-scenarios.mjs';
import {approveExport, exportOverview, generateExport} from '../../lib/server/commands/exports.js';
import {portalOverview} from '../../lib/server/commands/overview.js';
import {paymentOverview} from '../../lib/server/commands/payments.js';
import {pipelineOverview} from '../../lib/server/commands/pipeline.js';
import {xlsxFile} from '../../lib/server/exportFiles.js';
import {addDays, thisWeekend} from '../../lib/app/todayRules.js';

const projectId = 'demo-driveje';
const schoolId = 'metro-puchong';
const actor = {uid: 'local-admin', schoolId, role: 'schoolAdmin', authVersion: 1};
const other = {...actor, uid: 'local-other', schoolId: 'other-school'};
// The scenario follows the day it runs (Malaysia time).
const now = new Date();
const saturday = thisWeekend(now).saturday;

test('Metro seeding refuses a non-emulator target and mismatched clients before any write', async () => {
  const original = process.env.FIREBASE_TARGET;
  try {
    process.env.FIREBASE_TARGET = 'staging';
    await assert.rejects(seedMetroDemo({db: null, auth: null, now}), /exact loopback emulator endpoints/);
  } finally {
    if (original === undefined) delete process.env.FIREBASE_TARGET;
    else process.env.FIREBASE_TARGET = original;
  }
  await assert.rejects(seedMetroDemo({db: {projectId: 'different-project'}, auth: null, now}), /emulator clients/);
});

test('Metro history is repeatable and visible through the school-scoped read and export commands', async () => {
  assertLocalTarget();
  const env = await initializeTestEnvironment({projectId, firestore: {host: '127.0.0.1', port: 8080}});
  let context;
  try {
    await env.clearFirestore();
    context = await seedLocalFixtures({generateDefaultClasses: false});
    const {db} = context;
    const input = {...context, now};
    const result = await seedMetroDemo(input);
    const auditCount = () => db.collection('auditLog').count().get().then(s => s.data().count);
    const auditBefore = await auditCount();
    assert.deepEqual(await seedMetroDemo(input), result);
    assert.equal(await auditCount(), auditBefore);

    const overview = await portalOverview({db, actor, now});
    assert.deepEqual(overview, result.overview);
    assert.deepEqual(
      [overview.requests.total, overview.requests.requested, overview.requests.accepted, overview.requests.declined],
      [37, 5, 30, 2],
    );
    assert.equal(overview.learners, 30);
    assert.deepEqual(overview.funnel.map(row => row.count), [37, 30, 25, 21, 22]);
    assert.deepEqual(Object.fromEntries(overview.byStage.map(row => [row.key, row.count])), {
      registered: 8, kpp01_theory: 11, kpp01_computer: 0, ldl: 3, kpp02: 0,
      kpp03: 3, qti: 0, jpj: 0, pdl: 4, retake: 1,
    });
    assert.deepEqual(overview.money, {collectedSen: 3546720, outstandingSen: 4164480, learnersWithBalance: 21});

    const pipeline = await pipelineOverview({db, actor, now});
    assert.equal(pipeline.classes.length, 16);
    // This weekend's Saturday class has 7 of 10 seats taken, next weekend's Saturday 4 of 10.
    assert.equal(pipeline.classes.find(c => c.id === result.thisWeekendClassId).reservedCount, 7);
    assert.equal(pipeline.classes.find(c => c.id === result.nextWeekendClassId).reservedCount, 4);
    assert.ok(pipeline.classes.every(klass => klass.capacity === 10));
    const full = pipeline.classes.find(klass => klass.id === result.fullClass.id);
    assert.equal(full.id, 'kpp01-' + addDays(saturday, -41));
    assert.equal(full.reservedCount, full.capacity);
    assert.equal(result.overflowClassId, 'kpp01-' + addDays(saturday, -35));
    assert.equal(pipeline.rows.find(row => row.id === result.overflowId).intakeId, result.overflowClassId);

    const payments = [];
    let cursor = null;
    do {
      const page = await paymentOverview({db, actor, cursor});
      payments.push(...page.rows);
      cursor = page.nextCursor;
    } while (cursor);
    const ledger = await db.collection('paymentLedger').where('schoolId', '==', schoolId).get();
    const net = entries => entries.reduce((sum, entry) => sum + (entry.kind === 'reversed' ? -1 : 1) * entry.amountSen, 0);
    assert.equal(payments.length, 37);
    assert.equal(ledger.size, 36);
    assert.equal(ledger.docs.filter(doc => doc.data().kind === 'reversed').length, 1);
    assert.equal(net(ledger.docs.map(doc => doc.data())), overview.money.collectedSen);
    assert.equal(net(payments.flatMap(row => row.entries)), overview.money.collectedSen);
    assert.equal(payments.flatMap(row => row.stages).reduce((sum, stage) => sum + stage.receivedSen, 0), overview.money.collectedSen);

    const ready = [];
    let mapping;
    do {
      const page = await exportOverview({db, actor, cursor});
      mapping = page.mapping;
      ready.push(...page.rows.filter(row => row.state === 'ready'));
      cursor = page.nextCursor;
    } while (cursor);
    assert.equal(ready.length, 21);
    const payload = {id: 'metro-xlsx-test', mappingVersion: mapping.version,
      rows: ready.map(({id, revision}) => ({id, revision}))};
    await assert.rejects(approveExport({db, actor, now, payload: {...payload,
      rows: [{...payload.rows[0], revision: 0}]}}), {code: 'recordChanged'});
    await approveExport({db, actor, now, payload});
    const exported = await generateExport({db, actor, now, id: payload.id});
    assert.equal(exported.format, 'xlsx');
    assert.ok(exported.columns.every(column => !['documentNumber', 'dateOfBirth', 'address1'].includes(column.field)));
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await xlsxFile(exported));
    const sheet = workbook.getWorksheet('Learners');
    assert.equal(sheet.rowCount, 22);
    assert.deepEqual(sheet.getRow(1).values.slice(1), exported.columns.map(column => column.header));
    sheet.eachRow(row => row.eachCell(cell => assert.equal(typeof cell.value, 'string')));
    await assert.rejects(generateExport({db, actor, id: payload.id, now: new Date(+now + 16 * 60000)}), {code: 'exportExpired'});
    await assert.rejects(generateExport({db, actor: other, now, id: payload.id}), {code: 'notFound'});

    assert.equal((await portalOverview({db, actor: other, now})).requests.total, 0);
    assert.deepEqual((await paymentOverview({db, actor: other})).rows, []);
    assert.deepEqual((await pipelineOverview({db, actor: other, now})).classes, []);
    assert.deepEqual((await pipelineOverview({db, actor: other, now})).rows, []);
    assert.deepEqual((await exportOverview({db, actor: other})).rows, []);
  } finally {
    await env.clearFirestore();
    await env.cleanup();
    await context?.close();
  }
});
