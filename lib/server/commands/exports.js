import {createHash,randomUUID} from 'node:crypto';
import {readStaffInTransaction} from './booking.js';
import {requireValue} from '../errors.js';
import {validId} from '../rules/staff.js';
import {operationalRecord} from '../operationalRecord.js';
import {DEFAULT_EXPORT_COLUMNS} from '../../app/exportFields.js';
import {STANDARD_FIELDS,STANDARD_KEYS,STANDARD_VERSION,buildStandardRecord,isKnownField,isSensitiveField} from '../../app/exportStandard.js';
import {BUILT_IN_PROFILES,dropSensitive,headerCheck,profileById,renderRecord,sensitiveColumns,validateTransform} from '../../app/exportProfiles.js';
import {checkSuggestions,providerFor,sanitizeSample} from '../mappingSuggester.js';
import {perfCommand} from '../perf.js';

// Reviewed exports. A profile (a published mapping version) says which standard fields, names and transforms to use.
// Rows are pinned at approval and re-checked at download. Sensitive columns are off unless the approver asks for them,
// is an administrator with a recent sign-in, gives a reason, and the approval is audited.
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const timestamp=v=>v?.toMillis?.()??+new Date(v);
const SENSITIVE_REASONS=['vendor_import','jpj_submission','other'];
const ISSUE_CODES={unmapped:'unmappedValue',tooLong:'valueTooLong',badDate:'badDate',badPhone:'badPhone'};
const FORMATS=['xlsx','csv','pdf'];
function audit(tx,db,actor,command,target,now,extra={}){tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command,target,at:now,...extra});}
function wantsSensitive(payload){return payload?.includeSensitive===true||payload?.purpose==='registration_transfer';}
function authorization(actor,columns,payload,now){
  if(!sensitiveColumns(columns).length)return;
  requireValue(wantsSensitive(payload)&&Number.isFinite(actor.authTime)&&+now>=actor.authTime*1000&&+now-actor.authTime*1000<=900000,'recentSignInRequired',403);
  requireValue(SENSITIVE_REASONS.includes(payload.sensitiveReason),'reasonRequired');
}
function validateMapping(payload){
  const builtIn=payload?.profileId?profileById(payload.profileId):null;
  if(payload?.profileId){requireValue(builtIn,'invalidRequest');requireValue(builtIn.status==='approved','profileDraft',409);}
  const raw=builtIn&&!payload.columns?builtIn.columns:payload?.columns;
  requireValue(Array.isArray(raw)&&raw.length>0&&raw.length<=STANDARD_FIELDS.length+1,'invalidRequest');
  const fields=new Set(),headers=new Set();
  const columns=raw.map(c=>{
    const transform=validateTransform(c.transform);
    requireValue(isKnownField(c.field)&&typeof c.header==='string'&&c.header.trim().length>0&&c.header.length<=80&&!/[\r\n]/.test(c.header)&&!fields.has(c.field)&&!headers.has(c.header.trim())&&transform,'invalidRequest');
    requireValue(c.maxLength===undefined||(Number.isInteger(c.maxLength)&&c.maxLength>0&&c.maxLength<=1000),'invalidRequest');
    fields.add(c.field);headers.add(c.header.trim());
    return {field:c.field,header:c.header.trim(),transform,...(c.maxLength?{maxLength:c.maxLength}:{})};
  });
  const format=payload.format||builtIn?.format||'xlsx';
  requireValue(!payload.sampleHeaders||(columns.length===payload.sampleHeaders.length&&columns.every((c,i)=>c.header===String(payload.sampleHeaders[i]).trim())),'invalidRequest');requireValue(FORMATS.includes(format),'invalidRequest');
  const sample=payload.sampleHeaders;
  requireValue(sample===undefined||(Array.isArray(sample)&&sample.length>0&&sample.length<=60&&sample.every(h=>typeof h==='string'&&h.length>0&&h.length<=80)),'invalidRequest');
  requireValue(!sample||payload.reviewed===true,'reviewRequired');   // a person approves every mapping made from a sample
  const version=payload.version===undefined?`${payload.profileId||'custom'}-${randomUUID().slice(0,8)}`:payload.version;
  requireValue(validId(version),'invalidRequest');
  return {version,profileId:payload.profileId||null,profileName:builtIn?.name||payload.profileName||null,format,standardVersion:STANDARD_VERSION,columns,approvedHeaders:columns.map(c=>c.header),...(sample?{sampleHeaders:sample.map(h=>h.trim()),source:'sample',suggestedBy:String(payload.suggestedBy||'').slice(0,20)||null}:{})};
}
export async function publishExportMapping({db,actor,payload,now=new Date()}){
  const mapping=validateMapping(payload);
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const ref=db.doc('schools/'+actor.schoolId+'/exportMappings/'+mapping.version);
    requireValue(!(await tx.get(ref)).exists,'publishedVersionImmutable',409);
    tx.create(ref,{...mapping,createdAt:now});
    tx.set(db.doc('schools/'+actor.schoolId+'/exportConfig/current'),{version:mapping.version});
    audit(tx,db,actor,'export.mapping.publish',mapping.version,now,{profileId:mapping.profileId});
    return mapping;
  });
}
async function readRow(tx,db,actor,id,schoolName){
  requireValue(validId(id),'invalidRequest');
  const [e,r,secret]=await tx.getAll(db.doc('enrolments/'+id),db.doc('registrations/'+id),db.doc('learners/'+id+'/restricted/registration'));
  const enrolment=e.data(),registration=r.data();
  requireValue(operationalRecord(enrolment)&&enrolment.schoolId===actor.schoolId,'notFound',404);
  const stageIds=Array.isArray(enrolment.snapshot?.stages)?enrolment.snapshot.stages.map(s=>s.id).filter(validId):[];
  const balances=stageIds.length?await tx.getAll(...stageIds.map(s=>db.doc('enrolments/'+id+'/stageBalances/'+s))):[];
  const paidSen=balances.reduce((n,b)=>n+(Number.isSafeInteger(b.data()?.receivedSen)?b.data().receivedSen:0),0);
  const values=secret.data()?.values||{};
  return {id,enrolment,registration,values,record:buildStandardRecord({id,enrolment,values,schoolName,paidSen})};
}
async function schoolName(tx,db,actor){return (await tx.get(db.doc('schools/'+actor.schoolId))).data()?.name||'';}
function ready(row){return row.registration?.status==='verified'&&row.enrolment.firstStagePaid&&!row.enrolment.paymentHold&&!['declined','awaitingSchool'].includes(row.enrolment.status);}
// Never truncate and never guess: a value that does not fit or has no mapping blocks the row.
const render=(row,columns)=>renderRecord(columns,row.record);
const cells=(row,columns)=>render(row,columns).cells;
function pin(row,columns){return {id:row.id,revision:row.registration.revision,hash:hash(cells(row,columns))};}
function firstIssue(row,columns){const {issues}=render(row,columns);return issues[0]||null;}
const profileSummary=p=>({id:p.id,name:p.name,format:p.format,version:p.version,status:p.status,note:p.note||null,columnCount:p.columns.length});
export const exportOverview=perfCommand('exportOverview',exportScreen);
async function exportScreen({db,actor,cursor=null}){
  requireValue(!cursor||validId(cursor),'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const cfg=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportConfig/current'))).data();
    const mapping=cfg?(await tx.get(db.doc('schools/'+actor.schoolId+'/exportMappings/'+cfg.version))).data():null;
    const name=await schoolName(tx,db,actor);
    let query=db.collection('enrolments').where('schoolId','==',actor.schoolId).orderBy('__name__').limit(25);if(cursor)query=query.startAfter(cursor);
    const rows=await tx.get(query),result=[];
    for(const doc of rows.docs){
      if(!operationalRecord(doc.data())||['declined','awaitingSchool'].includes(doc.data().status))continue;
      try{
        const row=await readRow(tx,db,actor,doc.id,name),receipt=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportReceipts/'+doc.id))).data();
        const columns=mapping?(receipt?.includesSensitive?mapping.columns:dropSensitive(mapping.columns)):[];
        const issue=mapping?firstIssue(row,columns):null;
        let state=ready(row)&&!issue?'ready':'needs_fixing';
        if(state==='ready'&&receipt){state=mapping&&receipt.revision===row.registration.revision&&receipt.mappingVersion===mapping.version&&receipt.hash===hash(cells(row,columns))?'exported':'changed';}
        result.push({id:doc.id,name:row.enrolment.learner?.fullName||'',state,revision:row.registration?.revision||0,licenceClass:row.record.licenceClass,stage:row.record.currentStage,issue:issue?{code:issue.code,header:issue.header,field:issue.field}:(ready(row)?null:{code:'notReady'}),preview:mapping?cells(row,dropSensitive(mapping.columns)):[]});
      }catch(error){if(error?.code==='notFound')continue;result.push({id:doc.id,name:doc.data().learner?.fullName||'',state:'needs_fixing',revision:0,licenceClass:doc.data().licenceClass||'',stage:doc.data().currentStage||'registered',issue:{code:'unreadable'},preview:[]});}
    }
    const defaults=DEFAULT_EXPORT_COLUMNS.map(c=>({...c,transform:{type:'none'}}));
    return {rows:result,mapping:mapping||{version:null,columns:defaults},profiles:BUILT_IN_PROFILES.map(profileSummary),notTracked:STANDARD_FIELDS.filter(x=>!x.tracked).map(x=>x.key),standardVersion:STANDARD_VERSION,nextCursor:rows.size===25?rows.docs.at(-1).id:null};
  },{readOnly:true});
}
// The office pastes the first row of their system's current template. Any difference from the approved headers blocks exports.
export async function checkTemplateHeaders({db,actor,payload,now=new Date()}){
  requireValue(validId(payload?.version)&&Array.isArray(payload.headers)&&payload.headers.length>0&&payload.headers.length<=60&&payload.headers.every(h=>typeof h==='string'&&h.length<=80),'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const mapping=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportMappings/'+payload.version))).data();
    requireValue(mapping,'notFound',404);
    const result=headerCheck(mapping.approvedHeaders||mapping.columns.map(c=>c.header),payload.headers);
    tx.set(db.doc('schools/'+actor.schoolId+'/exportHeaderChecks/'+payload.version),{ok:result.ok,checkedAt:now,checkedBy:actor.uid});
    audit(tx,db,actor,'export.header_check',payload.version,now,{ok:result.ok});
    return result;
  });
}
export async function approveExport({db,actor,payload,now=new Date()}){
  requireValue(validId(payload?.id)&&validId(payload.mappingVersion)&&Array.isArray(payload.rows)&&payload.rows.length>0&&payload.rows.length<=25&&new Set(payload.rows.map(r=>r.id)).size===payload.rows.length,'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const ref=db.doc('exportBatches/'+payload.id),saved=await tx.get(ref),mapping=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportMappings/'+payload.mappingVersion))).data();
    requireValue(mapping,'mappingRequired',409);
    const columns=wantsSensitive(payload)?mapping.columns:dropSensitive(mapping.columns);
    requireValue(columns.length>0,'noColumns',409);
    authorization(actor,columns,payload,now);
    const requestHash=hash(payload);
    if(saved.exists){requireValue(saved.data().schoolId===actor.schoolId&&saved.data().requestHash===requestHash,'idempotencyConflict',409);return {id:ref.id};}
    if(mapping.sampleHeaders){const check=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportHeaderChecks/'+payload.mappingVersion))).data();requireValue(check?.ok===true&&timestamp(check.checkedAt)>+now-86400000,'templateChanged',409);}
    const name=await schoolName(tx,db,actor),pins=[];
    for(const selected of payload.rows){
      const row=await readRow(tx,db,actor,selected.id,name);
      requireValue(ready(row)&&row.registration.revision===selected.revision,'recordChanged',409);
      const issue=firstIssue(row,columns);requireValue(!issue,ISSUE_CODES[issue?.code]||'invalidRequest',409);
      pins.push(pin(row,columns));
    }
    const includesSensitive=sensitiveColumns(columns).length>0,purpose=includesSensitive?'registration_transfer':(payload.purpose||'operational_report');
    tx.create(ref,{schoolId:actor.schoolId,approverUid:actor.uid,approverVersion:actor.authVersion,columns,mappingVersion:mapping.version,profileId:mapping.profileId||null,format:mapping.format||'xlsx',title:mapping.profileName||'Learners',rows:pins,purpose,includesSensitive,sensitiveReason:includesSensitive?payload.sensitiveReason:null,approvedAt:now,expiresAt:new Date(+now+15*60000),requestHash});
    audit(tx,db,actor,'export.approve',ref.id,now,{fields:columns.map(c=>c.field),includesIdentity:columns.some(c=>c.field==='documentNumber'),includesSensitive,reason:includesSensitive?payload.sensitiveReason:null,purpose,format:mapping.format||'xlsx'});
    return {id:ref.id};
  });
}
export async function generateExport({db,actor,id,now=new Date()}){
  requireValue(validId(id),'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const batchRef=db.doc('exportBatches/'+id),batch=(await tx.get(batchRef)).data();
    requireValue(batch?.schoolId===actor.schoolId,'notFound',404);
    requireValue(timestamp(batch.expiresAt)>+now,'exportExpired',409);
    authorization(actor,batch.columns,{purpose:batch.purpose,includeSensitive:batch.includesSensitive,sensitiveReason:batch.sensitiveReason},now);
    await readStaffInTransaction(tx,db,{...actor,uid:batch.approverUid,role:'schoolAdmin',authVersion:batch.approverVersion});
    // A vendor can change its template after approval but before download.
    const mapping=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportMappings/'+batch.mappingVersion))).data();
    requireValue(mapping,'mappingRequired',409);
    if(mapping.sampleHeaders){const check=(await tx.get(db.doc('schools/'+actor.schoolId+'/exportHeaderChecks/'+batch.mappingVersion))).data();requireValue(check?.ok===true&&timestamp(check.checkedAt)>+now-86400000,'templateChanged',409);}
    const name=await schoolName(tx,db,actor),rows=[];
    for(const p of batch.rows){
      const row=await readRow(tx,db,actor,p.id,name);
      requireValue(ready(row)&&row.registration.revision===p.revision&&hash(cells(row,batch.columns))===p.hash,'recordChanged',409);
      rows.push(cells(row,batch.columns));
    }
    tx.set(batchRef,{generatedAt:now},{merge:true});
    audit(tx,db,actor,'export.download',id,now,{fields:batch.columns.map(c=>c.field),purpose:batch.purpose,format:batch.format||'xlsx'});
    return {columns:batch.columns,rows,format:batch.format||'xlsx',title:batch.title||'Learners'};
  });
}
export async function acknowledgeExport({db,actor,payload,now=new Date()}){
  requireValue(validId(payload?.id)&&Array.isArray(payload.rowIds)&&payload.rowIds.length>0&&payload.rowIds.length<=25&&new Set(payload.rowIds).size===payload.rowIds.length&&typeof payload.reference==='string'&&payload.reference.trim().length>0&&payload.reference.length<=120,'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const batch=(await tx.get(db.doc('exportBatches/'+payload.id))).data();
    requireValue(batch?.schoolId===actor.schoolId,'notFound',404);
    requireValue(batch.generatedAt,'exportNotGenerated',409);
    const rows=payload.rowIds.map(id=>batch.rows.find(r=>r.id===id));requireValue(rows.every(Boolean),'invalidRequest');
    const receipts=await tx.getAll(...rows.map(r=>db.doc('schools/'+actor.schoolId+'/exportReceipts/'+r.id)));
    for(let i=0;i<rows.length;i++){const previous=receipts[i].data();requireValue(!previous||timestamp(previous.approvedAt)<=timestamp(batch.approvedAt),'newerExportAcknowledged',409);}
    for(const r of rows)tx.set(db.doc('schools/'+actor.schoolId+'/exportReceipts/'+r.id),{...r,batchId:payload.id,mappingVersion:batch.mappingVersion,includesSensitive:Boolean(batch.includesSensitive),approvedAt:batch.approvedAt,acknowledgedAt:now,reference:payload.reference.trim()});
    audit(tx,db,actor,'export.import_acknowledged',payload.id,now,{rowIds:payload.rowIds});
    return {acknowledged:rows.length};
  });
}
// Batch history for the office: approved batches, whether the file was generated, and how many rows are confirmed imported.
export async function exportHistory({db,actor}){
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const batches=await tx.get(db.collection('exportBatches').where('schoolId','==',actor.schoolId).limit(50));
    const receipts=await tx.get(db.collection('schools/'+actor.schoolId+'/exportReceipts').limit(500));
    const confirmed={};receipts.docs.forEach(d=>{const b=d.data().batchId;if(b)confirmed[b]=(confirmed[b]||0)+1;});
    return {batches:batches.docs.map(d=>{const b=d.data();return {id:d.id,approvedAt:new Date(timestamp(b.approvedAt)).toISOString(),rows:b.rows.length,format:b.format||'xlsx',profile:b.title||'',generated:Boolean(b.generatedAt),confirmedRows:confirmed[d.id]||0,includesSensitive:Boolean(b.includesSensitive)};}).sort((a,b)=>b.approvedAt.localeCompare(a.approvedAt))};
  });
}
// Setup-time suggestion from a vendor's template. Nothing is saved and no learner record is read: the input is the
// template's headers and a few fake or blank example rows. A person must review and approve the result.
export async function suggestProfileFromSample({db,actor,payload,provider=providerFor(),now=new Date()}){
  const sample=sanitizeSample({headers:payload?.headers,examples:payload?.examples});
  requireValue(!sample.error,sample.error||'invalidRequest');
  await db.runTransaction(tx=>readStaffInTransaction(tx,db,actor));
  const suggestions=await provider.suggest({headers:sample.headers,examples:sample.examples});
  requireValue(checkSuggestions(suggestions,sample.headers),'providerUnavailable',503);
  await db.collection('auditLog').doc().create({schoolId:actor.schoolId,actorUid:actor.uid,command:'export.sample_suggest',target:provider.name,columns:sample.headers.length,exampleRows:sample.examples.length,at:now});
  return {provider:provider.name,suggestions,note:'review_required'};
}
export {STANDARD_KEYS,isSensitiveField};