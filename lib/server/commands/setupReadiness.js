import {readStaffInTransaction} from './booking.js';
import {perfCommand} from '../perf.js';
export const setupReadiness=perfCommand('setupReadiness',readiness);
async function readiness({db,actor}){
 return db.runTransaction(async tx=>{
  await readStaffInTransaction(tx,db,actor);
  const kinds=['profile','packageVersions','hours','vehicles','staff'];const records={};let bounded=false;
  for(const kind of kinds){const query=await tx.get(db.collection('schools/'+actor.schoolId+'/'+kind).limit(100));records[kind]=query.docs.map(d=>d.data());bounded ||= query.size===100;}
  const [schemaConfig,exportConfig]=await tx.getAll(db.doc('schools/'+actor.schoolId+'/registrationConfig/current'),db.doc('schools/'+actor.schoolId+'/exportConfig/current'));
  const schema=schemaConfig.exists?(await tx.get(db.doc('schools/'+actor.schoolId+'/registrationSchemas/'+schemaConfig.data().version))).data():null;
  const mapping=exportConfig.exists?(await tx.get(db.doc('schools/'+actor.schoolId+'/exportMappings/'+exportConfig.data().version))).data():null;
  // Imported records can be incomplete or oddly shaped; one bad record must never fail the whole screen.
  const safe=fn=>{try{return !!fn();}catch{return false;}};
  const clean=r=>Array.isArray(r?.missingFields)&&r.missingFields.length===0;
  const published=records.packageVersions.filter(p=>p?.published===true);
  const stagesOk=p=>Array.isArray(p.stages)&&p.stages.length>=2&&p.stages.length<=4&&p.stages.every(s=>Number.isSafeInteger(s?.amountSen)&&s.amountSen>0)&&Number.isSafeInteger(p.baseSen)&&p.stages.reduce((n,s)=>n+s.amountSen,0)===p.baseSen+Math.round(p.baseSen*.08);
  const checks=[
   ['profile',records.profile.length,safe(()=>records.profile.some(r=>clean(r)&&r.active===true&&r.name&&r.address))],
   ['packages',records.packageVersions.length,published.length>0],
   ['stages',records.packageVersions.length,safe(()=>published.some(stagesOk))],
   ['registration',!!schemaConfig.exists,safe(()=>schema?.fields?.length&&schema.noticeVersion)],
   ['staff',records.staff.length,safe(()=>records.staff.some(s=>s.active&&s.role==='schoolAdmin'))],
   ['vehicles',records.vehicles.length,safe(()=>records.vehicles.some(v=>v.active&&clean(v)))],
   ['hours',records.hours.length,safe(()=>records.hours.some(r=>clean(r)&&r.lessonMinutes>0&&r.holidayPolicy))],
   ['exports',!!exportConfig.exists,safe(()=>mapping?.columns?.length)],
   // Real delivery/routing policy is deliberately not inferred from an email or a staff role.
   ['notifications',false,false],
  ];
  const cards=checks.map(([id,exists,complete])=>({id,status:complete?'complete':exists?'needs_answer':'not_started',missingCount:complete?0:1}));
  return {schoolId:actor.schoolId,catalogueVersion:1,cards,complete:cards.filter(c=>c.status==='complete').length,total:cards.length,bounded};
 },{readOnly:true});
}
