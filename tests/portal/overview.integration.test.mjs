import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {portalOverview,NOT_TRACKED} from '../../lib/server/commands/overview.js';
import {seedBookings,staffActor} from './fixtures/booking.mjs';
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;const actor=staffActor(),now=new Date('2026-11-28T02:00:00Z');
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});app=initializeApp({projectId},'overview-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});
const day=n=>new Date(+now+n*86400000);
const booking=(id,schoolId,status,extra={})=>db.doc(`bookings/${id}`).set({schoolId,status,createdAt:day(-1),contact:{fullName:`Fictional ${id}`,phone:'0100000000'},snapshot:{name:'DA',licenceClass:'DA',totalSen:378000},revision:1,...extra});
const enrolment=(id,schoolId,extra={})=>db.doc(`enrolments/${id}`).set({schoolId,learner:{fullName:`Learner ${id}`},status:'active',licenceClass:'DA',currentStage:'registered',snapshot:{stages:[{id:'s1',amountSen:100000},{id:'s2',amountSen:278000}]},...extra});

test('overview counts only what is recorded and lists what is not tracked',async()=>{
  await booking('b1','alpha','requested');await booking('b2','alpha','accepted');await booking('b3','alpha','declined');await booking('b4','alpha','accepted',{createdAt:day(-20)});
  await enrolment('e1','alpha',{firstStagePaid:true,intakeId:'kpp01-2026-11-28',currentStage:'kpp01_theory'});await enrolment('e2','alpha');
  await db.doc('registrations/e1').set({status:'verified',schoolId:'alpha'});
  await db.doc('enrolments/e1/stageBalances/s1').set({receivedSen:100000});
  await db.doc('schools/alpha/classes/kpp01-2026-11-28').set({start:day(0.5),capacity:20,reservedCount:18,status:'open'});
  await db.doc('schools/alpha/classes/kpp01-2026-12-20').set({start:day(22),capacity:20,reservedCount:0,status:'open'});
  const o=await portalOverview({db,actor,now});
  assert.equal(o.requests.total,4);assert.equal(o.requests.lastSevenDays,3);assert.equal(o.requests.requested,1);assert.equal(o.requests.acceptanceRate,67);
  assert.deepEqual(o.funnel.map(f=>[f.key,f.count]),[['requested',4],['accepted',2],['registrationVerified',1],['firstStagePaid',1],['placed',1]]);
  assert.equal(o.learners,2);assert.equal(o.byStage.find(s=>s.key==='kpp01_theory').count,1);assert.equal(o.byStage.find(s=>s.key==='registered').count,1);
  assert.deepEqual(o.byClass,[{licenceClass:'DA',count:2}]);
  assert.equal(o.money.collectedSen,100000);assert.equal(o.money.outstandingSen,2*378000-100000);assert.equal(o.money.learnersWithBalance,2);
  assert.deepEqual(o.upcoming.map(c=>[c.id,c.reserved,c.capacity]),[['kpp01-2026-11-28',18,20]]);
  assert.deepEqual(o.notTracked,NOT_TRACKED);assert.ok(o.notTracked.includes('listingViews'));
  assert.equal(o.requests.recent.length,4);
});
test('an empty school has zero counts and no invented acceptance rate',async()=>{
  const o=await portalOverview({db,actor,now});
  assert.equal(o.requests.total,0);assert.equal(o.requests.acceptanceRate,null);assert.equal(o.money.collectedSen,0);assert.deepEqual(o.upcoming,[]);assert.deepEqual(o.requests.recent,[]);
});
test('staff of another school see only their own school; instructors and removed staff are refused',async()=>{
  await booking('a1','alpha','requested');await booking('b1','beta','requested');await booking('b2','beta','accepted');await enrolment('ea','alpha');await enrolment('eb','beta');
  const mine=await portalOverview({db,actor,now}),theirs=await portalOverview({db,actor:staffActor('other','beta'),now});
  assert.equal(mine.requests.total,1);assert.equal(theirs.requests.total,2);assert.equal(mine.learners,1);assert.equal(theirs.learners,1);
  assert.ok(!JSON.stringify(mine).includes('Fictional b1')&&!JSON.stringify(mine).includes('Learner eb'));
  await assert.rejects(portalOverview({db,actor:staffActor('teacher','alpha','instructor'),now}));
  await assert.rejects(portalOverview({db,actor:{...actor,schoolId:'beta'},now}));
  await db.doc('portalMemberships/admin').update({active:false});await assert.rejects(portalOverview({db,actor,now}));
});
