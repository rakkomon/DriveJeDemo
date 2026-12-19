import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {initializeTestEnvironment,assertFails} from '@firebase/rules-unit-testing';
import {readFileSync} from 'node:fs';
import {getDoc,doc} from 'firebase/firestore';
import {seedBookingLearner,seedBookings,staffActor,bookingPayload} from './fixtures/booking.mjs';
import {requestBooking,decideBooking} from '../../lib/server/commands/booking.js';
import {readRegistration,saveRegistration,revealRegistration,publishRegistrationSchema} from '../../lib/server/commands/registration.js';
import {DEFAULT_REGISTRATION_FIELDS} from '../../lib/app/registrationSchema.js';
import {drainRegistrationOutbox,whatsappNudge} from '../../lib/server/commands/nudges.js';
import {recordPayment,paymentOverview} from '../../lib/server/commands/payments.js';
import {generateClasses,updateClass} from '../../lib/server/commands/setup.js';
import {placeIntake,recordMilestone,pipelineOverview,reconcileIntakes} from '../../lib/server/commands/pipeline.js';
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env,id;const now=new Date('2026-11-12T00:00:00Z'),actor=staffActor(),learner={uid:'registration-learner',emailVerified:true};
const values={fullName:'Test Learner',documentType:'ic',documentNumber:'000101101234',dateOfBirth:'2000-01-01',phone:'+60123456789',address:'Test address',postcode:'40150',state:'Selangor',language:'ms'};
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});app=initializeApp({projectId},'registration-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);await seedBookingLearner(db,learner.uid);const b=await requestBooking({db,actor:learner,payload:bookingPayload,idempotencyKey:'registration-request',now});id=b.enrolmentId;await decideBooking({db,actor,payload:{bookingId:b.bookingId,action:'accept',revision:1},idempotencyKey:'registration-accept',now});});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});
const submit=()=>saveRegistration({db,actor:learner,payload:{id,revision:0,action:'submit',values,noticeVersion:'test-notice'},idempotencyKey:'registration-submit',now});
async function verify(){await submit();await saveRegistration({db,actor,admin:true,payload:{id,revision:1,action:'verify',values:{},reasonCode:'evidence_verified'},idempotencyKey:'registration-verify',now});}
const pay=(extra={})=>recordPayment({db,actor,payload:{id,stageId:'registration',action:'record',amountSen:100000,method:'cash',reference:'LOCAL-RECEIPT'},idempotencyKey:'payment-local-key',now,...extra});
async function secondLearner(){
  const user={uid:'second-learner',emailVerified:true};
  await seedBookingLearner(db,user.uid);
  const b=await requestBooking({db,actor:user,payload:bookingPayload,idempotencyKey:'second-request-key',now});
  await decideBooking({db,actor,payload:{bookingId:b.bookingId,action:'accept',revision:1},idempotencyKey:'second-accept-key',now});
  await saveRegistration({db,actor:user,payload:{id:b.enrolmentId,revision:0,action:'submit',values,noticeVersion:'test-notice'},idempotencyKey:'second-submit-key',now});
  await saveRegistration({db,actor,admin:true,payload:{id:b.enrolmentId,revision:1,action:'verify',values:{},reasonCode:'evidence_verified'},idempotencyKey:'second-verify-key',now});return b.enrolmentId;
}
const intakes=()=>generateClasses({db,actor,payload:{from:'2026-11-16',weeks:1,capacity:1},now});
test('paid and registered learners automatically overflow into the next intake without duplicate seats',async()=>{
  await verify();const second=await secondLearner();await intakes();
  await Promise.all([pay(),pay({payload:{id:second,stageId:'registration',action:'record',amountSen:100000,method:'cash',reference:'SECOND'},idempotencyKey:'second-payment-key'})]);
  const rows=(await pipelineOverview({db,actor})).rows;assert.equal(new Set(rows.map(r=>r.intakeId)).size,2);
  const first=(await db.doc(`enrolments/${id}`).get()).data();await placeIntake({db,actor,id,now});assert.equal((await db.doc(`schools/alpha/classes/${first.intakeId}`).get()).data().reservedCount,1);
  const occupied=rows.find(r=>r.id===second).intakeId;
  await assert.rejects(placeIntake({db,actor,id,classId:occupied,reasonCode:'learner_requested',evidenceRef:'evidence-move-1',now}),{code:'classFull'});
  assert.equal((await db.doc(`enrolments/${id}`).get()).data().intakeId,first.intakeId);
  await assert.rejects(updateClass({db,actor,payload:{id:first.intakeId,revision:(await db.doc(`schools/alpha/classes/${first.intakeId}`).get()).data().revision,capacity:1,status:'closed'},now}),{code:'seatsOccupied'});
  assert.equal((await pipelineOverview({db,actor:staffActor('other','beta')})).rows.length,0);
});
test('one final seat has one owner and reversal holds the seat for office policy review',async()=>{
  await verify();const second=await secondLearner();await intakes();
  await updateClass({db,actor,payload:{id:'kpp01-2026-11-22',revision:1,capacity:1,status:'closed'},now});
  const paid=await Promise.all([pay(),pay({payload:{id:second,stageId:'registration',action:'record',amountSen:100000,method:'cash',reference:'SECOND'},idempotencyKey:'second-payment-key'})]);
  const assigned=(await pipelineOverview({db,actor})).rows.filter(r=>r.intakeId);assert.equal(assigned.length,1);
  const owner=assigned[0].id,entry=paid[owner===id?0:1];
  await recordPayment({db,actor,payload:{id:owner,stageId:'registration',action:'reverse',sourceEntryId:entry.entryId,reasonCode:'refund_approved'},idempotencyKey:'capacity-reverse-key',now});
  assert.equal((await db.doc('schools/alpha/classes/kpp01-2026-11-21').get()).data().reservedCount,1);
  assert.equal((await db.doc('intakeJobs/'+owner).get()).data().status,'review_required');
  await reconcileIntakes({db,actor,now});assert.equal((await db.doc('schools/alpha/classes/kpp01-2026-11-21').get()).data().reservedCount,1);
});
test('milestones require evidence, monotonic dates and current revision, and failed tests enter retake',async()=>{
  await verify();await intakes();await pay();
  const e=(await db.doc(`enrolments/${id}`).get()).data(),date=new Date('2026-11-23');
  await assert.rejects(recordMilestone({db,actor,payload:{id,revision:e.stageRevision,result:'passed',occurredOn:'2026-11-11',evidenceRef:'evidence-1'},idempotencyKey:'milestone-too-early',now}),{code:'invalidRequest'});
  const input={db,actor,payload:{id,revision:e.stageRevision,result:'passed',occurredOn:'2026-11-21',evidenceRef:'evidence-1'},idempotencyKey:'milestone-pass-key',now:date};
  const next=await recordMilestone(input);assert.equal(next.stage,'kpp01_computer');assert.deepEqual(await recordMilestone(input),next);
  const fail=await recordMilestone({...input,payload:{...input.payload,revision:next.revision,result:'failed',occurredOn:'2026-11-22',evidenceRef:'evidence-2',details:{score:38,total:50}},idempotencyKey:'milestone-fail-key'});assert.equal(fail.stage,'retake');
  await assert.rejects(recordMilestone({...input,idempotencyKey:'milestone-stale-key'}),{code:'recordChanged'});
  await assert.rejects(placeIntake({db,actor:staffActor('other','beta'),id,now}),{code:'notFound'});
});
test('payments require verified registration and exact approved stages; retries are append-once',async()=>{
  await assert.rejects(pay(),{code:'registrationIncomplete'});await verify();
  await assert.rejects(pay({payload:{id,stageId:'registration',action:'record',amountSen:99999,method:'cash',reference:'LOCAL'}}),{code:'exactStageAmountRequired'});
  const result=await pay();assert.deepEqual(await pay(),result);assert.equal((await db.collection('paymentLedger').get()).size,1);
  const e=(await db.doc(`enrolments/${id}`).get()).data();assert.equal(e.firstStagePaid,true);
  const overview=await paymentOverview({db,actor});assert.equal(overview.rows[0].stages[0].receivedSen,100000);
  assert.equal((await paymentOverview({db,actor:staffActor('other','beta')})).rows.length,0);
  await assert.rejects(pay({actor:staffActor('other','beta')}),{code:'notFound'});
});
test('concurrent stage payments have one winner and reversal preserves the original entry',async()=>{
  await verify();const contenders=await Promise.allSettled([pay(),pay({idempotencyKey:'payment-local-key-two'})]);assert.equal(contenders.filter(r=>r.status==='fulfilled').length,1);
  const entry=contenders.find(r=>r.status==='fulfilled').value;
  const reverse=()=>recordPayment({db,actor,payload:{id,stageId:'registration',action:'reverse',sourceEntryId:entry.entryId,reasonCode:'refund_approved'},idempotencyKey:'payment-reverse-key',now});
  const result=await reverse();assert.deepEqual(await reverse(),result);assert.equal((await db.collection('paymentLedger').get()).size,2);
  assert.equal((await db.doc(`paymentLedger/${entry.entryId}`).get()).data().kind,'recorded');assert.equal((await db.doc(`enrolments/${id}`).get()).data().firstStagePaid,false);
  await assert.rejects(recordPayment({db,actor,payload:{id,stageId:'registration',action:'reverse',sourceEntryId:entry.entryId,reasonCode:'refund_approved'},idempotencyKey:'payment-reverse-again',now}),{code:'reversalUnavailable'});
});
test('acceptance produces one fake email with a registration link; replay sends nothing',async()=>{
  const pending=await db.collection('outbox').where('type','==','registration.invited').get();assert.equal(pending.size,1);
  assert.equal((await drainRegistrationOutbox({db,websiteOrigin:'http://localhost:4180',now})).delivered,1);
  assert.equal((await drainRegistrationOutbox({db,websiteOrigin:'http://localhost:4180',now})).delivered,0);
  const mail=(await db.collection('emulatorMail').get()).docs[0].data();assert.ok(mail.link.endsWith(id));assert.equal(mail.sender,'fake');assert.equal(mail.recipientUid,learner.uid);
  assert.equal(JSON.stringify(mail).includes(values.documentNumber),false);
  await assert.rejects(drainRegistrationOutbox({db,websiteOrigin:'https://example.org',now}),{code:'emulatorOnly'});
});
test('WhatsApp nudge is scoped and audited without phone/message values or delivery claims',async()=>{
  const result=await whatsappNudge({db,actor,payload:{id},websiteOrigin:'http://localhost:4180',now});assert.ok(result.url.startsWith('https://wa.me/60'));assert.ok(decodeURIComponent(result.url).includes('/app/registration?id='));
  await assert.rejects(whatsappNudge({db,actor:staffActor('other','beta'),payload:{id},websiteOrigin:'http://localhost:4180',now}),{code:'notFound'});
  const audit=(await db.collection('auditLog').where('command','==','registration.nudge_sent').get()).docs[0].data();assert.equal(audit.delivery,'unverified');assert.equal(audit.url,undefined);assert.equal(audit.phone,undefined);
});
test('acceptance starts registration; submission is private, pinned and repeat-safe',async()=>{
  assert.equal((await db.doc(`enrolments/${id}`).get()).data().status,'awaitingRegistration');
  assert.equal((await db.collection(`enrolments/${id}/stageBalances`).get()).size,0);
  const result=await submit();assert.deepEqual(await submit(),result);
  const read=await readRegistration({db,actor:learner,id});assert.equal(read.status,'submitted');assert.equal(JSON.stringify(read).includes(values.documentNumber),false);
  await publishRegistrationSchema({db,actor,payload:{version:'next',noticeVersion:'next',fields:DEFAULT_REGISTRATION_FIELDS},now});
  assert.equal((await readRegistration({db,actor:learner,id})).schema.version,'test-v1');
  await assert.rejects(saveRegistration({db,actor:learner,payload:{id,revision:0,action:'draft',values:{}},idempotencyKey:'registration-conflict',now}),{code:'recordChanged'});
});
test('only current own-school admin can reveal, with recent sign-in and durable audit',async()=>{
  await submit();
  await assert.rejects(revealRegistration({db,actor,payload:{id,purpose:'registration_review'},now}),{code:'recentSignInRequired'});
  const recent={...actor,authTime:+now/1000};
  await assert.rejects(revealRegistration({db,actor:{...staffActor('other','beta'),authTime:+now/1000},payload:{id,purpose:'registration_review'},now}),{code:'notFound'});
  const result=await revealRegistration({db,actor:recent,payload:{id,purpose:'registration_review'},now});assert.equal(result.values.documentNumber,values.documentNumber);
  const audits=(await db.collection('auditLog').where('command','==','registration.reveal').get()).docs;assert.equal(audits.length,1);assert.equal(JSON.stringify(audits.map(d=>d.data())).includes(values.documentNumber),false);
  await db.doc('portalMemberships/admin').update({active:false});await assert.rejects(revealRegistration({db,actor:recent,payload:{id,purpose:'registration_review'},now}));
});
test('ownership, reasons, incomplete fields and direct restricted reads fail closed',async()=>{
  await assert.rejects(readRegistration({db,actor:{uid:'stranger',emailVerified:true},id}),{code:'notFound'});
  await assert.rejects(saveRegistration({db,actor:learner,payload:{id,revision:0,action:'submit',values:{},noticeVersion:'test-notice'},idempotencyKey:'registration-invalid',now}),{code:'registrationIncomplete'});
  await submit();
  await assert.rejects(saveRegistration({db,actor,admin:true,payload:{id,revision:1,action:'verify',values:{}},idempotencyKey:'registration-no-reason',now}),{code:'reasonRequired'});
  const verified=await saveRegistration({db,actor,admin:true,payload:{id,revision:1,action:'verify',values:{},reasonCode:'evidence_verified'},idempotencyKey:'registration-verify',now});assert.equal(verified.status,'verified');
  const client=env.authenticatedContext('admin',{schoolId:'alpha',schoolRole:'schoolAdmin',portalVersion:1}).firestore();await assertFails(getDoc(doc(client,`learners/${id}/restricted/registration`)));
});

// Reviewed workbook approval never treats download as vendor import.

import {publishExportMapping,exportOverview,approveExport,generateExport,acknowledgeExport} from '../../lib/server/commands/exports.js';
import {xlsxFile} from '../../lib/server/exportFiles.js';
import ExcelJS from 'exceljs';
const mapping={version:'report-v1',columns:[{field:'enrolmentId',header:'Reference'},{field:'fullName',header:'Nama'}]};
async function approved(){await verify();await pay();await publishExportMapping({db,actor,payload:mapping,now});await approveExport({db,actor,payload:{id:'batch-1',mappingVersion:mapping.version,rows:[{id,revision:2}]},now});}
test('reviewed exports pin records, preserve string cells and distinguish acknowledgment from generation',async()=>{
 await approved();const data=await generateExport({db,actor,id:'batch-1',now});assert.equal(data.columns.some(c=>c.field==='documentNumber'),false);
 assert.equal((await exportOverview({db,actor})).rows[0].state,'ready');
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await xlsxFile({columns:[{header:'Text'}],rows:[['=1+2'],['000123'],['Nur 文\nAli']]}));
 assert.equal(workbook.getWorksheet(1).getCell('A2').value,'=1+2');assert.equal(workbook.getWorksheet(1).getCell('A3').value,'000123');assert.equal(workbook.getWorksheet(1).getCell('A4').value,'Nur 文\nAli');
 await acknowledgeExport({db,actor,payload:{id:'batch-1',rowIds:[id],reference:'OFFICE-IMPORT'},now});assert.equal((await exportOverview({db,actor})).rows[0].state,'exported');
 await saveRegistration({db,actor,admin:true,payload:{id,revision:2,action:'verify',values:{fullName:'Updated name'},reasonCode:'learner_correction'},idempotencyKey:'export-edit-record',now});
 assert.equal((await exportOverview({db,actor})).rows[0].state,'changed');await assert.rejects(generateExport({db,actor,id:'batch-1',now}),{code:'recordChanged'});
});
test('export tenant, expiry, current approver and sensitive-field authorization fail closed',async()=>{
 await approved();await assert.rejects(generateExport({db,actor:staffActor('other','beta'),id:'batch-1',now}),{code:'notFound'});
 await assert.rejects(generateExport({db,actor,id:'batch-1',now:new Date(+now+16*60000)}),{code:'exportExpired'});
 await publishExportMapping({db,actor,payload:{version:'identity-v1',columns:[{field:'documentNumber',header:'IC'}]},now});
 const payload={id:'batch-identity',mappingVersion:'identity-v1',rows:[{id,revision:2}],purpose:'registration_transfer',sensitiveReason:'vendor_import'};
 await assert.rejects(approveExport({db,actor,payload,now}),{code:'recentSignInRequired'});
 const fresh={...actor,authTime:+now/1000};
 await assert.rejects(approveExport({db,actor:fresh,payload:{...payload,id:'batch-no-reason',sensitiveReason:undefined},now}),{code:'reasonRequired'});
 await approveExport({db,actor:fresh,payload,now});assert.equal((await generateExport({db,actor:fresh,id:payload.id,now})).rows[0][0],values.documentNumber);
 const audits=await db.collection('auditLog').where('command','==','export.approve').get();assert.ok(audits.docs.some(d=>d.data().includesIdentity===true));assert.ok(!JSON.stringify(audits.docs.map(d=>d.data())).includes(values.documentNumber));
 await db.doc('schools/alpha/staff/admin').update({active:false});await assert.rejects(generateExport({db,actor:fresh,id:payload.id,now}),{code:'notSchoolStaff'});
});
test('incomplete, cross-school and changed revisions cannot be approved, nor ungenerated batches acknowledged',async()=>{
 await publishExportMapping({db,actor,payload:mapping,now});const input={db,actor,payload:{id:'batch-unready',mappingVersion:mapping.version,rows:[{id,revision:0}]},now};
 await assert.rejects(approveExport(input),{code:'recordChanged'});await verify();await pay();await assert.rejects(approveExport(input),{code:'recordChanged'});
 await approveExport({...input,payload:{...input.payload,rows:[{id,revision:2}]}});
 await assert.rejects(acknowledgeExport({db,actor,payload:{id:'batch-unready',rowIds:[id],reference:'X'},now}),{code:'exportNotGenerated'});
 await assert.rejects(approveExport({...input,actor:staffActor('other','beta')}));
});

import {setupReadiness} from '../../lib/server/commands/setupReadiness.js';
test('setup progress derives from current records, never import counts or client completion flags',async()=>{
 const before=await setupReadiness({db,actor});assert.equal(before.total,9);assert.equal(before.cards.find(c=>c.id==='notifications').status,'not_started');
 await publishExportMapping({db,actor,payload:mapping,now});const mapped=await setupReadiness({db,actor});assert.equal(mapped.complete,before.complete+1);
 await db.doc('schools/alpha/exportConfig/current').delete();assert.equal((await setupReadiness({db,actor})).complete,before.complete);
 const other=await setupReadiness({db,actor:staffActor('other','beta')});assert.equal(other.cards.find(c=>c.id==='registration').status,'not_started');
 await db.doc('schools/alpha/staff/admin').update({active:false});await assert.rejects(setupReadiness({db,actor}),{code:'notSchoolStaff'});
});
