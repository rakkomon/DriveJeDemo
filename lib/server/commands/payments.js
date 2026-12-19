import {schoolPaymentSummary} from '../paymentOverviewSummary.js';
import {placeIntake} from './pipeline.js';
import {createHash,randomUUID} from 'node:crypto';
import {requireValue} from '../errors.js';
import {validId} from '../rules/staff.js';
import {readStaffInTransaction} from './booking.js';
import {operationalRecord} from '../operationalRecord.js';
import {paymentFact} from '../paymentFacts.js';
import {pilotQuote} from '../../app/pilotBooking.js';
import {perfCommand} from '../perf.js';
import {logSummaryMissing,readSummarySources,summaryAfter,usableSummary} from '../enrolmentSummary.js';
const iso=v=>{const date=v?.toDate?.()||(v?new Date(v):null);return date&&Number.isFinite(+date)?date.toISOString():null;};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export async function recordPayment({db,actor,payload,idempotencyKey,now=new Date()}){
  requireValue(payload&&Object.keys(payload).every(k=>['id','stageId','amountSen','method','reference','action','sourceEntryId','reasonCode'].includes(k)),'invalidRequest');
  requireValue(validId(payload.id)&&validId(payload.stageId)&&['record','reverse'].includes(payload.action),'invalidRequest');
  requireValue(typeof idempotencyKey==='string'&&/^[\w-]{16,128}$/.test(idempotencyKey),'idempotencyKeyRequired');
  if(payload.action==='record')requireValue(['cash','bank_transfer','card'].includes(payload.method)&&typeof payload.reference==='string'&&payload.reference.trim().length>0&&payload.reference.length<=120,'invalidRequest');
  else requireValue(validId(payload.sourceEntryId)&&['duplicate_payment','incorrect_amount','refund_approved'].includes(payload.reasonCode),'reasonRequired');
  const receipt=db.doc(`commandReceipts/${hash([actor.uid,actor.schoolId,'payment',idempotencyKey])}`),requestHash=hash(payload),entryId=randomUUID();
  const result=await db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const ref=db.doc(`enrolments/${payload.id}`),[saved,registration,prior]=await tx.getAll(ref,db.doc(`registrations/${payload.id}`),receipt),enrolment=saved.data();
    requireValue(operationalRecord(enrolment)&&enrolment.schoolId===actor.schoolId,'notFound',404);
    if(prior.exists){requireValue(prior.data().requestHash===requestHash,'idempotencyConflict',409);return prior.data().result;}
    let quote;try{quote=pilotQuote({...enrolment.snapshot,schemaVersion:2});}catch{requireValue(false,'needsMetroAnswer',409);}
    const index=quote.stages.findIndex(s=>s.id===payload.stageId),stage=quote.stages[index];requireValue(stage,'invalidRequest');
    const refs=quote.stages.map(s=>ref.collection('stageBalances').doc(s.id)),balances=await tx.getAll(...refs);
    const balance=balances[index].data(),received=balance?.receivedSen||0;
    let fact;
    if(payload.action==='record'){
      requireValue(registration.data()?.status==='verified'&&registration.data()?.schoolId===actor.schoolId,'registrationIncomplete',409);
      requireValue(payload.amountSen===stage.amountSen&&Number.isSafeInteger(payload.amountSen),'exactStageAmountRequired');
      requireValue(received===0&&balances.slice(0,index).every((b,i)=>b.data()?.receivedSen===quote.stages[i].amountSen),'stageNotPayable',409);
      fact=paymentFact({entryId,enrolmentId:payload.id,schoolId:actor.schoolId,stageId:stage.id,amountSen:stage.amountSen,kind:'recorded',source:'school_portal',occurredAt:now});
    }else{
      const source=(await tx.get(db.doc(`paymentLedger/${payload.sourceEntryId}`))).data(),reversed=await tx.get(db.doc(`paymentReversals/${payload.sourceEntryId}`));
      requireValue(source?.schoolId===actor.schoolId&&source.enrolmentId===payload.id&&source.stageId===stage.id&&source.kind==='recorded'&&!reversed.exists&&received===source.amountSen,'reversalUnavailable',409);
      fact=paymentFact({entryId,enrolmentId:payload.id,schoolId:actor.schoolId,stageId:stage.id,amountSen:source.amountSen,kind:'reversed',sourceEntryId:payload.sourceEntryId,reasonCode:payload.reasonCode,source:'school_portal',occurredAt:now});
    }
    const paid=payload.action==='record',next=paid?stage.amountSen:0;
    const sources=await readSummarySources(tx,db,ref,{registration:registration.data()||null});
    tx.create(db.doc(`paymentLedger/${entryId}`),{...fact,learnerUid:enrolment.learnerUid,actorUid:actor.uid,recordedAt:now,method:paid?payload.method:null,reference:paid?payload.reference.trim():null});
    if(!paid)tx.create(db.doc(`paymentReversals/${payload.sourceEntryId}`),{schoolId:actor.schoolId,entryId,createdAt:now});
    tx.set(refs[index],{schoolId:actor.schoolId,learnerUid:enrolment.learnerUid,stageId:stage.id,dueSen:stage.amountSen,receivedSen:next,eligible:paid,status:paid?'paid':'due',revision:(balance?.revision||0)+1,updatedAt:now});
    const firstPaid=index===0?paid:balances[0].data()?.receivedSen===quote.stages[0].amountSen;
    const enrolmentPatch={firstStagePaid:firstPaid,paymentHold:!paid,...(index===0?{status:firstPaid?'active':registration.data()?.status==='verified'?'awaitingPayment':'awaitingRegistration',...(firstPaid&&!enrolment.firstPaidAt?{firstPaidAt:now}:{})}:{})};
    tx.update(ref,{...enrolmentPatch,summary:summaryAfter({enrolment,sources,patch:enrolmentPatch,balance:{id:stage.id,receivedSen:next}}),updatedAt:now});
    tx.set(db.doc(`intakeJobs/${payload.id}`),{schoolId:actor.schoolId,enrolmentId:payload.id,status:'pending',updatedAt:now});
    tx.create(db.doc(`outbox/payment-${entryId}`),{schoolId:actor.schoolId,type:paid?'payment.recorded':'payment.reversed',aggregateId:payload.id,entryId,status:'pending',attempts:0,createdAt:now});
    tx.create(db.doc(`auditLog/payment-${entryId}`),{schoolId:actor.schoolId,actorUid:actor.uid,command:paid?'payment.record':'payment.reverse',target:payload.id,entryId,reasonCode:fact.reasonCode,at:now});
    const result={entryId,stageId:stage.id,status:paid?'paid':'due',receivedSen:next};tx.create(receipt,{requestHash,result,createdAt:now});return result;
  });
  try{await placeIntake({db,actor,id:payload.id,now});}catch{/* Durable intakeJobs receipt remains pending for retry; money is already committed. */}
  return result;
}
export const paymentOverview=perfCommand('paymentOverview',payments);
// Ledger entries per row, 100 at most (the earlier per-row query's limit), in document-ID order as that query returned.
const PER_ROW=100;
// One `enrolmentId in [...]` query for the whole page (at most 25 ids, below Firestore's 30-value limit) instead of one
// query per row. If the page has more entries than PER_ROW per row could need, rows are read one by one as before, so
// the result is always identical to the per-row reads.
async function ledgerEntries(tx,db,ids){
  const byId=new Map(ids.map(id=>[id,[]]));if(!ids.length)return byId;
  const batch=await tx.get(db.collection('paymentLedger').where('enrolmentId','in',ids).limit(ids.length*PER_ROW+1));
  if(batch.size>ids.length*PER_ROW){
    const pages=await Promise.all(ids.map(id=>tx.get(db.collection('paymentLedger').where('enrolmentId','==',id).limit(PER_ROW))));
    ids.forEach((id,i)=>byId.set(id,pages[i].docs));return byId;
  }
  for(const d of batch.docs){const list=byId.get(d.data().enrolmentId);if(list&&list.length<PER_ROW)list.push(d);}
  return byId;
}
async function payments({db,actor,cursor=null,now=new Date()}){
  requireValue(cursor===null||validId(cursor),'invalidRequest');
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);let query=db.collection('enrolments').where('schoolId','==',actor.schoolId).orderBy('__name__');if(cursor)query=query.startAfter(cursor);const page=await tx.get(query.limit(26)),rows=[];let missing=0;
    const listed=page.docs.slice(0,25).filter(item=>operationalRecord(item.data())&&item.data().snapshot?.stages);
    const summaries=listed.map(item=>usableSummary(item.data()));missing=summaries.filter(s=>!s).length;
    // The summary replaces the per-row registration and stageBalances reads; records without one are read the old way.
    const [entriesById,fallback]=await Promise.all([ledgerEntries(tx,db,listed.map(item=>item.id)),Promise.all(listed.map((item,i)=>summaries[i]?null:Promise.all([tx.get(item.ref.collection('stageBalances')),tx.get(db.doc(`registrations/${item.id}`))])))]);
    listed.forEach((item,i)=>{const e=item.data(),summary=summaries[i],[balances,registration]=fallback[i]||[];
      const received=s=>summary?summary.stageReceivedSen[s.id]||0:balances.docs.find(b=>b.id===s.id)?.data().receivedSen||0;
      rows.push({id:item.id,name:e.learner?.fullName||'',licenceClass:e.licenceClass||'',registrationVerified:summary?summary.registrationStatus==='verified':registration.data()?.status==='verified',stages:e.snapshot.stages.map(s=>({...s,receivedSen:received(s)})),entries:entriesById.get(item.id).filter(d=>d.data().schoolId===actor.schoolId).map(d=>({id:d.id,...d.data(),recordedAt:iso(d.data().recordedAt),occurredAt:iso(d.data().occurredAt)})).sort((x,y)=>String(x.recordedAt).localeCompare(String(y.recordedAt)))});});
    logSummaryMissing('paymentOverview',missing);
    return {rows,nextCursor:page.size>25?page.docs[24].id:null,summary:await schoolPaymentSummary(tx,db,actor.schoolId,now)};},{readOnly:true});
}
