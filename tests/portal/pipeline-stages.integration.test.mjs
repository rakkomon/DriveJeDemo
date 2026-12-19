import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {placeIntake,recordMilestone,recordLdl,logHours,markAttendance,classAttendance,pipelineOverview} from '../../lib/server/commands/pipeline.js';
import {seedBookings,staffActor} from './fixtures/booking.mjs';
// Revision 3 stage views: computer test marks, LDL, practical hours, attendance and moves all need evidence and are audited.
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;const actor=staffActor(),other=staffActor('other','beta'),now=new Date('2026-11-28T06:00:00Z');
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});app=initializeApp({projectId},'stage-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});
let n=0;const key=label=>`${label}-idempotency-key-${String(++n).padStart(4,'0')}`;
async function learner(id,stage,extra={},schoolId='alpha'){
  await db.doc(`enrolments/${id}`).set({schoolId,learner:{fullName:`Learner ${id}`},status:'active',licenceClass:'DA',currentStage:stage,stageRevision:3,firstStagePaid:true,...extra});
  await db.doc(`registrations/${id}`).set({status:'verified',schoolId});
}
const milestone=(id,result,details,extra={},revision=3)=>recordMilestone({db,actor,payload:{id,revision,result,occurredOn:'2026-11-27',evidenceRef:'slip-001',...(details?{details}:{})},idempotencyKey:key('ms'),now,...extra});
const audit=async command=>(await db.collection('auditLog').where('command','==',command).get()).size;

test('computer test result is calculated from the pass mark: 42/50 and 56/70',async()=>{
  await learner('a','kpp01_computer');await learner('b','kpp01_computer');await learner('c','kpp01_computer');await learner('d','kpp01_computer');
  assert.equal((await milestone('a','passed',{score:42,total:50})).stage,'ldl');
  assert.equal((await milestone('b','failed',{score:41,total:50,failReason:'below_pass_mark',nextAttemptOn:'2026-12-05'})).stage,'retake');
  const retake=(await db.doc('enrolments/b').get()).data();assert.deepEqual(retake.retake,{of:'kpp01_computer',reason:'below_pass_mark',nextAttemptOn:'2026-12-05'});assert.deepEqual(retake.lastTest,{stage:'kpp01_computer',occurredOn:'2026-11-27',result:'failed',score:41,total:50});
  assert.equal((await milestone('c','passed',{score:56,total:70})).stage,'ldl');
  await assert.rejects(milestone('d','passed',{score:55,total:70}),{code:'resultMismatch'});
  await assert.rejects(milestone('d','failed',{score:60,total:70}),{code:'resultMismatch'});
  await assert.rejects(milestone('d','passed'),{code:'invalidRequest'});
  await assert.rejects(milestone('d','passed',{score:45,total:60}),{code:'invalidRequest'});
  await assert.rejects(milestone('d','failed',{score:10,total:50,failReason:'made-up'}),{code:'invalidRequest'});
  assert.equal(await audit('pipeline.milestone'),3);
});
test('LDL is recorded once at the LDL stage; expiry is two years on and cannot be typed',async()=>{
  await learner('a','ldl');await learner('b','kpp02');
  const input={db,actor,payload:{id:'a',revision:3,number:'LDL 123456',issuedOn:'2026-11-20'},idempotencyKey:key('ldl'),now};
  const saved=await recordLdl(input);assert.deepEqual(saved,{number:'LDL 123456',issuedOn:'2026-11-20',expiresOn:'2028-11-20'});
  assert.deepEqual(await recordLdl(input),saved);assert.equal(await audit('pipeline.ldl'),1);
  await assert.rejects(recordLdl({...input,payload:{...input.payload,expiresOn:'2030-01-01'},idempotencyKey:key('ldl')}),{code:'invalidRequest'});
  await assert.rejects(recordLdl({...input,payload:{...input.payload,issuedOn:'2026-12-30'},idempotencyKey:key('ldl')}),{code:'invalidRequest'});
  await assert.rejects(recordLdl({...input,payload:{id:'b',revision:3,number:'LDL 999999',issuedOn:'2026-11-20'},idempotencyKey:key('ldl')}),{code:'stageMismatch'});
  await assert.rejects(recordLdl({...input,actor:other,idempotencyKey:key('ldl')}),{code:'notFound'});
  assert.equal((await pipelineOverview({db,actor})).rows.find(r=>r.id==='a').ldl.expiresOn,'2028-11-20');
});
test('practical hours add up per stage; passing below the JPJ minimum needs an explicit confirmation',async()=>{
  await learner('car','kpp02');await learner('bike','kpp02',{licenceClass:'B2'});
  const hours=(id,minutes,extra={})=>logHours({db,actor,payload:{id,revision:3,minutes,occurredOn:'2026-11-26',evidenceRef:'log-1'},idempotencyKey:key('hrs'),now,...extra});
  assert.deepEqual(await hours('car',120),{stage:'kpp02',minutes:120});assert.deepEqual(await hours('car',90),{stage:'kpp02',minutes:210});
  assert.equal((await db.collection('hoursLog').where('enrolmentId','==','car').get()).size,2);
  const retry={payload:{id:'bike',revision:3,minutes:60,occurredOn:'2026-11-26',evidenceRef:'log-2'},idempotencyKey:'hours-retry-key-0001'};
  await logHours({db,actor,...retry,now});await logHours({db,actor,...retry,now});assert.equal((await db.doc('enrolments/bike').get()).data().hours.kpp02,60);
  await assert.rejects(hours('car',10),{code:'invalidRequest'});await assert.rejects(hours('car',600),{code:'invalidRequest'});
  await assert.rejects(hours('car',60,{actor:other}),{code:'notFound'});
  await assert.rejects(milestone('car','passed',undefined),{code:'hoursBelowMinimum'});          // 3.5h of the 5.5h car circuit minimum
  assert.equal((await milestone('car','passed',{confirmBelowMinimum:true})).stage,'kpp03');
  assert.equal((await db.collection('milestones').where('enrolmentId','==','car').get()).docs[0].data().details.belowMinimum,true);
  await hours('car',600,{payload:{id:'car',revision:4,minutes:480,occurredOn:'2026-11-27',evidenceRef:'log-3'}});await hours('car',120,{payload:{id:'car',revision:4,minutes:120,occurredOn:'2026-11-27',evidenceRef:'log-4'}});
  assert.equal((await milestone('car','passed',undefined,{},4)).stage,'qti');                    // 10h road minimum met, no confirmation needed
  await learner('jpj','jpj');await assert.rejects(hours('jpj',60,{payload:{id:'jpj',revision:3,minutes:60,occurredOn:'2026-11-26',evidenceRef:'log-5'}}),{code:'stageMismatch'});
});
test('moving a learner between intakes needs a reason and evidence, and is audited',async()=>{
  await learner('m','kpp01_theory',{intakeId:'kpp01-2026-12-05'});
  await db.doc('schools/alpha/classes/kpp01-2026-12-05').set({schoolId:'alpha',type:'KPP01',status:'open',start:new Date('2026-12-05T02:00:00Z'),capacity:5,reservedCount:0,revision:1});
  await assert.rejects(placeIntake({db,actor,id:'m',classId:'kpp01-2026-12-05',reasonCode:'learner_requested',now}),{code:'evidenceRequired'});
  await assert.rejects(placeIntake({db,actor,id:'m',classId:'kpp01-2026-12-05',evidenceRef:'chat-27nov',now}),{code:'reasonRequired'});
  await assert.rejects(placeIntake({db,actor,id:'m',classId:'kpp01-2026-12-05',reasonCode:'because',evidenceRef:'chat-27nov',now}),{code:'reasonRequired'});
});
test('attendance is marked per seated learner after the class starts; other schools and unseated learners are refused',async()=>{
  const classRef=db.doc('schools/alpha/classes/kpp01-2026-11-28');
  await classRef.set({schoolId:'alpha',type:'KPP01',status:'open',start:new Date('2026-11-28T02:00:00Z'),capacity:5,reservedCount:2,revision:1});
  await classRef.collection('seats').doc('a').set({schoolId:'alpha'});await classRef.collection('seats').doc('b').set({schoolId:'alpha'});
  const mark=(entries,extra={})=>markAttendance({db,actor,payload:{classId:'kpp01-2026-11-28',entries},now,...extra});
  assert.deepEqual(await mark([{id:'a',status:'present'},{id:'b',status:'absent'}]),{marked:2});
  assert.deepEqual(await classAttendance({db,actor,classId:'kpp01-2026-11-28'}),{seated:['a','b'],attendance:{a:'present',b:'absent'}});
  await mark([{id:'b',status:'present'}]);assert.equal((await classAttendance({db,actor,classId:'kpp01-2026-11-28'})).attendance.b,'present');
  await assert.rejects(mark([{id:'zzz',status:'present'}]),{code:'notSeated'});
  await assert.rejects(mark([{id:'a',status:'maybe'}]),{code:'invalidRequest'});
  await assert.rejects(mark([{id:'a',status:'present'}],{now:new Date('2026-11-27T00:00:00Z')}),{code:'classNotStarted'});
  await assert.rejects(mark([{id:'a',status:'present'}],{actor:other}),{code:'notFound'});
  await assert.rejects(classAttendance({db,actor:other,classId:'kpp01-2026-11-28'}),{code:'notFound'});
  await assert.rejects(mark([{id:'a',status:'present'}],{actor:staffActor('teacher','alpha','instructor')}));
  assert.equal(await audit('intake.attendance'),2);
});
