const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('./notifications.js');
const admin={id:'admin',role:'admin',name:'School office'},teacher={id:'i1',role:'instructor',name:'Rahim'};
const act=(s,c,p={},a=admin)=>D.dispatch(s,a,c,p);
const booking={learnerId:'s3',stage:'KPP02',day:'2026-10-19',time:'09:00',duration:60,instructor:'i1',vehicle:'v1'};
test('seed includes complete setup and immutable package snapshots',()=>{const s=D.seed();assert.equal(s.classes.length,2);assert.equal(s.packages.length,4);assert.equal(s.learners[0].packageSnapshot.version,1);assert.equal(s.version,2);});
test('new walk-in validates age, package, class and begins unpaid',()=>{const p={name:'Demo Adult',phone:'0123456789',dateOfBirth:'2000-01-01',licence:'DA',packageId:'package-DA',classId:'class-1',instructor:'i1'};assert.throws(()=>act(D.seed(),'walkin-demo',{...p,dateOfBirth:'2015-01-01'}),/age/);assert.throws(()=>act(D.seed(),'walkin-demo',{...p,packageId:'package-B2'}),/matching/);const s=act(D.seed(),'walkin-demo',p);assert.equal(s.learners.at(-1).status,'requested');assert.equal(s.classes[0].learnerIds.length,1);assert.ok(s.learners.at(-1).payments.every(p=>p.status==='locked'));});
test('package edit creates a version without changing enrolled learner snapshot',()=>{const s=D.seed(),p=s.packages.find(p=>p.licence==='DA');const next=act(s,'package-save',{...p,total:200000,stages:p.stages.map((x,i)=>({...x,amount:[80000,70000,50000][i]}))});assert.equal(next.packages.find(p=>p.licence==='DA').version,2);assert.equal(next.learners[0].packageSnapshot.total,180000);assert.throws(()=>act(s,'package-save',{...p,total:1}),/add up/);});
test('manual payment enforces role, exact amount, reference and due stage',()=>{const p={learnerId:'s5',index:1,amount:63000,method:'bankTransfer',reference:'RECEIPT-001'};assert.throws(()=>act(D.seed(),'payment-record',p,teacher),/admin/);assert.throws(()=>act(D.seed(),'payment-record',{...p,amount:1}),/exactly/);assert.throws(()=>act(D.seed(),'payment-record',{...p,reference:''}),/reference/);const s=act(D.seed(),'payment-record',p);assert.equal(s.learners.find(p=>p.id==='s5').payments[1].status,'paid');assert.equal(s.paymentHistory.length,1);assert.throws(()=>act(s,'payment-record',p),/due/);});
test('void retains reason and blocks stage bookings again',()=>{let s=act(D.seed(),'payment-record',{learnerId:'s5',index:1,amount:63000,method:'cash',reference:'CASH-1'});s=act(s,'payment-void',{learnerId:'s5',index:1,reason:'Wrong receipt'});assert.equal(s.paymentHistory.length,2);assert.throws(()=>act(s,'schedule',{...booking,learnerId:'s5',vehicle:'v2'}),/payment/);});
test('deactivate and reassign preserve instructor scopes',()=>{let s=act(D.seed(),'staff-deactivate',{id:'i1',reason:'Demo leave'});assert.throws(()=>act(s,'schedule',booking),/active/);s=act(s,'reassign',{learnerId:'s3',instructor:'i2'});assert.equal(s.learners.find(p=>p.id==='s3').instructor,'i2');assert.throws(()=>act(s,'note',{learnerId:'s3',note:'No longer mine'},teacher),/another instructor/);});
test('local invitation acceptance creates a selectable instructor once',()=>{let s=act(D.seed(),'invite-create',{name:'Demo Instructor',email:'teacher@example.invalid',classes:['DA']});const id=s.invites[0].id;s=act(s,'invite-accept',{id});assert.equal(s.instructors.length,3);assert.throws(()=>act(s,'invite-accept',{id}),/unavailable/);});
test('class cap, closed class and duplicate roster entries are refused',()=>{assert.throws(()=>act(D.seed(),'class-save',{name:'Too big',room:'A',day:'2026-10-19',time:'08:00',cap:51}),/1–50/);let s=act(D.seed(),'class-enrol',{id:'class-1',learnerId:'s1'});assert.throws(()=>act(s,'class-enrol',{id:'class-1',learnerId:'s1'}),/already/);s=act(s,'class-close',{id:'class-1'});assert.throws(()=>act(s,'class-enrol',{id:'class-1',learnerId:'s2'}),/open class/);});
test('bulk theory attendance cannot duplicate minutes or skip paid registration',()=>{let s=act(D.seed(),'class-enrol',{id:'class-1',learnerId:'s1'});s=act(s,'class-attendance',{id:'class-1',learnerIds:['s1']});s=act(s,'class-attendance',{id:'class-1',learnerIds:['s1']});assert.equal(D.progress(s,s.learners[0],'KPP01'),360);s=act(s,'class-enrol',{id:'class-1',learnerId:'s7'});assert.throws(()=>act(s,'class-attendance',{id:'class-1',learnerIds:['s7']}),/registered/);});
test('retired vehicles and changed hours affect booking rules',()=>{let s=act(D.seed(),'vehicle-retire',{id:'v1'});assert.throws(()=>act(s,'schedule',booking),/vehicle/);assert.equal(s.lessons[0].vehicle,'v1');s=act(D.seed(),'settings',{name:'Demo school',open:'10:00',close:'17:00'});assert.throws(()=>act(s,'schedule',booking),/hours/);});
test('lesson attendance, log and admin confirmation update confirmed progress once',()=>{let s=act(D.seed(),'checkin',{lessonId:'l1'},teacher);s=act(s,'clock',{now:D.date('2026-10-18','10:30')},{role:'simulator',id:'demo'});s=act(s,'submit-log',{lessonId:'l1',minutes:90,skills:['Hill start'],rating:'Improving'},teacher);const id=s.logs[0].id;assert.equal(D.progress(s,s.learners[0],'KPP02'),120);s=act(s,'log-confirm',{id});assert.equal(D.progress(s,s.learners[0],'KPP02'),210);assert.throws(()=>act(s,'log-confirm',{id}),/confirmation/i);});
test('correction and dispute resolution retain before/after and reason',()=>{let s=act(D.seed(),'log-correct',{id:'log1',minutes:30,reason:'Correct duration',note:'Reviewed'});const entry=s.audit.find(x=>x.command==='log-correct');assert.equal(entry.before.minutes,60);assert.equal(entry.after.minutes,30);assert.equal(s.logs[0].status,'confirmed');assert.equal(D.progress(s,s.learners[0],'KPP02'),150);assert.throws(()=>act(s,'log-correct',{id:'log1',minutes:90,reason:'Too much'}),/duration/);});
test('declining requires a reason and leaves an audit trail',()=>{assert.throws(()=>act(D.seed(),'decline',{learnerId:'s7'}),/reason/);const s=act(D.seed(),'decline',{learnerId:'s7',reason:'No available intake'});assert.equal(s.learners.find(p=>p.id==='s7').status,'declined');});
test('JPJ and P licence cannot skip prerequisite evidence',()=>{assert.throws(()=>act(D.seed(),'jpj-book',{learnerId:'s1',day:'2026-10-20'}),/circuit|training|payment|QTI/i);assert.throws(()=>act(D.seed(),'pdl',{learnerId:'s1',day:'2026-10-18'}),/JPJ pass/);});
test('single-browser duplicate booking still refuses a collision',()=>{const s=act(D.seed(),'schedule',booking);assert.throws(()=>act(s,'schedule',{...booking,learnerId:'s1'}),/conflict/);});
test('demo server cannot expose env, API, filesystem paths or contact Firebase',async()=>{const {demoFile,server}=await import('../../scripts/prototype-server.mjs');for(const p of ['/api/portal/staff','/.env.local','/portal/%2e%2e%2f.env.local','/portal/prototype.test.cjs','/portal/assets/../../.env.local'])assert.equal(demoFile(p),null);const app=server();await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));try{const origin='http://127.0.0.1:'+app.address().port;let r=await fetch(origin+'/portal/');assert.equal(r.status,200);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);r=await fetch(origin+'/api/portal/staff',{method:'POST'});assert.equal(r.status,404);r=await fetch(origin+'/portal/model.js');assert.equal(r.status,200);}finally{await new Promise(resolve=>app.close(resolve));}});

test('alternative class offer reserves capacity while leaving request pending',()=>{const s=act(D.seed(),'class-offer',{learnerId:'s7',id:'class-1'});assert.equal(s.learners.find(p=>p.id==='s7').status,'requested');assert.equal(s.learners.find(p=>p.id==='s7').classId,'class-1');assert.equal(s.classes[0].learnerIds.length,1);assert.equal(s.messages[0].title,'Alternative KPP01 class offered');});
test('manual check-in stores method and note but refuses early arrival',()=>{assert.throws(()=>act(D.seed(),'checkin',{lessonId:'l3'},teacher),/30 minutes/);const s=act(D.seed(),'checkin',{lessonId:'l1'},teacher);assert.equal(s.lessons[0].checkInMethod,'manual');assert.equal(s.lessons[0].checkInNote,'Learner present');});
test('automatic confirmation waits 48 hours and freezes disputed logs',()=>{let s=D.seed();s.logs[0].confirmBy=s.now+48*3600000;s.logs[0].submittedAt=s.now;s=act(s,'clock',{now:s.now+47*3600000},{role:'simulator',id:'demo'});assert.equal(s.logs[0].status,'pending');s=act(s,'clock',{now:s.now+3600000},{role:'simulator',id:'demo'});assert.equal(s.logs[0].status,'confirmed');s=D.seed();s=act(s,'dispute-log',{logId:'log1',reason:'Incorrect duration'},{role:'simulator',id:'demo'});s=act(s,'clock',{now:s.now+72*3600000},{role:'simulator',id:'demo'});assert.equal(s.logs[0].status,'disputed');});
test('request response deadline expires at 24 hours with no payment',()=>{let s=D.seed();const target=s.learners.find(p=>p.id==='s7');s=act(s,'clock',{now:target.requestedAt+24*3600000},{role:'simulator',id:'demo'});assert.equal(s.learners.find(p=>p.id==='s7').status,'expired');assert.throws(()=>act(s,'accept',{learnerId:'s7'}),/request|expired|pending/i);});
test('JPJ booking, pass and P licence remain separate evidence steps',()=>{let s=D.seed(),p=s.learners.find(p=>p.id==='s2');p.baseline.KPP03=600;p.qti=true;p.ready=true;assert.throws(()=>act(s,'jpj-book',{learnerId:'s2',day:'2027-03-01'}),/LDL/);s=act(s,'jpj-book',{learnerId:'s2',day:'2026-10-19'});assert.throws(()=>act(s,'milestone',{learnerId:'s2',kind:'jpj',result:'passed',reference:'JPJ-001'}),/date/);s=act(s,'clock',{now:D.date('2026-10-19','15:00')},{role:'simulator',id:'demo'});s=act(s,'milestone',{learnerId:'s2',kind:'jpj',result:'passed',reference:'JPJ-001'});assert.equal(s.learners.find(p=>p.id==='s2').stage,'Awaiting P licence');s=act(s,'pdl',{learnerId:'s2',day:'2026-10-19'});assert.equal(s.learners.find(p=>p.id==='s2').stage,'Licence issued');});
test('learner, vehicle and instructor clash checks survive cancellation and reschedule',()=>{let s=act(D.seed(),'schedule',booking);const lesson=s.lessons.at(-1);s=act(s,'reschedule',{...booking,id:lesson.id,time:'10:00'});assert.equal(s.lessons.at(-1).time,'10:00');s=act(s,'cancel',{lessonId:lesson.id,reason:'Demo cancellation'});s=act(s,'schedule',booking);assert.equal(s.lessons.at(-1).status,'scheduled');assert.equal(s.logs.length,1);});
test('CSV exports escape spreadsheet formulas and preserve quoted names',()=>{const text=D.csv([['name','note'],['=cmd','quoted, value']]);assert.match(text,/'=cmd/);assert.deepEqual(D.parseCSV(text)[1],["'=cmd",'quoted, value']);});

function paidRequest(){let s=act(D.seed(),'accept',{learnerId:'s7'});return act(s,'payment-record',{learnerId:'s7',index:0,amount:72000,method:'cash',reference:'DEMO-ACCEPT',eventId:'payment-once'});}
function requestFor(s,id='s7'){return D.currentAssignment(s,s.learners.find(p=>p.id===id));}
test('payment creates one request and repeat delivery is an exact no-op',()=>{
  const s=paidRequest(),r=requestFor(s);assert.equal(r.status,'pending');assert.equal(r.instructorId,'i1');assert.ok(r.schoolId&&r.triggerEventId&&r.version);
  assert.deepEqual(act(s,'payment-replay',{eventId:'payment-once'}),s);
  assert.throws(()=>act(s,'payment-record',{learnerId:'s7',index:0,amount:1,eventId:'payment-once'}),/conflicts/);
});
test('both roles require acceptance and only nominated instructor may decide',()=>{
  let s=paidRequest();const r=requestFor(s),slot={...booking,learnerId:'s7',stage:'KPP01'};
  assert.throws(()=>act(s,'schedule',slot),/acceptance/);assert.throws(()=>act(s,'schedule',slot,teacher),/acceptance/);
  assert.throws(()=>act(s,'assignment-accept',{id:r.id}),/nominated/);
  assert.throws(()=>act(s,'assignment-accept',{id:r.id},{role:'instructor',id:'i2'}),/nominated/);
  s=act(s,'assignment-accept',{id:r.id},teacher);
  assert.throws(()=>act(s,'schedule',slot,teacher),/registration/);
  s=act(s,'milestone',{learnerId:'s7',kind:'registered',reference:'DEMO-REG'});
  // Existing milestone command is tested separately; explicitly prepare registered fixture here.
  s.learners.find(p=>p.id==='s7').registered=true;
  assert.equal(act(s,'schedule',slot,teacher).lessons.at(-1).learnerId,'s7');
  assert.throws(()=>act(s,'schedule',{...slot,instructor:'i2'}),/accepted main/);
  const restored=JSON.parse(JSON.stringify(s));assert.equal(requestFor(restored).status,'accepted');
});
test('decline preserves payment; reassignment supersedes stale decisions',()=>{
  let s=paidRequest();const old=requestFor(s).id;
  assert.throws(()=>act(s,'assignment-decline',{id:old},teacher),/reason/);
  s=act(s,'assignment-decline',{id:old,reason:'No capacity this week'},teacher);
  assert.equal(s.learners.find(p=>p.id==='s7').assignmentStatus,'declined');assert.equal(s.learners.find(p=>p.id==='s7').payments[0].status,'paid');
  s=act(s,'reassign',{learnerId:'s7',instructor:'i2'});assert.equal(requestFor(s).status,'pending');assert.equal(requestFor(s).version,2);
  assert.equal(s.assignments.find(r=>r.id===old).status,'superseded');
  assert.throws(()=>act(s,'assignment-accept',{id:old},teacher),/stale/);
  s=act(s,'assignment-accept',{id:requestFor(s).id},{role:'instructor',id:'i2'});assert.equal(requestFor(s).status,'accepted');
});
test('later stage confirmation preserves acceptance and sends one stage notice',()=>{
  let s=D.seed();const before=requestFor(s,'s5').id;
  s=act(s,'payment-record',{learnerId:'s5',index:1,amount:63000,method:'cash',reference:'DEMO-STAGE',eventId:'stage-two'});
  assert.equal(requestFor(s,'s5').id,before);assert.equal(s.workflowEvents.filter(e=>e.type==='StageReady').length,1);
  assert.deepEqual(act(s,'payment-replay',{eventId:'stage-two'}),s);
});
test('reversal blocks new bookings, flags future lessons and retains acceptance',()=>{
  const s=act(D.seed(),'payment-void',{learnerId:'s1',index:1,reason:'Incorrect receipt'});
  assert.equal(requestFor(s,'s1').status,'accepted');assert.ok(s.lessons.find(l=>l.id==='l1').reviewReason);
  assert.throws(()=>act(s,'schedule',{...booking,learnerId:'s1'}),/payment/);
  assert.equal(s.workflowEvents.at(-1).type,'PaymentReversed');
});
test('acceptance retains LDL and clash checks; reassignment flags existing lessons',()=>{
  let s=act(D.seed(),'reassign',{learnerId:'s1',instructor:'i2'});assert.ok(s.lessons.find(l=>l.id==='l1').reviewReason);
  s=act(s,'assignment-accept',{id:requestFor(s,'s1').id},{role:'instructor',id:'i2'});
  s.learners[0].ldlExpiry='2026-10-18';assert.throws(()=>act(s,'schedule',{...booking,learnerId:'s1',instructor:'i2'}),/LDL/);
  assert.throws(()=>act(D.seed(),'schedule',{...booking,day:'2026-10-18'}),/conflict/);
});
test('migration preserves legacy active openings but never accepts pending requests',()=>{
  const old=require('./operations.js').seed(),s=D.migrate(old);
  assert.equal(requestFor(s,'s1').status,'accepted');assert.equal(requestFor(s,'s7'),undefined);assert.equal(requestFor(s,'s8'),undefined);
  assert.deepEqual(D.migrate(s),s);
  const next=act(s,'walkin',{name:'New Learner',licence:'DA',instructor:'i1'});assert.equal(next.learners.at(-1).assignmentStatus,'waiting-payment');assert.equal(next.learners.at(-1).assignmentId,undefined);
});
test('payment without a suitable nominee reaches needs-assignment and clock never accepts',()=>{
  let s=act(D.seed(),'accept',{learnerId:'s7'});s.learners.find(p=>p.id==='s7').instructor='missing';
  s=act(s,'payment-record',{learnerId:'s7',index:0,amount:72000,method:'cash',reference:'DEMO-NO-STAFF'});
  assert.equal(s.learners.find(p=>p.id==='s7').assignmentStatus,'needs-assignment');assert.equal(requestFor(s),undefined);
  s=act(s,'reassign',{learnerId:'s7',instructor:'i1'});s=act(s,'clock',{now:s.now+7*86400000},{role:'simulator',id:'demo'});assert.equal(requestFor(s).status,'pending');
});
