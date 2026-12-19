import {requireValue} from '../errors.js';
import {validId} from '../rules/staff.js';
import {readStaffInTransaction} from './booking.js';
import {operationalRecord} from '../operationalRecord.js';
import {usableSummary} from '../enrolmentSummary.js';
import {payableStage} from '../../app/todayRules.js';
import {WHATSAPP_TEMPLATES,templateLanguage,whatsappMessage} from '../../app/whatsappTemplates.js';
const stamp=v=>v?.toDate?.()||(v?new Date(v):null);
const malaysiaDay=d=>new Date(+d+8*3600000).toISOString().slice(0,10);
const AUDIT_COMMAND={bookingAccepted:'registration.nudge_sent',finishRegistration:'registration.nudge_sent',stagePayable:'payment.nudge_sent',kpp01Reminder:'intake.nudge_sent'};
export function registrationLink(origin,id){
  requireValue(validId(id),'invalidRequest');const url=new URL(origin);
  requireValue(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname),'websiteOriginRequired',503);
  requireValue(!url.username&&!url.password,'websiteOriginRequired',503);
  return new URL(`/app/registration?id=${encodeURIComponent(id)}`,url.origin).href;
}
// Opens a wa.me link with a filled-in template; the office sends it from its own phone, so delivery is unverified.
// The template is chosen by the office; its language by the learner's registration language (default BM).
// The audit entry holds the template ID only: never the phone number or the message text.
export async function whatsappNudge({db,actor,payload,websiteOrigin,now=new Date()}){
  const templateId=payload?.template===undefined?'finishRegistration':payload.template;
  requireValue(validId(payload?.id)&&WHATSAPP_TEMPLATES.includes(templateId),'invalidRequest');
  const registration=['bookingAccepted','finishRegistration'].includes(templateId);
  const link=registration?registrationLink(websiteOrigin,payload.id):null;
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const [enrolment,learner,school,registrationDoc,restricted]=await tx.getAll(db.doc(`enrolments/${payload.id}`),db.doc(`learners/${payload.id}`),
      db.doc(`schools/${actor.schoolId}`),db.doc(`registrations/${payload.id}`),db.doc(`learners/${payload.id}/restricted/registration`));const e=enrolment.data();
    requireValue(operationalRecord(e)&&e.schoolId===actor.schoolId&&learner.data()?.schoolId===actor.schoolId,'notFound',404);
    let phone=String(learner.data().phone||'').replace(/[ +()-]/g,'');if(phone.startsWith('0'))phone='60'+phone.slice(1);
    requireValue(/^[1-9]\d{7,14}$/.test(phone),'phoneRequired');
    // Only the language answer is used from the registration; no other registration value leaves this function.
    const language=templateLanguage(restricted.data()?.values?.language||learner.data().language);
    const values={name:e.learner?.fullName||learner.data().fullName,school:school.data()?.name,link};
    if(registration)requireValue(e.status==='awaitingRegistration','templateUnavailable',409);
    if(templateId==='stagePayable'){
      const summary=usableSummary(e),verified=registrationDoc.data()?.status==='verified';
      const receivedSen=summary?summary.stageReceivedSen:Object.fromEntries((await tx.get(enrolment.ref.collection('stageBalances'))).docs.map(b=>[b.id,b.data().receivedSen||0]));
      const stage=payableStage({stages:e.snapshot?.stages,receivedSen,registrationVerified:verified});requireValue(stage,'templateUnavailable',409);
      Object.assign(values,{stageNumber:e.snapshot.stages.indexOf(stage)+1,trigger:stage.trigger||null,amountSen:stage.amountSen});
    }
    if(templateId==='kpp01Reminder'){
      requireValue(validId(e.intakeId),'templateUnavailable',409);
      const klass=(await tx.get(db.doc(`schools/${actor.schoolId}/classes/${e.intakeId}`))).data(),start=stamp(klass?.start);
      requireValue(klass?.schoolId===actor.schoolId&&klass.type==='KPP01'&&start&&malaysiaDay(start)>=malaysiaDay(now),'templateUnavailable',409);
      requireValue(typeof school.data()?.address==='string'&&school.data().address.trim(),'schoolAddressRequired',409);
      Object.assign(values,{classStart:start.toISOString(),address:school.data().address.trim()});
    }
    let message;try{message=whatsappMessage(templateId,language,values);}catch{requireValue(false,'templateUnavailable',409);}
    tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:AUDIT_COMMAND[templateId],target:payload.id,channel:'whatsapp',templateId,delivery:'unverified',at:now});
    return {url:`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,templateId};
  });
}
// The injected mailbox is the only sender in this pilot implementation.
// Never drains a real project or contacts an email/SMS provider.
export async function drainRegistrationOutbox({db,websiteOrigin,now=new Date()}){
  requireValue(db.projectId?.startsWith('demo-')&&/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST||''),'emulatorOnly',403);
  const origin=new URL(websiteOrigin);requireValue(['localhost','127.0.0.1'].includes(origin.hostname),'emulatorOnly',403);
  const pending=await db.collection('outbox').where('type','in',['registration.invited','payment.recorded','payment.reversed']).where('status','==','pending').limit(100).get();let delivered=0;
  for(const item of pending.docs)delivered+=await db.runTransaction(async tx=>{
    const event=(await tx.get(item.ref)).data();if(event.status!=='pending')return 0;
    const [enrolment,school,registration,mail]=await tx.getAll(db.doc(`enrolments/${event.aggregateId}`),db.doc(`schools/${event.schoolId}`),db.doc(`registrations/${event.aggregateId}`),db.doc(`emulatorMail/${item.id}`));
    const e=enrolment.data();requireValue(operationalRecord(e)&&e.schoolId===event.schoolId&&school.data()?.portal?.status==='active','schoolUnavailable',409);
    const invitation=event.type==='registration.invited';
    const cancelled=invitation&&(e.status!=='awaitingRegistration'||registration.data()?.status==='verified');
    const payment=invitation?null:(await tx.get(db.doc(`paymentLedger/${event.entryId}`))).data();
    if(!invitation)requireValue(payment?.schoolId===event.schoolId&&payment.enrolmentId===event.aggregateId,'notFound',404);
    if(!cancelled&&!mail.exists){
      const link=invitation?registrationLink(websiteOrigin,event.aggregateId):new URL('/app/enrolment',websiteOrigin).href;
      const subject=invitation?'Finish registration / Lengkapkan pendaftaran':event.type==='payment.recorded'?'Payment receipt / Resit bayaran':'Payment reversal / Pembalikan bayaran';
      const text=invitation?`Your school accepted your request. Finish registration / Sekolah menerima permohonan anda. Lengkapkan pendaftaran: ${link}`:`${subject}: RM${(payment.amountSen/100).toFixed(2)}. ${link}`;
      tx.create(mail.ref,{recipientUid:e.learnerUid,subject,text,link,sender:'fake',createdAt:now});}
    tx.update(item.ref,{status:cancelled?'cancelled':'sent',attempts:(event.attempts||0)+1,processedAt:now});
    tx.create(db.collection('auditLog').doc(),{schoolId:event.schoolId,actorUid:'emulator-outbox',command:cancelled?'notification.cancel':'notification.fake_send',target:item.id,at:now});return cancelled?0:1;
  });
  return {delivered};
}
