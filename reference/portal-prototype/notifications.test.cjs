const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('./notifications.js');
const {validatePaymentEvent,paymentEventKeys}=require('../../lib/portal/paymentEventContract.cjs');
const admin={id:'admin',role:'admin'},rahim={id:'i1',role:'instructor'},farah={id:'i2',role:'instructor'};
const act=(s,c,p={},a=admin)=>D.dispatch(s,a,c,p);
const own=(s,a,type)=>D.notificationsFor(s,a).filter(n=>n.type===type&&n.status==='open');
const learner=s=>s.learners.find(p=>p.id==='s7');
function paid(){let s=act(D.seed(),'accept',{learnerId:'s7'});return act(s,'payment-record',{learnerId:'s7',index:0,amount:72000,method:'cash',reference:'NOTIFY-01',eventId:'notify-payment'});}
test('school booking notification precedes payment; instructors get no request prematurely',()=>{
  let s=D.seed();assert.equal(own(s,admin,'BookingRequested').length,1);assert.equal(own(s,rahim,'AssignmentRequested').length,0);
  s=act(s,'accept',{learnerId:'s7'});assert.equal(own(s,admin,'BookingRequested').length,0);assert.ok(own(s,admin,'PaymentDue').some(n=>n.enrolmentId==='s7'));
  s=paid();assert.equal(own(s,rahim,'AssignmentRequested').length,1);assert.equal(own(s,farah,'AssignmentRequested').length,0);assert.equal(own(s,admin,'PaymentDue').filter(n=>n.enrolmentId==='s7').length,0);
});
test('read is per recipient, persists through reload, and never accepts the request',()=>{
  let s=paid(),n=own(s,rahim,'AssignmentRequested')[0];
  assert.throws(()=>act(s,'notification-read',{id:n.id},farah),/not available/);
  s=act(s,'notification-read',{id:n.id},rahim);s=D.migrate(JSON.parse(JSON.stringify(s)));
  n=own(s,rahim,'AssignmentRequested')[0];assert.equal(n.readAt,s.now);assert.equal(n.actionable,true);assert.equal(D.currentAssignment(s,learner(s)).status,'pending');
  assert.deepEqual(act(s,'payment-replay',{eventId:'notify-payment'}),s);
});
test('acceptance resolves request alert and produces admin update plus prerequisite action',()=>{
  let s=paid();s=act(s,'assignment-accept',{id:D.currentAssignment(s,learner(s)).id},rahim);
  assert.equal(own(s,rahim,'AssignmentRequested').length,0);assert.equal(own(s,admin,'AssignmentAccepted').length,1);
  const next=own(s,rahim,'NextStep').find(n=>n.enrolmentId==='s7');assert.match(next.body,/registration/);assert.equal(next.target.view,'learner');
  s=act(s,'milestone',{learnerId:'s7',kind:'registered',reference:'DEMO-NOTIFY'});
  assert.equal(own(s,rahim,'NextStep').find(n=>n.enrolmentId==='s7').target.action,'book');
  s=act(s,'schedule',{learnerId:'s7',stage:'KPP01',day:'2026-10-18',time:'13:00',duration:60,instructor:'i1',vehicle:'v1'},rahim);
  assert.equal(own(s,rahim,'NextStep').filter(n=>n.enrolmentId==='s7').length,0);
});
test('decline notifies office; reassignment withdraws old action and notifies new nominee',()=>{
  let s=paid(),old=own(s,rahim,'AssignmentRequested')[0];
  s=act(s,'assignment-decline',{id:D.currentAssignment(s,learner(s)).id,reason:'No capacity'},rahim);
  assert.match(own(s,admin,'NeedsAssignment')[0].body,/No capacity/);
  s=act(s,'reassign',{learnerId:'s7',instructor:'i2'});
  assert.equal(own(s,admin,'NeedsAssignment').length,0);assert.equal(own(s,rahim,'AssignmentRequested').length,0);assert.equal(own(s,farah,'AssignmentRequested').length,1);
  const closed=s.notifications.find(n=>n.id===old.id);assert.equal(closed.status,'resolved');assert.equal(closed.target,null);assert.equal(closed.actionable,false);
});
test('deactivation removes inbox access and raises needs-assignment',()=>{
  let s=act(paid(),'staff-deactivate',{id:'i1',reason:'Left school'});assert.equal(D.notificationsFor(s,rahim).length,0);
  assert.ok(own(s,admin,'NeedsAssignment').some(n=>n.enrolmentId==='s7'));
});
test('mark all read does not resolve actions or modify another recipient receipts',()=>{
  let s=paid();const before=own(s,admin,'PaymentDue')[0];s=act(s,'notifications-read-all',{},rahim);
  assert.ok(D.notificationsFor(s,rahim).filter(n=>n.status==='open').every(n=>n.readAt!==null));
  assert.equal(own(s,rahim,'AssignmentRequested').length,1);assert.deepEqual(s.notifications.find(n=>n.id===before.id),before);
});
test('missing nominee is an admin alert; stages deduplicate; reversal alerts both roles',()=>{
  let s=act(D.seed(),'accept',{learnerId:'s7'});learner(s).instructor='missing';
  s=act(s,'payment-record',{learnerId:'s7',index:0,amount:72000,method:'cash',reference:'NO-NOMINEE'});
  assert.ok(own(s,admin,'NeedsAssignment').some(n=>n.enrolmentId==='s7'));
  s=act(s,'payment-record',{learnerId:'s5',index:1,amount:63000,method:'cash',reference:'STAGE-PAID',eventId:'stage-notify'});
  assert.equal(own(s,rahim,'StageReady').length,1);assert.deepEqual(act(s,'payment-replay',{eventId:'stage-notify'}),s);
  s=act(s,'payment-void',{learnerId:'s5',index:1,reason:'Receipt reversed'});
  assert.equal(own(s,rahim,'StageReady').length,0);assert.equal(own(s,rahim,'PaymentReversed').length,1);assert.equal(own(s,admin,'PaymentReversed').length,1);
});
test('migration backfills current requests once and notification projection omits money',()=>{
  const legacy=require('./acceptance.js').seed();let s=D.migrate(legacy);assert.deepEqual(D.migrate(s),s);
  s=paid();for(const n of D.notificationsFor(s,rahim)){assert.equal(n.amount,undefined);assert.equal(n.amountSen,undefined);assert.equal(n.reference,undefined);assert.doesNotMatch(n.body,/72000|RM720/);}
});

const order={environment:'staging',provider:'example-provider',paymentId:'pay-1',schoolId:'school-1',enrolmentId:'enrol-1',packageSnapshotId:'snapshot-1',settlement:'full',stageId:null,currency:'MYR',amountSen:198000};
const envelope={schemaVersion:1,source:'driveje-beta',type:'PaymentConfirmed',eventId:'ev-1',transactionId:'tx-1',paymentRevision:1,occurredAt:'2026-10-20T00:00:00.000Z',...order};
test('payment contract supports explicit full and instalment orders without mapping one to the other',()=>{
  assert.deepEqual(validatePaymentEvent(envelope,order),envelope);
  const instalment={...order,settlement:'instalment',stageId:'circuit',amountSen:63000};
  assert.equal(validatePaymentEvent({...envelope,...instalment},instalment).stageId,'circuit');
  assert.throws(()=>validatePaymentEvent(envelope,instalment),/orderMismatch/);
});
test('payment contract rejects school, amount, currency, environment and snapshot mismatches',()=>{
  for(const patch of [{schoolId:'other'},{amountSen:1},{currency:'USD'},{environment:'production'},{packageSnapshotId:'wrong'},{stageId:'circuit'},{amountSen:1.5},{amountSen:-1}])assert.throws(()=>validatePaymentEvent({...envelope,...patch},order));
});
test('payment contract rejects malformed/unsupported events and strips extra browser flags',()=>{
  for(const patch of [{schemaVersion:2},{type:'PaymentReversed'},{paymentRevision:0},{source:'browser'},{occurredAt:'not-a-date'},{occurredAt:'2026-02-30T00:00:00.000Z'},{transactionId:''}])assert.throws(()=>validatePaymentEvent({...envelope,...patch},order));
  assert.deepEqual(validatePaymentEvent({...envelope,verified:true,learnerEmail:'fake@example.invalid'},order),envelope);
});
test('integration keys distinguish event delivery from provider transaction identity',()=>{
  const a=paymentEventKeys(envelope),b=paymentEventKeys({...envelope,eventId:'ev-2'});
  assert.notEqual(a.eventKey,b.eventKey);assert.equal(a.transactionKey,b.transactionKey);assert.equal(a.revisionKey,b.revisionKey);
  assert.notEqual(a.eventKey,paymentEventKeys({...envelope,environment:'production'}).eventKey);
});
