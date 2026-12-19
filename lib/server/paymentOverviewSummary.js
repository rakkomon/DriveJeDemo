import {operationalRecord} from './operationalRecord.js';
import {usableSummary} from './enrolmentSummary.js';
import {malaysiaDate, payableStage} from '../app/todayRules.js';

// Only call inside the staff-guarded read-only transaction. Totals cover the whole school.
export async function schoolPaymentSummary(tx, db, schoolId, now) {
  const docs=await tx.get(db.collection('enrolments').where('schoolId','==',schoolId));
  const eligible=docs.docs.filter(d=>operationalRecord(d.data())&&Array.isArray(d.data().snapshot?.stages));
  const result={collected:0,thisMonth:0,outstanding:0,withBalance:0,payable:0,payableN:0,policy:0,policyN:0,
    counts:{all:eligible.length,payable:0,policy:0,registration:0,settled:0}};
  await Promise.all(eligible.map(async d=>{
    const e=d.data(),cached=usableSummary(e);
    let received=cached?.stageReceivedSen,verified=cached?.registrationStatus==='verified';
    if(!cached){
      const [registration,balances]=await Promise.all([tx.get(db.doc('registrations/'+d.id)),tx.get(d.ref.collection('stageBalances'))]);
      verified=registration.data()?.schoolId===schoolId&&registration.data()?.status==='verified';
      received=Object.fromEntries(balances.docs.filter(b=>b.data().schoolId===schoolId).map(b=>[b.id,b.data().receivedSen||0]));
    }
    const stages=e.snapshot.stages,total=stages.reduce((n,s)=>n+s.amountSen,0),paid=stages.reduce((n,s)=>n+(received[s.id]||0),0);
    result.collected+=paid;result.outstanding+=total-paid;
    if(total>paid)result.withBalance++;
    if(total>0&&paid>=total)result.counts.settled++;
    const payable=!['declined','awaitingSchool'].includes(e.status)?payableStage({stages,receivedSen:received,registrationVerified:verified}):null;
    if(payable){result.payable+=payable.amountSen;result.payableN++;result.counts.payable++;}
    let earlierPaid=true,policy=false,registration=false;
    for(const s of stages){
      const settled=s.amountSen>0&&(received[s.id]||0)>=s.amountSen;
      if(!settled){
        if(!verified)registration=true;
        else if(!earlierPaid&&!s.trigger){policy=true;result.policy+=s.amountSen;result.policyN++;}
      }
      earlierPaid=earlierPaid&&settled;
    }
    if(policy)result.counts.policy++;
    if(registration)result.counts.registration++;
  }));
  const ids=new Set(eligible.map(d=>d.id)),month=malaysiaDate(now).slice(0,7);
  const ledger=await tx.get(db.collection('paymentLedger').where('schoolId','==',schoolId));
  for(const d of ledger.docs){
    const e=d.data(),date=e.recordedAt?.toDate?.()||(e.recordedAt?new Date(e.recordedAt):null);
    if(ids.has(e.enrolmentId)&&date&&Number.isFinite(+date)&&malaysiaDate(date).slice(0,7)===month)
      result.thisMonth+=e.kind==='recorded'?e.amountSen:e.kind==='reversed'?-e.amountSen:0;
  }
  return result;
}
