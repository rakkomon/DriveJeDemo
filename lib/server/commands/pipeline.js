import {createHash} from 'node:crypto';
import {readStaffInTransaction} from './booking.js';
import {requireValue} from '../errors.js';
import {validId} from '../rules/staff.js';
import {operationalRecord} from '../operationalRecord.js';
import {PIPELINE_STAGES} from '../../app/pipelineStages.js';
import {perfCommand} from '../perf.js';
import {logSummaryMissing,readSummarySources,summaryAfter,usableSummary} from '../enrolmentSummary.js';
import {COMPUTER_TESTS,FAIL_REASONS,HOURS_STAGES,computerTestPassed,ldlExpiry,minimumMinutes} from '../../app/jpjRequirements.js';
const stamp=v=>v?.toDate?.()||new Date(v);
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export async function placeIntake({db,actor,id,classId=null,reasonCode=null,evidenceRef=null,now=new Date()}){
  requireValue(validId(id)&&(!classId||validId(classId)),'invalidRequest');
  if(classId){requireValue(['learner_requested','school_rescheduled','capacity_reconciliation','missed_class','correction'].includes(reasonCode),'reasonRequired');requireValue(validId(evidenceRef),'evidenceRequired');}
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const ref=db.doc(`enrolments/${id}`),assignmentRef=db.doc(`schools/${actor.schoolId}/seatAssignments/${id}`);
    const [saved,registration,assignment]=await tx.getAll(ref,db.doc(`registrations/${id}`),assignmentRef),e=saved.data();
    requireValue(operationalRecord(e)&&e.schoolId===actor.schoolId,'notFound',404);
    const old=assignment.data(),stageId=e.snapshot?.stages?.[0]?.id;
    const balance=stageId?(await tx.get(ref.collection('stageBalances').doc(stageId))).data():null;
    const eligible=registration.data()?.status==='verified'&&balance?.receivedSen===e.snapshot?.stages?.[0]?.amountSen&&balance?.receivedSen>0&&!e.paymentHold;
    if(classId)requireValue(eligible&&['registered','kpp01_theory'].includes(e.currentStage||'registered'),'intakeNotEligible',409);
    const oldRef=old?.classId?db.doc(`schools/${actor.schoolId}/classes/${old.classId}`):null,oldClass=oldRef?(await tx.get(oldRef)).data():null;
    let nextRef=null,next=null;
    if(eligible&&(classId||!old?.classId)&&['registered','kpp01_theory'].includes(e.currentStage||'registered')){
      if(classId){nextRef=db.doc(`schools/${actor.schoolId}/classes/${classId}`);next=(await tx.get(nextRef)).data();requireValue(next?.schoolId===actor.schoolId&&next.status==='open'&&stamp(next.start)>now&&next.type==='KPP01','classUnavailable',409);requireValue(next.reservedCount<next.capacity||classId===old?.classId,'classFull',409);}
      else{const available=await tx.get(db.collection(`schools/${actor.schoolId}/classes`).where('status','==','open').orderBy('start').limit(100));const chosen=available.docs.find(d=>stamp(d.data().start)>now&&d.data().reservedCount<d.data().capacity&&d.data().type==='KPP01');if(chosen){nextRef=chosen.ref;next=chosen.data();}}
    }
    const sources=await readSummarySources(tx,db,ref,{registration:registration.data()||null});
    const preserving=eligible&&old?.classId&&!classId;
    if(preserving||(nextRef&&nextRef.id===old?.classId)){tx.set(db.doc(`intakeJobs/${id}`),{schoolId:actor.schoolId,enrolmentId:id,status:'done',updatedAt:now});tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:'intake.reconcile',target:id,reasonCode:'assignment_retained',at:now});return {status:'assigned',classId:old.classId};}
    if(oldRef){requireValue(oldClass?.reservedCount>0,'classChanged',409);if(!eligible||stamp(oldClass.start)<=now){requireValue(!classId,'pastIntakeReviewRequired',409);tx.update(ref,{pipelineHold:true});tx.set(db.doc(`intakeJobs/${id}`),{schoolId:actor.schoolId,enrolmentId:id,status:'review_required',updatedAt:now});tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:'intake.review_required',target:id,at:now});return {status:'review_required',classId:old.classId};}}
    if(oldRef){tx.update(oldRef,{reservedCount:oldClass.reservedCount-1,revision:oldClass.revision+1,updatedAt:now});tx.delete(oldRef.collection('seats').doc(id));}
    const status=next?'assigned':eligible?'waitlisted':'blocked';
    if(next){tx.update(nextRef,{reservedCount:next.reservedCount+1,revision:next.revision+1,updatedAt:now});tx.set(nextRef.collection('seats').doc(id),{schoolId:actor.schoolId,enrolmentId:id,learnerUid:e.learnerUid,status:'assigned',updatedAt:now});}
    tx.set(assignmentRef,{schoolId:actor.schoolId,enrolmentId:id,classId:nextRef?.id||null,status,revision:(old?.revision||0)+1,updatedAt:now});
    const enrolmentPatch={intakeId:nextRef?.id||null,intakeStart:next?.start||null,pipelineHold:!eligible,intakeStatus:status,...(next?{currentStage:'kpp01_theory',stageRevision:(e.stageRevision||0)+1}:{})};
    tx.update(ref,{...enrolmentPatch,summary:summaryAfter({enrolment:e,sources,patch:enrolmentPatch}),updatedAt:now});
    tx.set(db.doc(`intakeJobs/${id}`),{schoolId:actor.schoolId,enrolmentId:id,status:eligible&&!next?'waiting':'done',updatedAt:now});
    tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:classId?'intake.move':'intake.allocate',target:id,fromClassId:old?.classId||null,toClassId:nextRef?.id||null,reasonCode:reasonCode||status,...(classId?{evidenceRef}:{}),at:now});return {status,classId:nextRef?.id||null};
  });
}
export async function recordMilestone({db,actor,payload,idempotencyKey,now=new Date()}){
  requireValue(payload&&Object.keys(payload).every(k=>['id','revision','result','occurredOn','evidenceRef','details'].includes(k)),'invalidRequest');
  const details=payload.details===undefined?{}:payload.details;
  requireValue(details&&typeof details==='object'&&!Array.isArray(details)&&Object.keys(details).every(k=>['score','total','failReason','nextAttemptOn','confirmBelowMinimum'].includes(k)),'invalidRequest');
  requireValue(details.failReason===undefined||FAIL_REASONS.includes(details.failReason),'invalidRequest');
  requireValue(details.nextAttemptOn===undefined||validDate(details.nextAttemptOn),'invalidRequest');
  requireValue(validId(payload.id)&&Number.isInteger(payload.revision)&&['passed','failed'].includes(payload.result)&&validId(payload.evidenceRef),'invalidRequest');
  requireValue(typeof payload.occurredOn==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(payload.occurredOn)&&Number.isFinite(Date.parse(payload.occurredOn))&&new Date(payload.occurredOn).toISOString().slice(0,10)===payload.occurredOn&&payload.occurredOn<=new Date(+now+8*3600000).toISOString().slice(0,10),'invalidRequest');
  requireValue(typeof idempotencyKey==='string'&&/^[\w-]{16,128}$/.test(idempotencyKey),'idempotencyKeyRequired');
  const receipt=db.doc(`commandReceipts/${hash([actor.uid,actor.schoolId,'milestone',idempotencyKey])}`),requestHash=hash(payload);
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);const ref=db.doc(`enrolments/${payload.id}`),[saved,registration,prior]=await tx.getAll(ref,db.doc(`registrations/${payload.id}`),receipt),e=saved.data();
    requireValue(operationalRecord(e)&&e.schoolId===actor.schoolId,'notFound',404);if(prior.exists){requireValue(prior.data().requestHash===requestHash,'idempotencyConflict',409);return prior.data().result;}
    requireValue(e.stageRevision===payload.revision,'recordChanged',409);requireValue(registration.data()?.status==='verified'&&e.firstStagePaid&&!e.paymentHold&&!e.pipelineHold,'intakeNotEligible',409);
    const current=e.currentStage==='retake'?e.retakeOf:e.currentStage,index=PIPELINE_STAGES.findIndex(s=>s[0]===current);
    requireValue(index>0&&index<8,'milestoneUnavailable',409);
    requireValue(!e.lastMilestoneOn||payload.occurredOn>=e.lastMilestoneOn,'invalidRequest');
    if(current==='kpp01_theory')requireValue(e.intakeStart&&payload.occurredOn>=new Date(+stamp(e.intakeStart)+8*3600000).toISOString().slice(0,10),'invalidRequest');
    if(current==='kpp01_computer'){requireValue(Number.isInteger(details.score)&&Boolean(COMPUTER_TESTS[details.total]),'invalidRequest');requireValue((payload.result==='passed')===computerTestPassed(details.score,details.total),'resultMismatch',409);}
    let belowMinimum=false;
    if(HOURS_STAGES.includes(current)&&payload.result==='passed'){const need=minimumMinutes(current,e.licenceClass);belowMinimum=(e.hours?.[current]||0)<need;if(belowMinimum)requireValue(details.confirmBelowMinimum===true,'hoursBelowMinimum',409);}
    const next=payload.result==='failed'?'retake':PIPELINE_STAGES[index+1][0],revision=e.stageRevision+1,result={stage:next,revision};
    const sources=await readSummarySources(tx,db,ref,{registration:registration.data()||null});
    tx.create(db.doc(`milestones/${payload.id}-${revision}`),{schoolId:actor.schoolId,enrolmentId:payload.id,fromStage:e.currentStage,toStage:next,result:payload.result,occurredOn:payload.occurredOn,evidenceRef:payload.evidenceRef,details:{...(details.score!==undefined?{score:details.score,total:details.total}:{}),...(details.failReason?{failReason:details.failReason}:{}),...(details.nextAttemptOn?{nextAttemptOn:details.nextAttemptOn}:{}),belowMinimum},source:'school_portal',actorUid:actor.uid,recordedAt:now});
    tx.update(ref,{currentStage:next,stageRevision:revision,retakeOf:next==='retake'?current:null,retake:next==='retake'?{of:current,reason:details.failReason||null,nextAttemptOn:details.nextAttemptOn||null}:null,...(['kpp01_computer','jpj'].includes(current)?{lastTest:{stage:current,occurredOn:payload.occurredOn,result:payload.result,...(details.score!==undefined?{score:details.score,total:details.total}:{})},[`tests.${current}`]:{occurredOn:payload.occurredOn,result:payload.result,...(details.score!==undefined?{score:details.score,total:details.total}:{})}}:{}),lastMilestoneOn:payload.occurredOn,summary:summaryAfter({enrolment:e,sources,patch:{currentStage:next}}),updatedAt:now,...(next==='pdl'?{status:'completed'}:{})});
    tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:'pipeline.milestone',target:payload.id,revision,reasonCode:payload.result,at:now});tx.create(receipt,{requestHash,result,createdAt:now});return result;
  });
}
export const pipelineOverview=perfCommand('pipelineOverview',pipeline);
async function pipeline({db,actor,now=new Date()}){
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);const [rows,classes]=await Promise.all([tx.get(db.collection('enrolments').where('schoolId','==',actor.schoolId).limit(100)),tx.get(db.collection(`schools/${actor.schoolId}/classes`).orderBy('start').limit(100))]);
    const visible=rows.docs.filter(d=>operationalRecord(d.data())&&!['declined','awaitingSchool'].includes(d.data().status));
    // registrations/{id} is read only for records that do not have a summary yet.
    const summaries=visible.map(d=>usableSummary(d.data()));logSummaryMissing('pipelineOverview',summaries.filter(s=>!s).length);
    const registrations=await Promise.all(visible.map((d,i)=>summaries[i]?null:tx.get(db.doc(`registrations/${d.id}`))));
    return {rows:visible.map((d,i)=>{const e=d.data();return {id:d.id,name:e.learner?.fullName||'',stage:e.currentStage||'registered',revision:e.stageRevision||0,intakeId:e.intakeId||null,hold:!!e.pipelineHold,licenceClass:e.licenceClass,
        registrationStatus:(summaries[i]?summaries[i].registrationStatus:registrations[i].data()?.status)||null,registrationVerified:summaries[i]?summaries[i].registrationStatus==='verified':registrations[i].data()?.status==='verified',awaitingSince:e.status==='awaitingRegistration'&&e.statusChangedAt?stamp(e.statusChangedAt).toISOString():null,firstStagePaid:!!e.firstStagePaid,completed:e.status==='completed',
        hours:{kpp02:e.hours?.kpp02||0,kpp03:e.hours?.kpp03||0,qti:e.hours?.qti||0},ldl:e.ldl||null,lastTest:e.lastTest||null,retake:e.retake||null,lastMilestoneOn:e.lastMilestoneOn||null};}),
      classes:classes.docs.map(d=>({id:d.id,...d.data(),start:stamp(d.data().start).toISOString(),end:d.data().end?stamp(d.data().end).toISOString():null})),bounded:rows.size===100||classes.size===100,now:now.toISOString()};},{readOnly:true});
}
const text=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
function today(now){return new Date(+now+8*3600000).toISOString().slice(0,10);}
async function once({db,actor,command,idempotencyKey,payload,now,work,summary=false}){
  requireValue(typeof idempotencyKey==='string'&&/^[\w-]{16,128}$/.test(idempotencyKey),'idempotencyKeyRequired');
  const receipt=db.doc(`commandReceipts/${hash([actor.uid,actor.schoolId,command,idempotencyKey])}`),requestHash=hash(payload);
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);const ref=db.doc(`enrolments/${payload.id}`),[saved,prior]=await tx.getAll(ref,receipt),e=saved.data();
    requireValue(operationalRecord(e)&&e.schoolId===actor.schoolId,'notFound',404);
    if(prior.exists){requireValue(prior.data().requestHash===requestHash,'idempotencyConflict',409);return prior.data().result;}
    requireValue(e.stageRevision===payload.revision,'recordChanged',409);
    const sources=summary?await readSummarySources(tx,db,ref):null;
    const result=work({tx,ref,e,sources});tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command,target:payload.id,at:now});tx.create(receipt,{requestHash,result,createdAt:now});return result;});
}
// LDL details are recorded at the LDL stage; the expiry is worked out (valid two years), never typed.
export async function recordLdl({db,actor,payload,idempotencyKey,now=new Date()}){
  requireValue(payload&&Object.keys(payload).every(k=>['id','revision','number','issuedOn'].includes(k))&&validId(payload.id)&&Number.isInteger(payload.revision),'invalidRequest');
  requireValue(typeof payload.number==='string'&&/^[A-Za-z0-9 -]{3,30}$/.test(payload.number)&&validDate(payload.issuedOn)&&payload.issuedOn<=today(now),'invalidRequest');
  return once({db,actor,command:'pipeline.ldl',idempotencyKey,payload,now,summary:true,work:({tx,ref,e,sources})=>{requireValue(e.currentStage==='ldl','stageMismatch',409);const ldl={number:payload.number.trim(),issuedOn:payload.issuedOn,expiresOn:ldlExpiry(payload.issuedOn)};tx.update(ref,{ldl,summary:summaryAfter({enrolment:e,sources,patch:{ldl}}),updatedAt:now});return ldl;}});
}
// Practical hours are logged against the learner's current practical stage and added up on the enrolment.
export async function logHours({db,actor,payload,idempotencyKey,now=new Date()}){
  requireValue(payload&&Object.keys(payload).every(k=>['id','revision','minutes','occurredOn','evidenceRef'].includes(k))&&validId(payload.id)&&Number.isInteger(payload.revision)&&validId(payload.evidenceRef),'invalidRequest');
  requireValue(Number.isInteger(payload.minutes)&&payload.minutes>=15&&payload.minutes<=480&&validDate(payload.occurredOn)&&payload.occurredOn<=today(now),'invalidRequest');
  return once({db,actor,command:'pipeline.hours',idempotencyKey,payload,now,work:({tx,ref,e})=>{const stage=e.currentStage;requireValue(HOURS_STAGES.includes(stage),'stageMismatch',409);const total=(e.hours?.[stage]||0)+payload.minutes;
    tx.update(ref,{hours:{...(e.hours||{}),[stage]:total},updatedAt:now});tx.create(db.collection('hoursLog').doc(),{schoolId:actor.schoolId,enrolmentId:payload.id,stage,minutes:payload.minutes,occurredOn:payload.occurredOn,evidenceRef:payload.evidenceRef,actorUid:actor.uid,recordedAt:now});return {stage,minutes:total};}});
}
// Attendance for one KPP01 class day. Only learners holding a seat in that class can be marked.
export async function markAttendance({db,actor,payload,now=new Date()}){
  requireValue(payload&&validId(payload.classId)&&Array.isArray(payload.entries)&&payload.entries.length>0&&payload.entries.length<=100&&payload.entries.every(x=>validId(x.id)&&['present','absent'].includes(x.status))&&new Set(payload.entries.map(x=>x.id)).size===payload.entries.length,'invalidRequest');
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);const classRef=db.doc(`schools/${actor.schoolId}/classes/${payload.classId}`),klass=(await tx.get(classRef)).data();
    requireValue(klass?.schoolId===actor.schoolId,'notFound',404);requireValue(stamp(klass.start)<=now,'classNotStarted',409);
    const seats=await tx.getAll(...payload.entries.map(x=>classRef.collection('seats').doc(x.id)));requireValue(seats.every(x=>x.exists),'notSeated',409);
    for(const x of payload.entries)tx.set(classRef.collection('attendance').doc(x.id),{schoolId:actor.schoolId,enrolmentId:x.id,status:x.status,markedBy:actor.uid,markedAt:now});
    tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:'intake.attendance',target:payload.classId,count:payload.entries.length,at:now});return {marked:payload.entries.length};});
}
export async function classAttendance({db,actor,classId}){
  requireValue(validId(classId),'invalidRequest');
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);const classRef=db.doc(`schools/${actor.schoolId}/classes/${classId}`);requireValue((await tx.get(classRef)).data()?.schoolId===actor.schoolId,'notFound',404);
    const [seats,attendance]=await Promise.all([tx.get(classRef.collection('seats')),tx.get(classRef.collection('attendance'))]);
    return {seated:seats.docs.map(d=>d.id),attendance:Object.fromEntries(attendance.docs.map(d=>[d.id,d.data().status]))};});
}
export async function reconcileIntakes({db,actor,now=new Date()}){
  // Membership is rechecked by every placement transaction, including retries.
  await db.runTransaction(tx=>readStaffInTransaction(tx,db,actor));
  const jobs=await db.collection('intakeJobs').where('schoolId','==',actor.schoolId).where('status','in',['pending','waiting']).limit(100).get();
  for(const job of jobs.docs)await placeIntake({db,actor,id:job.id,now});return {processed:jobs.size};
}
