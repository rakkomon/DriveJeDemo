import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {setupReadiness} from '../../lib/server/commands/setupReadiness.js';
import {exportOverview} from '../../lib/server/commands/exports.js';
import {pipelineOverview} from '../../lib/server/commands/pipeline.js';
import {seedBookings,staffActor} from './fixtures/booking.mjs';
// Revision 3: the three screens that showed "unavailable" or an empty list (Settings, Export, Pipeline) must
// survive imported records that are incomplete or oddly shaped, and must never leak another school's records.
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;const actor=staffActor();
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});app=initializeApp({projectId},'resilience-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});
const enrolment=(extra={})=>({schoolId:'alpha',learner:{fullName:'Fictional Learner'},status:'active',licenceClass:'DA',currentStage:'registered',stageRevision:0,...extra});

test('setup readiness survives malformed imported records instead of failing the whole screen',async()=>{
  await db.doc('schools/alpha/packageVersions/odd-1').set({published:true,baseSen:350000,stages:'TO_CONFIRM'});
  await db.doc('schools/alpha/packageVersions/odd-2').set({published:true,baseSen:'x',stages:[null,{amountSen:'1'}]});
  await db.doc('schools/alpha/packageVersions/odd-3').set({published:true,stages:{a:1}});
  await db.doc('schools/alpha/profile/school').set({name:42,address:null,active:'yes'});
  await db.doc('schools/alpha/vehicles/v').set({active:true,missingFields:'not-a-list'});
  const result=await setupReadiness({db,actor});
  assert.equal(result.total,9);assert.equal(result.cards.length,9);
  // The valid seeded package still counts; the malformed ones are ignored rather than breaking the screen.
  assert.equal(result.cards.find(c=>c.id==='stages').status,'complete');
  assert.equal(result.cards.find(c=>c.id==='vehicles').status,'needs_answer');
  assert.ok(result.cards.every(c=>['complete','needs_answer','not_started'].includes(c.status)));
});
test('setup readiness is refused for removed staff and another school sees none of this school',async()=>{
  await db.doc('schools/alpha/packageVersions/da-v2').set({published:true,baseSen:350000,stages:[{id:'a',amountSen:100000},{id:'b',amountSen:278000}]});
  const mine=await setupReadiness({db,actor});assert.equal(mine.cards.find(c=>c.id==='stages').status,'complete');
  const other=await setupReadiness({db,actor:staffActor('other','beta')});assert.equal(other.schoolId,'beta');assert.equal(other.cards.find(c=>c.id==='stages').status,'not_started');
  await db.doc('portalMemberships/admin').update({active:false});await assert.rejects(setupReadiness({db,actor}));
});
test('export list still loads with a record that has no registration and a receipt without a mapping',async()=>{
  await db.doc('enrolments/no-registration').set(enrolment());
  await db.doc('enrolments/with-receipt').set(enrolment({firstStagePaid:true}));
  await db.doc('registrations/with-receipt').set({status:'verified',revision:1});
  await db.doc('schools/alpha/exportReceipts/with-receipt').set({revision:1,mappingVersion:'old',hash:'x',approvedAt:new Date(0)});
  const result=await exportOverview({db,actor});
  const byId=Object.fromEntries(result.rows.map(r=>[r.id,r.state]));
  assert.equal(byId['no-registration'],'needs_fixing');
  assert.equal(byId['with-receipt'],'changed');
  assert.equal(result.mapping.version,null);
});
test('export and pipeline lists never include another school\'s learners',async()=>{
  await db.doc('enrolments/alpha-learner').set(enrolment());
  await db.doc('enrolments/beta-learner').set(enrolment({schoolId:'beta',learner:{fullName:'Other School Learner'}}));
  const mine=await exportOverview({db,actor}),pipe=await pipelineOverview({db,actor});
  assert.deepEqual(mine.rows.map(r=>r.id),['alpha-learner']);assert.deepEqual(pipe.rows.map(r=>r.id),['alpha-learner']);
  const theirs=await exportOverview({db,actor:staffActor('other','beta')}),theirPipe=await pipelineOverview({db,actor:staffActor('other','beta')});
  assert.deepEqual(theirs.rows.map(r=>r.id),['beta-learner']);assert.deepEqual(theirPipe.rows.map(r=>r.id),['beta-learner']);
  await db.doc('portalMemberships/other').update({active:false});
  await assert.rejects(exportOverview({db,actor:staffActor('other','beta')}));await assert.rejects(pipelineOverview({db,actor:staffActor('other','beta')}));
});
test('the pipeline lists accepted learners even before any intake exists, and hides requests nobody accepted',async()=>{
  await db.doc('enrolments/accepted').set(enrolment({status:'awaitingRegistration'}));
  await db.doc('enrolments/waiting').set(enrolment({status:'awaitingSchool'}));
  await db.doc('enrolments/declined').set(enrolment({status:'declined'}));
  const pipe=await pipelineOverview({db,actor});
  assert.deepEqual(pipe.rows.map(r=>r.id),['accepted']);assert.deepEqual(pipe.classes,[]);
});
import {paymentOverview} from '../../lib/server/commands/payments.js';
test('payment overview returns plain ISO dates in order and never another school\'s ledger',async()=>{
  await db.doc('enrolments/p1').set(enrolment({snapshot:{stages:[{id:'s1',amountSen:100000,trigger:'On acceptance'},{id:'s2',amountSen:278000,trigger:null}]}}));
  await db.doc('enrolments/p2').set(enrolment({schoolId:'beta',snapshot:{stages:[{id:'s1',amountSen:50000,trigger:'x'}]}}));
  await db.doc('registrations/p1').set({status:'verified',schoolId:'alpha'});
  await db.doc('paymentLedger/l2').set({schoolId:'alpha',enrolmentId:'p1',stageId:'s1',kind:'reversed',amountSen:100000,recordedAt:new Date('2026-11-14T02:00:00Z'),occurredAt:new Date('2026-11-14T02:00:00Z')});
  await db.doc('paymentLedger/l1').set({schoolId:'alpha',enrolmentId:'p1',stageId:'s1',kind:'recorded',amountSen:100000,recordedAt:new Date('2026-11-12T02:00:00Z'),occurredAt:new Date('2026-11-12T02:00:00Z')});
  await db.doc('paymentLedger/l3').set({schoolId:'beta',enrolmentId:'p1',stageId:'s1',kind:'recorded',amountSen:999,recordedAt:new Date('2026-11-13T02:00:00Z')});
  const mine=await paymentOverview({db,actor}),theirs=await paymentOverview({db,actor:staffActor('other','beta')});
  assert.deepEqual(mine.rows.map(r=>r.id),['p1']);assert.deepEqual(theirs.rows.map(r=>r.id),['p2']);
  assert.deepEqual(mine.rows[0].entries.map(e=>[e.id,e.recordedAt]),[['l1','2026-11-12T02:00:00.000Z'],['l2','2026-11-14T02:00:00.000Z']]);
  assert.equal(mine.rows[0].registrationVerified,true);assert.equal(theirs.rows[0].entries.length,0);
});
