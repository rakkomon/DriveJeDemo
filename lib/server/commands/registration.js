import {createHash,randomUUID} from 'node:crypto';
import {requireValue} from '../errors.js';
import {validId} from '../rules/staff.js';
import {readStaffInTransaction,verifyBookingEvidence} from './booking.js';
import {operationalRecord} from '../operationalRecord.js';
import {registrationCheck,validateRegistrationSchema} from '../registrationValidation.js';
import {readSummarySources,summaryAfter} from '../enrolmentSummary.js';
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const reasons=['learner_correction','evidence_verified','vendor_mapping_fix'];
export async function publishRegistrationSchema({db,actor,payload,now=new Date()}){
  const schema=validateRegistrationSchema(payload);
  return db.runTransaction(async tx=>{await readStaffInTransaction(tx,db,actor);const ref=db.doc(`schools/${actor.schoolId}/registrationSchemas/${schema.version}`);requireValue(!(await tx.get(ref)).exists,'publishedVersionImmutable',409);
    tx.create(ref,{...schema,schoolId:actor.schoolId,createdAt:now});tx.set(db.doc(`schools/${actor.schoolId}/registrationConfig/current`),{version:schema.version,updatedAt:now});
    tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:'registration.schema.publish',version:schema.version,at:now});return {version:schema.version};});
}
// Staff may also open a completed learner's registration to read it (admin read only).
async function scope(tx,db,actor,id,admin,{staffRead=false}={}){
  requireValue(validId(actor?.uid)&&validId(id),'invalidRequest');
  if(admin)await readStaffInTransaction(tx,db,actor);
  const ref=db.doc(`enrolments/${id}`),enrolment=(await tx.get(ref)).data();
  requireValue(operationalRecord(enrolment)&&(admin?enrolment.schoolId===actor.schoolId:enrolment.learnerUid===actor.uid&&actor.emailVerified),'notFound',404);
  const school=(await tx.get(db.doc(`schools/${enrolment.schoolId}`))).data();requireValue(school?.portal?.status==='active','schoolUnavailable',403);
  if(staffRead&&admin&&['awaitingSchool','declined'].includes(enrolment.status))return {ref,enrolment,pending:true};
  requireValue(['awaitingRegistration','awaitingPayment','active','awaitingInstructor',...(staffRead&&admin?['completed']:[])].includes(enrolment.status),'registrationUnavailable',409);
  return {ref,enrolment};
}
async function pinnedSchema(tx,db,enrolment,registration){
  const version=registration?.schemaVersion||enrolment.registrationSchemaVersion;
  requireValue(validId(version),'registrationSetupRequired',409);
  const schema=(await tx.get(db.doc(`schools/${enrolment.schoolId}/registrationSchemas/${version}`))).data();requireValue(schema,'registrationSetupRequired',409);return schema;
}
export async function readRegistration({db,actor,id,admin=false}){
  return db.runTransaction(async tx=>{const {enrolment,pending}=await scope(tx,db,actor,id,admin,{staffRead:true});
    // A request the school has not accepted (or declined) has no registration yet: staff get its Inbox request instead.
    if(pending)return {id,pending:enrolment.status==='declined'?'declined':'awaitingAcceptance',bookingId:validId(enrolment.bookingId)?enrolment.bookingId:null,licenceClass:enrolment.licenceClass};
    const registration=(await tx.get(db.doc(`registrations/${id}`))).data()||{};const schema=await pinnedSchema(tx,db,enrolment,registration);
    return {id,schema,status:registration.status||'not_started',revision:registration.revision||0,missingFieldIds:registration.missingFieldIds||schema.fields.filter(f=>f.required).map(f=>f.id),presentFields:registration.presentFields||[],licenceClass:enrolment.licenceClass,...(admin?{completed:enrolment.status==='completed'}:{})};});
}
export async function saveRegistration({db,actor,payload,idempotencyKey,admin=false,now=new Date()}){
  requireValue(payload&&Object.keys(payload).every(k=>['id','revision','values','action','reasonCode','noticeVersion'].includes(k)),'invalidRequest');
  requireValue(['draft','submit','verify'].includes(payload.action)&&Number.isInteger(payload.revision)&&payload.revision>=0,'invalidRequest');
  requireValue(admin||payload.action!=='verify','schoolAdminRequired',403);
  if(admin)requireValue(reasons.includes(payload.reasonCode),'reasonRequired');
  requireValue(typeof idempotencyKey==='string'&&/^[\w-]{16,128}$/.test(idempotencyKey),'idempotencyKeyRequired');
  const receipt=db.doc(`commandReceipts/${digest([actor.uid,'registration',idempotencyKey])}`),requestHash=digest(payload);
  return db.runTransaction(async tx=>{
    const {ref:enrolmentRef,enrolment}=await scope(tx,db,actor,payload.id,admin);
    const ref=db.doc(`registrations/${payload.id}`),restricted=db.doc(`learners/${payload.id}/restricted/registration`);
    const [prior,secret,saved]=await tx.getAll(ref,restricted,receipt);
    if(saved.exists){requireValue(saved.data().requestHash===requestHash,'idempotencyConflict',409);return saved.data().result;}
    requireValue((prior.data()?.revision||0)===payload.revision,'recordChanged',409);
    const schema=await pinnedSchema(tx,db,enrolment,prior.data());
    const check=registrationCheck(schema,{...(secret.data()?.values||{}),...payload.values},enrolment.licenceClass,now);
    if(payload.action!=='draft')requireValue(check.complete,'registrationIncomplete',409);
    if(payload.action==='submit')requireValue(payload.noticeVersion===schema.noticeVersion,'noticeRequired');
    if(payload.action==='verify'){
      requireValue(prior.data()?.consentVersion===schema.noticeVersion,'noticeRequired',409);
      const booking=(await tx.get(db.doc(`bookings/${enrolment.bookingId}`))).data();await verifyBookingEvidence({tx,db,booking,now});
    }
    const sources=await readSummarySources(tx,db,enrolmentRef,{registration:null});
    const status=payload.action==='verify'?'verified':payload.action==='submit'?'submitted':'draft',revision=payload.revision+1;
    const enrolmentPatch={registrationStatus:status,...(payload.action==='verify'?{status:enrolment.firstStagePaid?'active':'awaitingPayment'}:{status:'awaitingRegistration'})};
    const result={id:payload.id,revision,status,missingFieldIds:check.missingFieldIds};
    tx.set(restricted,{schoolId:enrolment.schoolId,values:check.values,revision,updatedAt:now});
    tx.set(ref,{schoolId:enrolment.schoolId,learnerUid:enrolment.learnerUid,schemaVersion:schema.version,revision,status,missingFieldIds:check.missingFieldIds,presentFields:Object.keys(check.values).filter(k=>check.values[k]),retentionDecisionPending:true,updatedAt:now,...(payload.action==='submit'?{consentVersion:schema.noticeVersion,consentedAt:now}:{}),...(payload.action==='verify'?{verifiedAt:now,verifiedBy:actor.uid}:{})},{merge:true});
    tx.update(enrolmentRef,{...enrolmentPatch,summary:summaryAfter({enrolment,sources,patch:enrolmentPatch,registrationStatus:status}),updatedAt:now});
    tx.set(db.doc(`intakeJobs/${payload.id}`),{schoolId:enrolment.schoolId,enrolmentId:payload.id,status:'pending',updatedAt:now});
    tx.create(db.collection('auditLog').doc(),{schoolId:enrolment.schoolId,actorUid:actor.uid,command:`registration.${payload.action}`,target:payload.id,revision,fieldIds:Object.keys(payload.values||{}),reasonCode:payload.reasonCode||null,at:now});
    tx.create(receipt,{requestHash,result,createdAt:now});return result;
  });
}
export async function revealRegistration({db,actor,payload,now=new Date()}){
  requireValue(['registration_review','approved_export'].includes(payload.purpose),'reasonRequired');
  requireValue(Number.isFinite(actor.authTime)&&+now-actor.authTime*1000<=15*60*1000&&+now>=actor.authTime*1000,'recentSignInRequired',403);
  return db.runTransaction(async tx=>{const {enrolment}=await scope(tx,db,actor,payload.id,true);const value=(await tx.get(db.doc(`learners/${payload.id}/restricted/registration`))).data();
    tx.create(db.doc(`auditLog/${randomUUID()}`),{schoolId:enrolment.schoolId,actorUid:actor.uid,command:'registration.reveal',target:payload.id,purpose:payload.purpose,at:now});return {values:value?.values||{}};});
}
