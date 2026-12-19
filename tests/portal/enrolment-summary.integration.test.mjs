import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {seedBookingLearner,seedBookings,staffActor,bookingPayload} from './fixtures/booking.mjs';
import {requestBooking,decideBooking} from '../../lib/server/commands/booking.js';
import {saveRegistration} from '../../lib/server/commands/registration.js';
import {recordPayment,paymentOverview} from '../../lib/server/commands/payments.js';
import {generateClasses} from '../../lib/server/commands/setup.js';
import {pipelineOverview,recordLdl,recordMilestone} from '../../lib/server/commands/pipeline.js';
import {portalOverview} from '../../lib/server/commands/overview.js';
import {addDays,malaysiaDate} from '../../lib/app/todayRules.js';
import {enrolmentSummary} from '../../lib/server/enrolmentSummary.js';
import {countReads} from '../../lib/server/perf.js';
import {assertBackfillTarget,backfillEnrolmentSummary} from '../../scripts/ops/backfill-enrolment-summary.mjs';
import {seedLocalFixtures} from '../../scripts/portal-local-fixtures.mjs';
import {seedMetroDemo} from '../../scripts/portal-local-scenarios.mjs';
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;
const actor=staffActor(),learner={uid:'summary-learner',emailVerified:true},now=new Date('2026-11-12T00:00:00Z');
const values={fullName:'Test Learner',documentType:'ic',documentNumber:'000101101234',dateOfBirth:'2000-01-01',phone:'+60123456789',address:'Test address',postcode:'40150',state:'Selangor',language:'ms'};
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080}});app=initializeApp({projectId},'summary-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});

// The summary a fresh read of the source records gives, next to the one the last command stored.
async function freshSummary(database,id){
  const enrolment=(await database.doc(`enrolments/${id}`).get()).data();
  const registration=(await database.doc(`registrations/${id}`).get()).data();
  const balances=await database.collection(`enrolments/${id}/stageBalances`).get();
  return {stored:enrolment.summary,fresh:enrolmentSummary({enrolment,registrationStatus:registration?.status||null,balances:balances.docs.map(d=>({id:d.id,receivedSen:d.data().receivedSen}))})};
}
async function assertFresh(database,id,label){const {stored,fresh}=await freshSummary(database,id);assert.ok(stored,label+': summary written');assert.deepEqual(stored,fresh,label);return stored;}

test('accept, registration submit/verify, payment record/reverse and intake placement keep summary equal to the source records',async()=>{
  await seedBookings(db);await seedBookingLearner(db,learner.uid);
  const b=await requestBooking({db,actor:learner,payload:bookingPayload,idempotencyKey:'summary-request-key',now});const id=b.enrolmentId;
  await decideBooking({db,actor,payload:{bookingId:b.bookingId,action:'accept',revision:1},idempotencyKey:'summary-accept-key',now});
  assert.deepEqual(await assertFresh(db,id,'decideBooking accept'),{registrationStatus:null,receivedSen:0,totalSen:378000,paidStageCount:0,firstStagePaid:false,currentStage:'registered',intakeClassId:null,ldlExpiresOn:null,stageReceivedSen:{}});
  await saveRegistration({db,actor:learner,payload:{id,revision:0,action:'submit',values,noticeVersion:'test-notice'},idempotencyKey:'summary-submit-key',now});
  assert.equal((await assertFresh(db,id,'saveRegistration submit')).registrationStatus,'submitted');
  await saveRegistration({db,actor,admin:true,payload:{id,revision:1,action:'verify',values:{},reasonCode:'evidence_verified'},idempotencyKey:'summary-verify-key',now});
  assert.equal((await assertFresh(db,id,'saveRegistration verify')).registrationStatus,'verified');
  await saveRegistration({db,actor,admin:true,payload:{id,revision:2,action:'verify',values:{postcode:'40100'},reasonCode:'learner_correction'},idempotencyKey:'summary-edit-key',now});
  assert.equal((await assertFresh(db,id,'saveRegistration edit')).registrationStatus,'verified');
  await generateClasses({db,actor,payload:{from:'2026-11-14',weeks:1,capacity:5},now});
  const paid=await recordPayment({db,actor,payload:{id,stageId:'registration',action:'record',amountSen:100000,method:'cash',reference:'LOCAL-RECEIPT'},idempotencyKey:'summary-payment-key',now});
  const placed=await assertFresh(db,id,'recordPayment record + placeIntake');
  assert.deepEqual([placed.receivedSen,placed.paidStageCount,placed.firstStagePaid,placed.currentStage,typeof placed.intakeClassId],[100000,1,true,'kpp01_theory','string']);
  assert.deepEqual(placed.stageReceivedSen,{registration:100000});
  await recordPayment({db,actor,payload:{id,stageId:'registration',action:'reverse',sourceEntryId:paid.entryId,reasonCode:'duplicate_payment'},idempotencyKey:'summary-reverse-key',now});
  const reversed=await assertFresh(db,id,'recordPayment reverse');
  assert.deepEqual([reversed.receivedSen,reversed.paidStageCount,reversed.firstStagePaid],[0,0,false]);
});

// The Metro fixtures create Auth emulator users; remove them so other suites can seed the same users.
const clearAuth=()=>fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${projectId}/accounts`,{method:'DELETE'});
test('Metro: every seeded summary is fresh; LDL and milestones update it; screens are identical with, without and after backfilling summary',async()=>{
  await clearAuth();
  const context=await seedLocalFixtures({generateDefaultClasses:false});
  try{
    const metroDb=context.db,metro={uid:'local-admin',schoolId:'metro-puchong',role:'schoolAdmin',authVersion:1},at=new Date(),day=malaysiaDate(at);
    await seedMetroDemo({...context,now:at});
    const enrolments=await metroDb.collection('enrolments').where('schoolId','==','metro-puchong').get();
    const visible=enrolments.docs.filter(d=>!['declined','awaitingSchool'].includes(d.data().status));
    assert.equal(visible.length,30);
    assert.equal(enrolments.size,37);
    for(const doc of enrolments.docs)await assertFresh(metroDb,doc.id,'metro '+doc.data().status+' '+doc.data().currentStage);
    // A learner who passed the computer test is at the LDL stage: record the LDL, then pass it.
    const atLdl=visible.find(d=>d.data().currentStage==='ldl'&&!d.data().ldl),e=atLdl.data();
    await recordLdl({db:metroDb,actor:metro,payload:{id:atLdl.id,revision:e.stageRevision,number:'LOCAL 9999',issuedOn:addDays(day,-1)},idempotencyKey:'summary-ldl-key-0001',now:at});
    assert.equal((await assertFresh(metroDb,atLdl.id,'recordLdl')).ldlExpiresOn,String(+addDays(day,-1).slice(0,4)+2)+addDays(day,-1).slice(4));
    await recordMilestone({db:metroDb,actor:metro,payload:{id:atLdl.id,revision:e.stageRevision,result:'passed',occurredOn:day,evidenceRef:'summary-ldl-pass'},idempotencyKey:'summary-milestone-key-1',now:at});
    assert.equal((await assertFresh(metroDb,atLdl.id,'recordMilestone')).currentStage,'kpp02');

    const screens=async()=>{const payments=[];let cursor=null;do{const page=await paymentOverview({db:metroDb,actor:metro,cursor});payments.push(page);cursor=page.nextCursor;}while(cursor);
      return {overview:await portalOverview({db:metroDb,actor:metro,now:at}),pipeline:await pipelineOverview({db:metroDb,actor:metro,now:at}),payments};};
    const withSummary=await screens();
    const batch=metroDb.batch();enrolments.docs.forEach(d=>batch.update(d.ref,{summary:FieldValue.delete()}));await batch.commit();
    const withoutSummary=await screens();
    assert.deepEqual(withoutSummary,withSummary);
    const dry=await backfillEnrolmentSummary({db:metroDb,schoolId:'metro-puchong'});
    assert.deepEqual(dry,{scanned:37,upToDate:0,missing:37,outdated:0,written:0});
    assert.equal((await metroDb.doc(`enrolments/${atLdl.id}`).get()).data().summary,undefined,'dry run writes nothing');
    const applied=await backfillEnrolmentSummary({db:metroDb,schoolId:'metro-puchong',apply:true});
    assert.deepEqual(applied,{scanned:37,upToDate:0,missing:37,outdated:0,written:37});
    for(const doc of visible)await assertFresh(metroDb,doc.id,'backfilled');
    assert.deepEqual(await screens(),withSummary);
    assert.deepEqual(await backfillEnrolmentSummary({db:metroDb,schoolId:'metro-puchong'}),{scanned:37,upToDate:37,missing:0,outdated:0,written:0});
  }finally{await context.close();await clearAuth();}
});

test('backfill --apply refuses production; dry run is allowed only where the target is valid',()=>{
  const emulator={FIREBASE_TARGET:'emulator',FIREBASE_PROJECT_ID:'demo-driveje'};
  assert.doesNotThrow(()=>assertBackfillTarget(emulator,true));
  assert.doesNotThrow(()=>assertBackfillTarget({FIREBASE_TARGET:'staging',FIREBASE_PROJECT_ID:'driveje-school-portal'},true));
  assert.throws(()=>assertBackfillTarget({FIREBASE_TARGET:'production',FIREBASE_PROJECT_ID:'driveje-9fb19'},true),/runbook/);
  assert.throws(()=>assertBackfillTarget({FIREBASE_TARGET:'staging',FIREBASE_PROJECT_ID:'driveje-9fb19'},true),/runbook/);
});

// Synthetic learners written directly, then summarised by the backfill, so the only variable is the learner count.
async function synthetic(count){
  await seedBookings(db);
  for(let start=0;start<count;start+=100){const batch=db.batch();
    for(let i=start;i<Math.min(count,start+100);i++){const id=`synthetic-${String(i).padStart(3,'0')}`;
      batch.set(db.doc(`enrolments/${id}`),{schoolId:'alpha',learner:{fullName:`Learner ${i}`},status:'active',licenceClass:'DA',currentStage:'registered',firstStagePaid:i%2===0,snapshot:{stages:[{id:'s1',amountSen:100000},{id:'s2',amountSen:278000}]}});
      batch.set(db.doc(`registrations/${id}`),{schoolId:'alpha',status:i%3===0?'submitted':'verified'});
      if(i%2===0)batch.set(db.doc(`enrolments/${id}/stageBalances/s1`),{receivedSen:100000});}
    await batch.commit();}
}
test('overview and pipeline read at most 5 documents beyond the page queries, whatever the learner count',async()=>{
  const measured={};
  for(const count of [5,40]){
    await env.clearFirestore();await synthetic(count);
    const before=countReads(db);const legacy=await portalOverview({db:before.db,actor,now});
    await backfillEnrolmentSummary({db,apply:true});
    const overview=countReads(db);const result=await portalOverview({db:overview.db,actor,now});
    const pipeline=countReads(db);await pipelineOverview({db:pipeline.db,actor,now});
    assert.deepEqual(result,legacy,'same numbers with summary');
    // Page queries: bookings (none here), the enrolment page and classes (none here).
    assert.ok(overview.stats.reads<=5+count,`overview ${count}: ${overview.stats.reads}`);
    assert.ok(pipeline.stats.reads<=5+count,`pipeline ${count}: ${pipeline.stats.reads}`);
    assert.ok(before.stats.reads>=count*2,'without summary every learner costs extra reads');
    measured[count]={overview:overview.stats,pipeline:pipeline.stats};
  }
  assert.equal(measured[5].overview.operations,measured[40].overview.operations);
  assert.equal(measured[40].overview.reads-measured[5].overview.reads,35);
  assert.equal(measured[40].pipeline.reads-measured[5].pipeline.reads,35);
});
