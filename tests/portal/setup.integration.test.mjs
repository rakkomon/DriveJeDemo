import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc} from 'firebase/firestore';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {saveSetup,listSetup,generateClasses,updateClass} from '../../lib/server/commands/setup.js';
import {requestBooking,decideBooking} from '../../lib/server/commands/booking.js';
import {classOffer} from '../../lib/server/commands/classOffers.js';
import {metroImportPlan} from '../../lib/server/metroImport.js';
import {seedBookingLearner,seedBookings,staffActor,bookingPayload} from './fixtures/booking.mjs';
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;
const actor=staffActor(),now=new Date('2026-11-16T00:00:00Z');
const campus={name:'Test campus',address:'Test address',ownCircuit:true,testCentre:null,active:true};
const pkg={packageId:'test-da',name:'Test DA',licenceClass:'DA',transmission:'auto',baseSen:350000,practicalHours:{paid:16,free:4,total:20},untilPass:true,timeToComplete:'Test duration',vehicle:'Test car',stages:[{id:'first',amountSen:100000,trigger:'Acceptance'},{id:'last',amountSen:278000,trigger:'Before lessons'}],variants:[],consentVersion:'test-terms',published:true};
const save=(kind,id,data,revision=0,extra={})=>saveSetup({db,actor,payload:{kind,id,data,revision},idempotencyKey:`setup-${kind}-${id}-${revision}-0001`,now,...extra});
const booking=async(uid='learner',extra={})=>{
  await seedBookingLearner(db,uid);
  return requestBooking({db,actor:{uid,emailVerified:true},payload:bookingPayload,idempotencyKey:`booking-${uid}-0001`,now,...extra});
};
const offer=(b,action='offer',classId='kpp01-2026-11-21',revision=1,extra={})=>classOffer({db,actor,payload:{bookingId:b.bookingId,revision,action,...(action==='offer'?{classId}:{})},idempotencyKey:`offer-${action}-${b.bookingId}-${revision}`,now,...extra});
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});app=initializeApp({projectId},'setup-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});

test('all setup categories enforce current membership, role and tenant scope',async()=>{
  const samples=[['profile','school',campus],['packageVersions','version',pkg],['hours','hours',{weekly:Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map(d=>[d,['08:00','16:00']])),closures:[],holidayPolicy:null,lessonMinutes:null}],['vehicles','car',{registration:'TEST1',model:'Test',licenceClasses:['DA'],active:true}],['availability','teacher',{instructorUid:'teacher',intervals:[],blocks:[]}]];
  for(const [kind,id,data]of samples){
    await assert.rejects(save(kind,id,data,0,{actor:{}}));
    await assert.rejects(save(kind,id,data,0,{actor:staffActor('teacher','alpha','instructor')}));
    await assert.rejects(save(kind,id,data,0,{actor:{...actor,authVersion:99}}));
    await save(kind,id,data);
    const rows=await listSetup({db,actor:staffActor('other','beta'),kind});assert.equal(rows.records.length,kind==='profile'?0:0);
    await db.doc('portalMemberships/admin').update({active:false});
    await assert.rejects(listSetup({db,actor,kind}));await db.doc('portalMemberships/admin').update({active:true});
  }
});
test('drafts preserve missing answers; publication is versioned and quote snapshots immutable',async()=>{
  await save('packageVersions','draft',{...pkg,stages:null,published:false});
  assert.ok((await db.doc('schools/alpha/packageVersions/draft').get()).data().missingFields.includes('stages'));
  await assert.rejects(save('packageVersions','bad',{...pkg,stages:null}),{code:'needsMetroAnswer'});
  await assert.rejects(save('packageVersions','sum',{...pkg,stages:[{id:'a',amountSen:1,trigger:'A'},{id:'b',amountSen:1,trigger:'B'}]}),{code:'invalidStages'});
  await save('packageVersions','v1',pkg);
  const b=await booking('new',{payload:{...bookingPayload,packageId:pkg.packageId,packageVersionId:'v1',consentVersion:pkg.consentVersion}});
  await assert.rejects(save('packageVersions','v1',{...pkg,name:'Changed'},1),{code:'publishedVersionImmutable'});
  await save('packageVersions','v2',{...pkg,name:'New version'});
  assert.equal((await db.doc(`bookings/${b.bookingId}`).get()).data().snapshot.totalSen,378000);
});
test('setup retries and competing revisions do not overwrite each other',async()=>{
  const first=await save('profile','school',campus);assert.deepEqual(await save('profile','school',campus),first);
  const results=await Promise.allSettled([save('profile','school',{...campus,name:'A'},1,{idempotencyKey:'concurrent-save-key-a'}),save('profile','school',{...campus,name:'B'},1,{idempotencyKey:'concurrent-save-key-b'})]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
});
test('Metro import normalizes every placeholder, maps B Full, creates drafts and preserves known prices',async()=>{
  const raw=JSON.parse(readFileSync('docs/handoff/metro-setup.json','utf8')),{plan,missingFields}=metroImportPlan(raw);
  assert.ok(missingFields.includes('locations[0].kpp01.seatLimit'));assert.ok(!JSON.stringify(plan).includes('TO_CONFIRM'));
  for(const row of plan)await save(row.kind,row.id,row.data);
  const all=await listSetup({db,actor,kind:'packageVersions'});
  const full=all.records.find(r=>r.licenceClass==='BFULL');assert.equal(full.baseSen,130000);assert.equal(full.published,false);
  assert.equal(all.records.find(r=>r.packageId==='da-until-pass').baseSen,350000);
});
test('learner evidence controls variant acceptance without changing the enrolled price',async()=>{
  const variant={...pkg,packageId:'b2',licenceClass:'B2',baseSen:80000,stages:[{id:'a',amountSen:40000,trigger:'First'},{id:'b',amountSen:46400,trigger:'Last'}],variants:[{condition:'learnerHasNoMyKad',baseSen:90000,stages:[{id:'a',amountSen:40000,trigger:'First'},{id:'b',amountSen:57200,trigger:'Last'}]}]};
  await save('packageVersions','b2',variant);
  const facts={hasMyKad:false,licencesHeld:[],b2IssuedOn:null,pickup:true,language:'en'};
  const b=await booking('variant',{payload:{...bookingPayload,packageId:'b2',packageVersionId:'b2',consentVersion:'test-terms',facts}});
  const decision=()=>decideBooking({db,actor,payload:{bookingId:b.bookingId,revision:1,action:'accept'},idempotencyKey:'variant-decision-key',now});
  // Evidence is checked at registration verification, not booking acceptance.
  await assert.rejects(save('learners',b.enrolmentId,{fullName:'Test',phone:'010',licenceClass:'B2',...facts,evidenceStatus:'verified'},1,{actor:staffActor('other','beta')}),{code:'notFound'});
  await save('learners',b.enrolmentId,{fullName:'Test',phone:'010',licenceClass:'B2',...facts,evidenceStatus:'verified'},1);
  await decision();assert.equal((await db.doc(`bookings/${b.bookingId}`).get()).data().snapshot.totalSen,97200);
});
test('weekly class generation is bounded, deterministic and requires confirmed capacity',async()=>{
  const payload={from:'2026-11-16',weeks:2,capacity:1};
  await assert.rejects(generateClasses({db,actor,payload:{...payload,capacity:null},now}));
  assert.equal((await generateClasses({db,actor,payload,now})).created,4);
  assert.equal((await generateClasses({db,actor,payload,now})).created,0);
  await assert.rejects(generateClasses({db,actor,payload:{...payload,weeks:13},now}));
});
async function classes(){await generateClasses({db,actor,payload:{from:'2026-11-16',weeks:2,capacity:1},now});}
test('old class offers cannot reserve unpaid seats',async()=>{const b=await booking();await assert.rejects(offer(b),{code:'intakeWorkflowRequired'});});

test('new private setup and seat records deny direct writes and cross-school reads',async()=>{
  await save('profile','school',campus);await classes();const b=await booking();
  const other=env.authenticatedContext('other',{schoolId:'beta',schoolRole:'schoolAdmin',portalVersion:1}).firestore();
  const own=env.authenticatedContext('admin',{schoolId:'alpha',schoolRole:'schoolAdmin',portalVersion:1}).firestore();
  await assertFails(getDoc(doc(other,'schools/alpha/profile/school')));
  await assertSucceeds(getDoc(doc(own,'schools/alpha/profile/school')));
  await assertFails(setDoc(doc(own,'schools/alpha/profile/school'),{active:false}));
  await assertFails(getDoc(doc(own,'schools/alpha/classes/kpp01-2026-11-21/seats/learner')));
  await assertFails(getDoc(doc(own,`learners/${b.enrolmentId}/restricted/identity`)));
});
test('vehicles, packages and availability get server-generated IDs per school; nobody types an ID',async()=>{
  const vehicle={registration:'ABC 1',model:'Test car',licenceClasses:['DA'],active:true};
  const call=(kind,data,key,extra={})=>saveSetup({db,actor,payload:{kind,revision:0,data},idempotencyKey:key,now,...extra});
  const first=await call('vehicles',vehicle,'vehicle-create-key-0001'),second=await call('vehicles',{...vehicle,registration:'ABC 2'},'vehicle-create-key-0002');
  assert.deepEqual([first.id,second.id],['vh-0001','vh-0002']);
  assert.equal((await db.doc('schools/alpha/vehicles/vh-0002').get()).data().registration,'ABC 2');
  // A retry with the same key returns the same record instead of allocating another ID.
  assert.equal((await call('vehicles',vehicle,'vehicle-create-key-0001')).id,'vh-0001');
  assert.equal((await db.doc('schools/alpha/vehicles/vh-0003').get()).exists,false);
  // Another school has its own sequence and cannot see these records.
  const other=staffActor('other','beta');
  assert.equal((await call('vehicles',vehicle,'vehicle-create-key-0003',{actor:other})).id,'vh-0001');
  assert.equal((await listSetup({db,actor:other,kind:'vehicles'})).records.length,1);
  // Packages derive their package ID from the class and number their versions; stage IDs are filled in.
  const {packageId,...noPackageId}=pkg;
  const v1=await call('packageVersions',{...noPackageId,stages:pkg.stages.map(({id,...row})=>row),published:false},'package-create-key-0001'),v2=await call('packageVersions',{...noPackageId,published:false},'package-create-key-0002');
  assert.notEqual(v1.id,v2.id);assert.match(v1.id,/^da-v\d+$/);assert.match(v2.id,/^da-v\d+$/);
  const saved=(await db.doc(`schools/alpha/packageVersions/${v1.id}`).get()).data();
  assert.equal(saved.packageId,'da');assert.ok(saved.stages.every((s,i)=>s.id===`stage-${i+1}`));
  // Generation is only for new records and only for the kinds that have it.
  await assert.rejects(saveSetup({db,actor,payload:{kind:'learners',revision:0,data:{}},idempotencyKey:'learner-create-key-0001',now}),{code:'invalidRequest'});
  await assert.rejects(saveSetup({db,actor,payload:{kind:'vehicles',revision:1,data:vehicle},idempotencyKey:'vehicle-create-key-0009',now}),{code:'invalidRequest'});
  await assert.rejects(call('vehicles',vehicle,'vehicle-create-key-0004',{actor:staffActor('teacher','alpha','instructor')}));
  // Staff of another school cannot overwrite a generated ID either.
  await assert.rejects(saveSetup({db,actor:other,payload:{kind:'vehicles',id:'vh-0002',revision:1,data:vehicle},idempotencyKey:'vehicle-update-key-0001',now}));
  assert.equal((await db.doc('schools/alpha/vehicles/vh-0002').get()).data().registration,'ABC 2');
});
