import {operationalRecord} from '../operationalRecord.js';
import { createHash } from 'node:crypto';
import { requireValue } from '../errors.js';
import { validId } from '../rules/staff.js';
import { readStaffInTransaction } from './booking.js';
import { pilotQuote } from '../../app/pilotBooking.js';
import { perfCommand } from '../perf.js';

export const SETUP_KINDS = ['profile', 'packageVersions', 'hours', 'vehicles', 'availability', 'learners', 'onboarding'];
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const days = ['mon','tue','wed','thu','fri','sat','sun'];
const classes = ['D','DA','B2','BFULL'];
const conditions = ['learnerHasNoMyKad','holdsB2UnderTenYears'];
export function missingValues(value, path = '', missing = []) {
  if (value === undefined || value === null || (typeof value === 'string' && (!value.trim() || value.includes('TO_CONFIRM')))) {
    missing.push(path); return { value: null, missing };
  }
  if (Array.isArray(value)) return { value: value.map((v,i) => missingValues(v, `${path}[${i}]`, missing).value), missing };
  if (typeof value === 'object') return { value: Object.fromEntries(Object.entries(value).map(([k,v]) => [k, missingValues(v, path ? `${path}.${k}` : k, missing).value])), missing };
  return { value, missing };
}
function keys(data, allowed) {
  requireValue(data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).every(k => allowed.includes(k)), 'invalidRequest');
}
function text(v, max = 200) { requireValue(v === null || (typeof v === 'string' && v.length <= max), 'invalidRequest'); }
function bool(v) { requireValue(v === null || typeof v === 'boolean', 'invalidRequest'); }
function integer(v, min=1, max=100000000) { requireValue(v === null || Number.isSafeInteger(v) && v >= min && v <= max, 'invalidRequest'); }
function id(v) { requireValue(validId(v), 'invalidRequest'); }
function time(v) { requireValue(typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v), 'invalidRequest'); }
function date(v) { requireValue(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v, 'invalidRequest'); }
function stages(value) {
  if (value === null) return;
  requireValue(Array.isArray(value) && value.length <= 4, 'invalidRequest');
  for (const row of value) { keys(row,['id','amountSen','trigger']); id(row.id); integer(row.amountSen); text(row.trigger,120); }
}
export function validateSetup(kind, raw) {
  requireValue(SETUP_KINDS.includes(kind), 'invalidRequest');
  const { value: d, missing } = missingValues(raw);
  requireValue(d && typeof d === 'object' && !Array.isArray(d), 'invalidRequest');
  if (kind === 'profile') {
    keys(d,['name','address','ownCircuit','testCentre','active']); text(d.name,100); text(d.address,500); bool(d.ownCircuit); text(d.testCentre,200); bool(d.active);
    requireValue(d.name && d.address, 'invalidRequest');
  } else if (kind === 'packageVersions') {
    keys(d,['packageId','name','licenceClass','transmission','baseSen','practicalHours','untilPass','timeToComplete','vehicle','stages','variants','consentVersion','published','description']);
    if(d.description!==undefined){keys(d.description,['en','bm']);text(d.description.en,300);text(d.description.bm,300);}
    id(d.packageId); text(d.name,100); requireValue(classes.includes(d.licenceClass), 'invalidRequest');
    requireValue(['auto','manual',null].includes(d.transmission), 'invalidRequest'); integer(d.baseSen); text(d.timeToComplete,300); text(d.vehicle,100); bool(d.untilPass); bool(d.published); text(d.consentVersion,80);
    if (d.practicalHours !== null) { keys(d.practicalHours,['paid','free','total','min','max']); for (const v of Object.values(d.practicalHours)) integer(v,0,200); }
    stages(d.stages);
    requireValue(Array.isArray(d.variants) && d.variants.length <= 2, 'invalidRequest');
    requireValue(new Set(d.variants.map(v => v.condition)).size === d.variants.length,'invalidRequest');
    for (const variant of d.variants) {
      keys(variant,['condition','baseSen','stages']); requireValue(conditions.includes(variant.condition), 'invalidRequest'); integer(variant.baseSen); stages(variant.stages);
      requireValue(variant.condition === 'learnerHasNoMyKad' ? d.licenceClass === 'B2' : d.licenceClass === 'BFULL','invalidRequest');
    }
    Object.assign(d,{ schemaVersion:2, pricingPolicy:'metro-pilot-v1', serviceFeeSen:0, sstBasisPoints:800 });
    if (d.published) {
      requireValue(!missing.length && d.name && d.baseSen && d.stages?.length >= 2 && d.consentVersion && d.practicalHours, 'needsMetroAnswer',409);
      requireValue(d.practicalHours.total>0 || d.practicalHours.min>0 && d.practicalHours.max>=d.practicalHours.min,'needsMetroAnswer',409);
      if(d.practicalHours.paid!==undefined&&d.practicalHours.free!==undefined)requireValue(d.practicalHours.paid+d.practicalHours.free===d.practicalHours.total,'invalidRequest');
      try { pilotQuote(d); for(const variant of d.variants) pilotQuote({...d,...variant}); } catch { requireValue(false,'invalidStages'); }
    }
  } else if (kind === 'hours') {
    keys(d,['weekly','closures','holidayPolicy','lessonMinutes']);
    keys(d.weekly,days); requireValue(days.every(day => Object.hasOwn(d.weekly,day)), 'invalidRequest');
    for (const pair of Object.values(d.weekly)) if(pair !== null) { requireValue(Array.isArray(pair) && pair.length === 2,'invalidRequest'); pair.forEach(time); requireValue(pair[0]<pair[1],'invalidRequest'); }
    requireValue(Array.isArray(d.closures) && d.closures.length <= 100,'invalidRequest'); d.closures.forEach(date); text(d.holidayPolicy,300); integer(d.lessonMinutes,15,480);
  } else if (kind === 'vehicles') {
    keys(d,['registration','model','licenceClasses','active']); text(d.registration,40); text(d.model,100); bool(d.active);
    requireValue(Array.isArray(d.licenceClasses) && d.licenceClasses.length > 0 && d.licenceClasses.every(v=>classes.includes(v)),'invalidRequest');
    requireValue(d.registration && d.model && d.active !== null, 'needsMetroAnswer',409);
  } else if (kind === 'availability') {
    keys(d,['instructorUid','intervals','blocks']); id(d.instructorUid);
    for (const name of ['intervals','blocks']) {
      requireValue(Array.isArray(d[name]) && d[name].length<=100,'invalidRequest');
      for (const interval of d[name]) {
        keys(interval,['start','end']); requireValue(typeof interval.start==='string' && typeof interval.end==='string' && interval.start.endsWith('Z') && interval.end.endsWith('Z') && Number.isFinite(Date.parse(interval.start)) && Date.parse(interval.end)>Date.parse(interval.start),'invalidRequest');
      }
    }
  } else if (kind === 'learners') {
    keys(d,['fullName','phone','licenceClass','hasMyKad','licencesHeld','b2IssuedOn','pickup','language','evidenceStatus']);
    text(d.fullName,100); text(d.phone,30); requireValue(classes.includes(d.licenceClass),'invalidRequest'); bool(d.hasMyKad); bool(d.pickup); text(d.language,30);
    requireValue(Array.isArray(d.licencesHeld) && d.licencesHeld.every(v=>classes.includes(v)),'invalidRequest');
    if(d.b2IssuedOn !== null) date(d.b2IssuedOn);
    requireValue(['unverified','verified'].includes(d.evidenceStatus),'invalidRequest');
    if(d.evidenceStatus==='verified') requireValue(d.hasMyKad !== null && (!d.licencesHeld.includes('B2') || d.b2IssuedOn !== null),'needsMetroAnswer',409);
  } else {
    keys(d,['school','locations','packages','computerTest','lessons','sstRate','extras','lateCancellation','_source']);
  }
  return { ...d, missingFields: missing, schemaVersion:2 };
}

export async function updateClass({db,actor,payload,now=new Date()}) {
  keys(payload,['id','revision','capacity','status']);id(payload.id);integer(payload.capacity,1,500);
  requireValue(payload.capacity!==null&&Number.isInteger(payload.revision)&&['open','closed'].includes(payload.status),'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const ref=db.doc(`schools/${actor.schoolId}/classes/${payload.id}`),saved=(await tx.get(ref)).data();
    requireValue(saved?.schoolId===actor.schoolId,'notFound',404);
    requireValue(saved.revision===payload.revision,'recordChanged',409);
    requireValue(payload.capacity>=saved.reservedCount&&(payload.status==='open'||saved.reservedCount===0),'seatsOccupied',409);
    tx.update(ref,{capacity:payload.capacity,status:payload.status,revision:saved.revision+1,updatedAt:now});
    tx.create(db.doc(`auditLog/class-${hash([actor.schoolId,payload.id,saved.revision+1])}`),{schoolId:actor.schoolId,actorUid:actor.uid,command:'class.configure',target:ref.path,revision:saved.revision+1,at:now});
    return {id:payload.id,revision:saved.revision+1};
  });
}
function resource(db,schoolId,kind,recordId) { return db.doc(kind==='learners' ? `learners/${recordId}` : `schools/${schoolId}/${kind}/${recordId}`); }
// Record IDs are never typed by staff. New vehicles, packages and availability records get a server-generated,
// per-school sequential ID (vh-0001, da-v1, av-0001), allocated in the same transaction as the write.
export const GENERATED_ID_KINDS = { vehicles: 'vh', packageVersions: 'pkg', availability: 'av' };
function withDefaults(kind, raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const fill = rows => Array.isArray(rows) ? rows.map((row, i) => row && typeof row === 'object' && (row.id === undefined || row.id === null || row.id === '') ? { ...row, id: `stage-${i + 1}` } : row) : rows;
  if (kind !== 'packageVersions') return raw;
  const next = { ...raw, stages: fill(raw.stages) };
  if (!next.packageId && typeof next.licenceClass === 'string') next.packageId = next.licenceClass.toLowerCase();
  if (Array.isArray(next.variants)) next.variants = next.variants.map(v => v && typeof v === 'object' ? { ...v, stages: fill(v.stages) } : v);
  return next;
}
export async function saveSetup({db,actor,payload,idempotencyKey,now=new Date()}) {
  keys(payload,['kind','id','revision','data']); const {kind,revision}=payload; let recordId=payload.id;
  const generate = recordId === undefined || recordId === null;
  if(generate) requireValue(Object.hasOwn(GENERATED_ID_KINDS,kind) && revision === 0,'invalidRequest'); else id(recordId);
  requireValue(Number.isSafeInteger(revision)&&revision>=0,'invalidRequest');
  const data=validateSetup(kind,withDefaults(kind,payload.data));
  requireValue(kind!=='profile'||recordId==='school','invalidRequest');
  requireValue(typeof idempotencyKey==='string' && /^[\w-]{16,128}$/.test(idempotencyKey),'idempotencyKeyRequired');
  const requestHash=hash(payload), receipt=db.doc(`commandReceipts/${hash([actor.uid,actor.schoolId,'setup',idempotencyKey])}`);
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const saved=await tx.get(receipt);
    if(saved.exists) { requireValue(saved.data().requestHash===requestHash,'idempotencyConflict',409); return saved.data().result; }
    let counterRef=null,counter=0,ref,prior;
    if(generate) {
      counterRef=db.doc(`schools/${actor.schoolId}/counters/${kind==='packageVersions'?`packageVersions-${data.packageId}`:kind}`);
      counter=(await tx.get(counterRef)).data()?.next||0;
      // Skip any ID already taken (for example by an imported record) so a new record never overwrites one.
      for(let attempt=0;attempt<25;attempt++) {
        counter+=1;
        recordId=kind==='packageVersions'?`${data.packageId}-v${counter}`:`${GENERATED_ID_KINDS[kind]}-${String(counter).padStart(4,'0')}`;
        ref=resource(db,actor.schoolId,kind,recordId); prior=await tx.get(ref);
        if(!prior.exists) break;
      }
      requireValue(!prior.exists,'recordChanged',409);
    } else { ref=resource(db,actor.schoolId,kind,recordId); prior=await tx.get(ref); }
    requireValue(!prior.exists || prior.data().schoolId===actor.schoolId,'notFound',404);
    requireValue((prior.data()?.revision || 0)===revision,'recordChanged',409);
    requireValue(kind!=='learners' || prior.exists && operationalRecord(prior.data()),'notFound',404);
    if(kind==='learners') {
      requireValue((!prior.data().licenceClass || prior.data().licenceClass===data.licenceClass),'learnerTransferRequired',409);
      requireValue(data.b2IssuedOn===null || new Date(data.b2IssuedOn)<=now,'invalidRequest');
    }
    requireValue(kind!=='packageVersions' || !prior.data()?.published,'publishedVersionImmutable',409);
    if(kind==='availability') { const staff=await tx.get(db.doc(`schools/${actor.schoolId}/staff/${data.instructorUid}`)); requireValue(staff.data()?.active && staff.data()?.role==='instructor','instructorUnavailable',409); }
    const result={id:recordId,revision:revision+1,missingFields:data.missingFields};
    tx.set(ref,{...data,schoolId:actor.schoolId,revision:result.revision,updatedAt:now,source:'school_portal',...(prior.exists?{}:{createdAt:now}),...(kind==='packageVersions'?{version:recordId,...(data.published?{publishedAt:now}:{})}:{}),...(kind==='learners'&&data.evidenceStatus==='verified'?{verifiedAt:now,verifiedBy:actor.uid}: {})},{merge:true});
    if(counterRef) tx.set(counterRef,{next:counter,schoolId:actor.schoolId});
    tx.create(receipt,{schoolId:actor.schoolId,actorUid:actor.uid,requestHash,result,createdAt:now});
    tx.create(db.doc(`auditLog/setup-${receipt.id}`),{schoolId:actor.schoolId,actorUid:actor.uid,command:`setup.${kind}`,target:ref.path,revision:result.revision,at:now});
    return result;
  });
}
export const listSetup=perfCommand('listSetup',setupList);
async function setupList({db,actor,kind,cursor=null}) {
  requireValue([...SETUP_KINDS,'classes'].includes(kind),'invalidRequest'); requireValue(cursor===null||validId(cursor),'invalidRequest');
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    let q=kind==='learners'?db.collection('learners').where('schoolId','==',actor.schoolId):db.collection(`schools/${actor.schoolId}/${kind}`);
    q=q.orderBy('__name__'); if(cursor) q=q.startAfter(cursor);
    const result=await tx.get(q.limit(51));
    return { records:result.docs.slice(0,50).filter(doc=>operationalRecord(doc.data())).map(doc=>({id:doc.id,...doc.data()})),nextCursor:result.size>50?result.docs[49].id:null };
  },{readOnly:true});
}

export async function generateClasses({db,actor,payload,now=new Date()}) {
  keys(payload,['from','weeks','capacity']); date(payload.from);
  requireValue(Number.isInteger(payload.weeks)&&payload.weeks>=1&&payload.weeks<=12,'invalidRequest'); integer(payload.capacity,1,500); requireValue(payload.capacity!==null,'needsMetroAnswer',409);
  const occurrences=[];
  for(let i=0;i<payload.weeks*7;i++) {
    const day=new Date(`${payload.from}T00:00:00Z`); day.setUTCDate(day.getUTCDate()+i);
    if(![0,6].includes(day.getUTCDay())) continue;
    const date=day.toISOString().slice(0,10), start=new Date(`${date}T10:00:00+08:00`), end=new Date(`${date}T16:00:00+08:00`);
    occurrences.push({id:`kpp01-${date}`,start,end,capacity:payload.capacity});
  }
  return db.runTransaction(async tx=>{
    await readStaffInTransaction(tx,db,actor);
    const refs=occurrences.map(c=>db.doc(`schools/${actor.schoolId}/classes/${c.id}`));
    const existing=await tx.getAll(...refs);
    existing.forEach(s=>requireValue(!s.exists || s.data().capacity===payload.capacity,'classChanged',409));
    let created=0;
    occurrences.forEach((c,i)=>{if(!existing[i].exists){created++;tx.create(refs[i],{...c,schoolId:actor.schoolId,schemaVersion:2,type:'KPP01',status:'open',reservedCount:0,revision:1,createdAt:now,updatedAt:now,source:'school_portal'});}});
    if(created)tx.create(db.collection('auditLog').doc(),{schoolId:actor.schoolId,actorUid:actor.uid,command:'intakes.generate',created,at:now});
    return {created,existing:occurrences.length-created};
  });
}
