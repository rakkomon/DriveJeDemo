import test,{before,beforeEach,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {publishExportMapping,exportOverview,approveExport,generateExport,acknowledgeExport,checkTemplateHeaders,exportHistory} from '../../lib/server/commands/exports.js';
import {seedBookings,staffActor} from './fixtures/booking.mjs';
// Revision 3: DriveJe Standard profiles and every export guard, on synthetic data only.
const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith('demo-')&&process.env.FIRESTORE_EMULATOR_HOST==='127.0.0.1:8080');
let app,db,env;const now=new Date('2026-11-28T06:00:00Z'),actor=staffActor(),fresh={...actor,authTime:+now/1000},other=staffActor('other','beta');
before(async()=>{env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8080,rules:readFileSync('firestore.rules','utf8')}});app=initializeApp({projectId},'profile-tests');db=getFirestore(app);});
beforeEach(async()=>{await env.clearFirestore();await seedBookings(db);await db.doc('schools/alpha').update({name:'Metro Subang'});});
after(async()=>{await env.clearFirestore();await env.cleanup();await db.terminate();await deleteApp(app);});
async function learner(id,values={},extra={},schoolId='alpha'){
  await db.doc(`enrolments/${id}`).set({schoolId,learner:{fullName:`Learner ${id}`},status:'active',licenceClass:'DA',currentStage:'kpp01_theory',firstStagePaid:true,createdAt:new Date('2026-11-20T02:00:00Z'),snapshot:{packageId:'da',packageVersionId:'da-v1',stages:[{id:'s1',amountSen:100000},{id:'s2',amountSen:278000}]},...extra});
  await db.doc(`registrations/${id}`).set({status:'verified',revision:2,schoolId});
  await db.doc(`learners/${id}/restricted/registration`).set({values:{fullName:`AINA ${id}`,documentType:'ic',documentNumber:'010314-10-0142',dateOfBirth:'2001-03-14',phone:'+60123456789',address:'1 Jalan Fiksyen',postcode:'08000',state:'Selangor',...values}});
}
const publish=(payload,extra={})=>publishExportMapping({db,actor,payload,now,...extra});
const approve=(payload,extra={})=>approveExport({db,actor,payload:{id:'batch-1',rows:[{id:'a',revision:2}],...payload},now,...extra});
const audits=async command=>(await db.collection('auditLog').where('command','==',command).get()).docs.map(d=>d.data());

test('a built-in profile publishes with a server-generated version; the MyDiims draft cannot be used',async()=>{
  const m=await publish({profileId:'driveje-standard-xlsx'});
  assert.match(m.version,/^driveje-standard-xlsx-[0-9a-f]{8}$/);assert.equal(m.format,'xlsx');assert.equal(m.columns[0].field,'learnerRef');assert.equal(m.standardVersion,'1');
  await assert.rejects(publish({profileId:'mydiims-draft'}),{code:'profileDraft'});
  await assert.rejects(publish({profileId:'does-not-exist'}),{code:'invalidRequest'});
  await assert.rejects(publish({version:'bad-transform',columns:[{field:'dateOfBirth',header:'DOB',transform:{type:'date',format:'D/M/Y'}}]}),{code:'invalidRequest'});
  await assert.rejects(publish({version:'bad-field',columns:[{field:'passwordHash',header:'X'}]}),{code:'invalidRequest'});
  await assert.rejects(publish({version:'dup-header',columns:[{field:'fullName',header:'X'},{field:'phone',header:'X'}]}),{code:'invalidRequest'});
  await assert.rejects(publish({profileId:'driveje-standard-csv'},{actor:staffActor('teacher','alpha','instructor')}));
  assert.equal((await audits('export.mapping.publish')).length,1);
});
test('sensitive fields are off by default: the standard file has no IC, date of birth or address, and says so',async()=>{
  await learner('a');const m=await publish({profileId:'driveje-standard-xlsx'});
  await approve({mappingVersion:m.version});
  const file=await generateExport({db,actor,id:'batch-1',now});
  const fields=file.columns.map(c=>c.field);assert.ok(fields.includes('learnerRef')&&fields.includes('fullName')&&fields.includes('postcode'));
  for(const f of ['documentNumber','dateOfBirth','address1','address2'])assert.ok(!fields.includes(f),f);
  const row=Object.fromEntries(file.columns.map((c,i)=>[c.field,file.rows[0][i]]));
  assert.equal(row.learnerRef,'a');assert.equal(row.fullName,'AINA A');assert.equal(row.postcode,'08000');assert.equal(row.phone,'+60 12-345 6789');assert.equal(row.licenceClass,'DA');assert.equal(row.enrolmentDate,'20/11/2026');assert.equal(row.school,'Metro Subang');assert.equal(row.amountDueSen,'378000');
  assert.ok(!JSON.stringify(file.rows).includes('010314-10-0142')&&!JSON.stringify(file.rows).includes('Jalan Fiksyen'));
  assert.equal((await audits('export.approve'))[0].includesSensitive,false);
});
test('including sensitive fields needs an administrator, a recent sign-in, a stated reason, and is audited without values',async()=>{
  await learner('a');const m=await publish({profileId:'driveje-standard-xlsx'});
  const ask={mappingVersion:m.version,includeSensitive:true};
  await assert.rejects(approve({...ask,sensitiveReason:'vendor_import'}),{code:'recentSignInRequired'});
  await assert.rejects(approve(ask,{actor:fresh}),{code:'reasonRequired'});
  await assert.rejects(approve({...ask,sensitiveReason:'curiosity'},{actor:fresh}),{code:'reasonRequired'});
  await assert.rejects(approve({...ask,sensitiveReason:'vendor_import'},{actor:{...fresh,...staffActor('teacher','alpha','instructor'),authTime:fresh.authTime}}));
  await approve({...ask,sensitiveReason:'vendor_import'},{actor:fresh});
  const file=await generateExport({db,actor:fresh,id:'batch-1',now});const row=Object.fromEntries(file.columns.map((c,i)=>[c.field,file.rows[0][i]]));
  assert.equal(row.documentNumber,'010314100142');assert.equal(row.dateOfBirth,'14/03/2001');assert.equal(row.address1,'1 Jalan Fiksyen');
  await assert.rejects(generateExport({db,actor,id:'batch-1',now}),{code:'recentSignInRequired'});
  const [approval]=await audits('export.approve');assert.equal(approval.includesIdentity,true);assert.equal(approval.reason,'vendor_import');assert.ok(!JSON.stringify(await audits('export.approve')).includes('010314'));
  assert.ok((await audits('export.download')).length>=1);
});
test('an unmapped value blocks the row and the batch with a clear reason; fixing the map unblocks it',async()=>{
  await learner('a',{state:'Pulau Pinang'});await learner('b');
  const cols=[{field:'learnerRef',header:'Ref'},{field:'state',header:'State',transform:{type:'map',map:{Selangor:'SEL',Kedah:'KDH'}}}];
  const m=await publish({version:'state-v1',columns:cols});
  const rows=(await exportOverview({db,actor})).rows,byId=Object.fromEntries(rows.map(r=>[r.id,r]));
  assert.equal(byId.a.state,'needs_fixing');assert.deepEqual(byId.a.issue,{code:'unmapped',header:'State',field:'state'});assert.equal(byId.b.state,'ready');
  await assert.rejects(approve({mappingVersion:m.version}),{code:'unmappedValue'});
  await publish({version:'state-v2',columns:[cols[0],{...cols[1],transform:{type:'map',map:{Selangor:'SEL','Pulau Pinang':'PNG'}}}]});
  assert.equal((await exportOverview({db,actor})).rows.find(r=>r.id==='a').state,'ready');
  await approve({mappingVersion:'state-v2'});assert.equal((await generateExport({db,actor,id:'batch-1',now})).rows[0][1],'PNG');
});
test('a value too long for its column is never truncated; it blocks',async()=>{
  await learner('a',{fullName:'A very long name that does not fit the column'});
  await publish({version:'short-v1',columns:[{field:'fullName',header:'Name',maxLength:10}]});
  assert.equal((await exportOverview({db,actor})).rows[0].issue.code,'tooLong');await assert.rejects(approve({mappingVersion:'short-v1'}),{code:'valueTooLong'});
});
test('formula-looking values are escaped, so a cell can never run as a formula',async()=>{
  await learner('a',{fullName:'=HYPERLINK("http://x")'});await publish({version:'name-v1',columns:[{field:'fullName',header:'Name'}]});
  await approve({mappingVersion:'name-v1'});assert.equal((await generateExport({db,actor,id:'batch-1',now})).rows[0][0],`'=HYPERLINK("http://x")`);
});
test('exported means acknowledged; a later correction shows as changed since export and only that row is re-sendable',async()=>{
  await learner('a');await learner('b');const m=await publish({profileId:'driveje-standard-csv'});
  await approve({mappingVersion:m.version,rows:[{id:'a',revision:2},{id:'b',revision:2}]});await generateExport({db,actor,id:'batch-1',now});
  assert.deepEqual((await exportOverview({db,actor})).rows.map(r=>r.state),['ready','ready']);
  await acknowledgeExport({db,actor,payload:{id:'batch-1',rowIds:['a','b'],reference:'OFFICE-1'},now});
  assert.deepEqual((await exportOverview({db,actor})).rows.map(r=>r.state),['exported','exported']);
  await db.doc('learners/a/restricted/registration').update({'values.phone':'+60198765432'});await db.doc('registrations/a').update({revision:3});
  assert.deepEqual((await exportOverview({db,actor})).rows.map(r=>[r.id,r.state]),[['a','changed'],['b','exported']]);
  const h=await exportHistory({db,actor});assert.deepEqual(h.batches.map(b=>[b.id,b.rows,b.generated,b.confirmedRows,b.format]),[['batch-1',2,true,2,'csv']]);
});
test('the header check blocks exports when the vendor template changed',async()=>{
  await learner('a');
  const m=await publish({version:'vendor-v1',columns:[{field:'fullName',header:'Nama Penuh'},{field:'postcode',header:'Poskod'}],sampleHeaders:['Nama Penuh','Poskod'],reviewed:true});
  await assert.rejects(approve({mappingVersion:m.version}),{code:'templateChanged'});
  assert.equal((await checkTemplateHeaders({db,actor,payload:{version:m.version,headers:['Nama Penuh','Poskod','Baharu']},now})).ok,false);
  await assert.rejects(approve({mappingVersion:m.version}),{code:'templateChanged'});
  assert.deepEqual(await checkTemplateHeaders({db,actor,payload:{version:m.version,headers:['Nama Penuh','Poskod']},now}),{ok:true,missing:[],extra:[],reordered:false});
  await approve({mappingVersion:m.version});
  assert.equal((await audits('export.header_check')).length,2);
  await generateExport({db,actor,id:'batch-1',now});
  await checkTemplateHeaders({db,actor,payload:{version:m.version,headers:['Nama Penuh','Poskod','Poskod']},now});
  await assert.rejects(generateExport({db,actor,id:'batch-1',now}),{code:'templateChanged'});
});
test('exports, history and header checks are scoped to the school; other schools and removed staff are refused',async()=>{
  await learner('a');await learner('x',{},{},'beta');const m=await publish({profileId:'driveje-standard-xlsx'});await approve({mappingVersion:m.version});await generateExport({db,actor,id:'batch-1',now});
  assert.deepEqual((await exportOverview({db,actor})).rows.map(r=>r.id),['a']);assert.deepEqual((await exportOverview({db,actor:other})).rows.map(r=>r.id),['x']);
  assert.equal((await exportOverview({db,actor:other})).mapping.version,null);assert.deepEqual((await exportHistory({db,actor:other})).batches,[]);
  await assert.rejects(generateExport({db,actor:other,id:'batch-1',now}),{code:'notFound'});
  await assert.rejects(approveExport({db,actor:other,payload:{id:'b2',mappingVersion:m.version,rows:[{id:'a',revision:2}]},now}),{code:'mappingRequired'});
  await assert.rejects(checkTemplateHeaders({db,actor:other,payload:{version:m.version,headers:['x']},now}),{code:'notFound'});
  await db.doc('portalMemberships/admin').update({active:false});await assert.rejects(exportOverview({db,actor}));await assert.rejects(exportHistory({db,actor}));
});
import {suggestProfileFromSample} from '../../lib/server/commands/exports.js';
import {fakeProvider,unavailableProvider} from '../../lib/server/mappingSuggester.js';
const headers=['Nama Penuh','No. KP','Tarikh Lahir','Kod Cawangan'];
test('AI-assisted mapping only suggests: fake sample in, suggestions out, nothing saved, no learner read; a person approves',async()=>{
  await learner('a');
  const reads=[];const spy={name:'spy',suggest:async input=>{reads.push(JSON.stringify(input));return fakeProvider.suggest(input);}};
  const out=await suggestProfileFromSample({db,actor,payload:{headers,examples:[['AHMAD BIN ABU','000000-00-0000','01/01/2000','X1']]},provider:spy,now});
  assert.equal(out.provider,'spy');assert.equal(out.note,'review_required');assert.equal(out.suggestions.find(s=>s.header==='Kod Cawangan').field,null);
  assert.ok(!reads.join().includes('Learner a')&&!reads.join().includes('AINA')&&!reads.join().includes('010314'));        // the provider only ever sees the sample
  assert.equal((await db.collection('schools/alpha/exportMappings').get()).size,0);assert.equal((await db.doc('schools/alpha/exportConfig/current').get()).exists,false);
  const [log]=await audits('export.sample_suggest');assert.deepEqual([log.columns,log.exampleRows],[4,1]);assert.ok(!JSON.stringify(log).includes('AHMAD'));
  // Real-looking data in the sample never reaches a provider.
  const never={name:'never',suggest:async()=>{throw new Error('provider must not be called');}};
  await assert.rejects(suggestProfileFromSample({db,actor,payload:{headers,examples:[['AINA','900101-01-5544','01/01/2000','X1']]},provider:never,now}),{code:'sampleLooksReal'});
  await assert.rejects(suggestProfileFromSample({db,actor,payload:{headers,examples:[]},provider:unavailableProvider,now}),{code:'providerUnavailable'});
  await assert.rejects(suggestProfileFromSample({db,actor:{...actor,schoolId:'beta'},payload:{headers},provider:fakeProvider,now}));        // a membership in another school does not carry over
  await assert.rejects(suggestProfileFromSample({db,actor:staffActor('teacher','alpha','instructor'),payload:{headers},provider:fakeProvider,now}));
  // Saving a profile made from a sample needs the explicit review flag and a 1:1 match with the vendor headers.
  const cols=[{field:'fullName',header:'Nama Penuh',transform:{type:'upper'}},{field:'documentNumber',header:'No. KP',transform:{type:'ic',dashes:true}},{field:'dateOfBirth',header:'Tarikh Lahir',transform:{type:'date',format:'DD/MM/YYYY'}},{field:'blank',header:'Kod Cawangan'}];
  await assert.rejects(publish({columns:cols,sampleHeaders:headers,profileName:'Vendor X'}),{code:'reviewRequired'});
  await assert.rejects(publish({columns:cols.slice(0,3),sampleHeaders:headers,reviewed:true}),{code:'invalidRequest'});
  const saved=await publish({columns:cols,sampleHeaders:headers,reviewed:true,suggestedBy:'fake',profileName:'Vendor X'});
  assert.equal(saved.source,'sample');assert.deepEqual(saved.approvedHeaders,headers);
  await assert.rejects(approve({mappingVersion:saved.version}),{code:'templateChanged'});    // the template must be checked before use
});
