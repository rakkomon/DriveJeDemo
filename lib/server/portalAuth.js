import { requireValue, TransitionError } from "./errors.js";
import {readSchoolMembership} from "./schoolMembership.js";
import { assertMembership } from "./rules/staff.js";

export async function identify(request, auth) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  requireValue(token, "signInRequired", 401);
  try {
    const claims = await auth.verifyIdToken(token, true);
    requireValue(claims.email_verified && claims.email, "verifiedEmailRequired", 403);
    return { uid: claims.uid, email: claims.email, emailVerified: claims.email_verified, name: claims.name || "",
      authTime: claims.auth_time, schoolId: claims.schoolId, role: claims.schoolRole, authVersion: claims.portalVersion };
  } catch (error) {
    if (error instanceof TransitionError) throw error;
    throw new TransitionError("signInRequired", 401);
  }
}
export async function requirePortalStaff(request, { db, auth }, role) {
  let actor = await identify(request, auth);
  const selected=request.headers.get("x-portal-school");
  if(selected){requireValue(/^[A-Za-z0-9_-]{1,128}$/.test(selected),"notSchoolStaff",403);const membership=await readSchoolMembership(db,db,actor.uid,selected);requireValue(membership?.active,"notSchoolStaff",403);actor={...actor,schoolId:selected,role:membership.role,authVersion:membership.authVersion};}
  const expectedVersion=request.headers.get("x-portal-version");
  if(expectedVersion)requireValue(String(actor.authVersion)===expectedVersion,"membershipChanged",403);
  requireValue(typeof actor.schoolId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(actor.schoolId), "notSchoolStaff", 403);
  const [school, staff, membership] = await Promise.all([
    db.doc(`schools/${actor.schoolId}`).get(),db.doc(`schools/${actor.schoolId}/staff/${actor.uid}`).get(),readSchoolMembership(db,db,actor.uid,actor.schoolId),
  ]);
  assertMembership({ school: school.data(), staff: staff.data(), membership, actor, role });
  return { ...actor, name: staff.data().name, schoolName: school.data().name };
}

export async function portalSession(request,services){
 const identity=await identify(request,services.auth),{db}=services;
 const primary=(await db.doc('portalMemberships/'+identity.uid).get()).data();
 const scoped=await db.collection('portalMemberships/'+identity.uid+'/schools').limit(50).get();
 const candidates=new Map(primary?[[primary.schoolId,primary]]:[]);for(const doc of scoped.docs)candidates.set(doc.id,doc.data());
 const schools=[];
 for(const [schoolId,member] of candidates){if(!member.active)continue;const [school,staff]=await Promise.all([db.doc('schools/'+schoolId).get(),db.doc('schools/'+schoolId+'/staff/'+identity.uid).get()]);try{assertMembership({membership:member,staff:staff.data(),school:school.data(),actor:{...identity,schoolId,role:member.role,authVersion:member.authVersion}});schools.push({schoolId,name:school.data().name,role:member.role});}catch{}}
 requireValue(schools.length,'notSchoolStaff',403);
 const requested=request.headers.get('x-portal-school')||identity.schoolId,selected=schools.find(s=>s.schoolId===requested)||schools[0];
 const headers=new Headers(request.headers);headers.set('x-portal-school',selected.schoolId);headers.delete('x-portal-version');
 return {...await requirePortalStaff(new Request(request.url,{headers}),services),schools};
}
