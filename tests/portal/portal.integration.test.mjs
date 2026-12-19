import test,{before,after,beforeEach} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {initializeTestEnvironment,assertSucceeds,assertFails} from "@firebase/rules-unit-testing";
import {initializeApp as initializeAdmin,deleteApp as deleteAdmin} from "firebase-admin/app";
import {getFirestore as adminFirestore} from "firebase-admin/firestore";
import {getAuth as adminAuth} from "firebase-admin/auth";
import {initializeApp,deleteApp} from "firebase/app";
import {getAuth,connectAuthEmulator,signInWithEmailAndPassword} from "firebase/auth";
import {doc,getDoc,setDoc} from "firebase/firestore";
import {transition,hashToken} from "../../lib/server/transition.js";
import {syncMembershipClaims} from "../../lib/server/authSync.js";
import {identify,requirePortalStaff,portalSession} from "../../lib/server/portalAuth.js";

const projectId=process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith("demo-")&&process.env.FIRESTORE_EMULATOR_HOST&&process.env.FIREBASE_AUTH_EMULATOR_HOST,"These checks require synthetic project IDs and both local emulators");
let env,app,db,auth;const webApps=[];
const at=new Date("2030-01-01T00:00:00Z");
const operator={uid:"operator",role:"drivejeAdmin"};
const actor=(uid="admin",schoolId="alpha",role="schoolAdmin")=>({uid,schoolId,role,authVersion:1,email:uid+"@example.invalid",emailVerified:true});

before(async()=>{
  env=await initializeTestEnvironment({projectId,firestore:{host:"127.0.0.1",port:8080,rules:readFileSync("firestore.rules","utf8")}});
  app=initializeAdmin({projectId},"portal-verification");db=adminFirestore(app);auth=adminAuth(app);
});
beforeEach(async()=>{
  await env.clearFirestore();
  const users=await auth.listUsers();if(users.users.length)await auth.deleteUsers(users.users.map(u=>u.uid));
  const batch=db.batch();
  for(const sid of ["alpha","beta"])batch.set(db.doc(`schools/${sid}`),{name:sid,portal:{status:"active",adminCount:1}});
  for(const [uid,sid,role] of [["admin","alpha","schoolAdmin"],["teacher","alpha","instructor"],["other","beta","schoolAdmin"]]){
    batch.set(db.doc(`portalMemberships/${uid}`),{schoolId:sid,role,active:true,authVersion:1});
    batch.set(db.doc(`schools/${sid}/staff/${uid}`),{name:uid,email:uid+"@example.invalid",role,active:true,authVersion:1,licenceClasses:["DA"]});
  }
  await batch.commit();
});
after(async()=>{await Promise.all(webApps.map(a=>deleteApp(a)));await env.clearFirestore();await env.cleanup();await db.terminate();await deleteAdmin(app);});
async function userToken(uid,claims={}){
  await auth.createUser({uid,email:uid+"@example.invalid",emailVerified:true,password:"Only-for-local-checks-42"});
  if(Object.keys(claims).length)await auth.setCustomUserClaims(uid,claims);
  const web=initializeApp({projectId,apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY,authDomain:"localhost"},uid+"-"+webApps.length);webApps.push(web);
  const sdk=getAuth(web);connectAuthEmulator(sdk,"http://"+process.env.FIREBASE_AUTH_EMULATOR_HOST,{disableWarnings:true});
  return (await signInWithEmailAndPassword(sdk,uid+"@example.invalid","Only-for-local-checks-42")).user;
}
const request=async(user)=>new Request("http://127.0.0.1/api/portal/session",{headers:{Authorization:"Bearer "+await user.getIdToken()}});
const staffDb=(uid="teacher",schoolId="alpha",role="instructor",version=1)=>env.authenticatedContext(uid,{schoolId,schoolRole:role,portalVersion:version}).firestore();
async function invite(email="invited@example.invalid",role="instructor"){
  return transition({db,actor:actor(),command:"staff.invite",payload:{email,role,licenceClasses:["D","DA"]},now:at});
}

test("A01 bootstrap creates an admin invitation without retaining its plaintext token",async()=>{
  const result=await transition({db,actor:operator,command:"school.create",payload:{schoolId:"newschool",name:"Local school",email:"first@example.invalid"},now:at});
  assert.equal(result.token.length,43);assert.equal(hashToken(result.token),result.tokenHash);
  const saved=(await db.doc(`invites/${result.tokenHash}`).get()).data();assert.equal(saved.role,"schoolAdmin");assert.equal(saved.token,undefined);
  assert.equal((await db.doc("schools/newschool").get()).data().listed,false);
  const audit=(await db.collection("auditLog").get()).docs.map(d=>d.data());assert.equal(audit.length,1);assert.ok(!JSON.stringify(audit).includes(result.token));
});
test("A01 email-bound acceptance persists membership, synchronizes claims and authorizes the fresh token",async()=>{
  const invitation=await invite("invited@example.invalid","schoolAdmin");const user=await userToken("invited");
  const identity=await identify(await request(user),auth);
  await transition({db,actor:identity,command:"invite.accept",payload:{token:invitation.token},now:at});
  await syncMembershipClaims({db,auth,uid:user.uid});await user.getIdToken(true);
  const member=await requirePortalStaff(await request(user),{db,auth},"schoolAdmin");assert.equal(member.schoolId,"alpha");
  assert.equal((await db.doc("schools/alpha").get()).data().portal.adminCount,2);
});
test("A02/I01 instructor invitation sets supported classes and cannot authorize an admin operation",async()=>{
  const i=await invite();const user=await userToken("invited");
  await transition({db,actor:await identify(await request(user),auth),command:"invite.accept",payload:{token:i.token},now:at});
  await syncMembershipClaims({db,auth,uid:user.uid});await user.getIdToken(true);
  assert.deepEqual((await db.doc("schools/alpha/staff/invited").get()).data().licenceClasses,["D","DA"]);
  assert.equal((await requirePortalStaff(await request(user),{db,auth})).role,"instructor");
  await assert.rejects(requirePortalStaff(await request(user),{db,auth},"schoolAdmin"),{code:"schoolAdminRequired"});
});
test("invite acceptance rejects email mismatch, unverified identity and expiry without writes",async()=>{
  const i=await invite();const before=(await db.collection("auditLog").get()).size;
  for(const identity of [{uid:"x",email:"wrong@example.invalid",emailVerified:true},{uid:"x",email:"invited@example.invalid",emailVerified:false}])await assert.rejects(transition({db,actor:identity,command:"invite.accept",payload:{token:i.token},now:at}),{code:"inviteEmailMismatch"});
  await assert.rejects(transition({db,actor:{uid:"x",email:"invited@example.invalid",emailVerified:true},command:"invite.accept",payload:{token:i.token},now:new Date("2030-01-08")}),{code:"inviteExpired"});
  assert.equal((await db.collection("auditLog").get()).size,before);
});
test("a one-time invitation can be accepted only once under real transaction contention",async()=>{
  const i=await invite();const identity={uid:"invited",email:"invited@example.invalid",emailVerified:true};
  const results=await Promise.allSettled([1,2].map(()=>transition({db,actor:identity,command:"invite.accept",payload:{token:i.token},now:at})));
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.equal((await db.collection("auditLog").where("command","==","invite.accept").get()).size,1);
});
test("simultaneous different-school invitations create independent scoped memberships",async()=>{
  const first=await invite();const second=await transition({db,actor:actor("other","beta"),command:"staff.invite",payload:{email:"invited@example.invalid",role:"instructor",licenceClasses:["DA"]},now:at});
  const identity={uid:"invited",email:"invited@example.invalid",emailVerified:true};
  const results=await Promise.allSettled([first,second].map(i=>transition({db,actor:identity,command:"invite.accept",payload:{token:i.token},now:at})));
  assert.equal(results.filter(r=>r.status==="fulfilled").length,2);
});
test("simultaneous duplicate invitations are refused by the deterministic invite index",async()=>{
  const results=await Promise.allSettled([invite(),invite()]);assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
});
test("revoked invitations cannot be accepted and other schools cannot revoke them",async()=>{
  const i=await invite();await assert.rejects(transition({db,actor:actor("other","beta"),command:"invite.revoke",payload:{tokenHash:i.tokenHash},now:at}),{code:"notFound"});
  await transition({db,actor:actor(),command:"invite.revoke",payload:{tokenHash:i.tokenHash},now:at});
  await assert.rejects(transition({db,actor:{uid:"x",email:"invited@example.invalid",emailVerified:true},command:"invite.accept",payload:{token:i.token},now:at}),{code:"inviteUnavailable"});
});
test("A03 deactivation immediately denies old tokens and records an auditable reassignment notification",async()=>{
  const user=await userToken("teacher",{schoolId:"alpha",schoolRole:"instructor",portalVersion:1});
  const oldRequest=await request(user);assert.equal((await requirePortalStaff(oldRequest,{db,auth})).role,"instructor");
  await db.doc("enrolments/assigned").set({schoolId:"alpha",instructorUid:"teacher",learner:{fullName:"Assigned learner"},status:"active"});
  await transition({db,actor:actor(),command:"staff.deactivate",payload:{uid:"teacher",reason:"Left the school"},now:at});
  await assert.rejects(requirePortalStaff(oldRequest,{db,auth}),{code:"notSchoolStaff"});
  await syncMembershipClaims({db,auth,uid:"teacher"});assert.equal((await auth.getUser("teacher")).customClaims.schoolId,undefined);
  assert.equal((await db.doc("schools/alpha/staff/teacher").get()).data().active,false);
  assert.equal((await db.collection("notifications").where("template","==","staffReassignment").get()).size,1);
  assert.equal((await db.collection("enrolments").where("instructorUid","==","teacher").get()).size,1);
});
test("A03 safety refuses self-removal, last-admin removal and cross-school removal",async()=>{
  await assert.rejects(transition({db,actor:actor(),command:"staff.deactivate",payload:{uid:"admin",reason:"Requested removal"},now:at}),{code:"cannotDeactivateSelf"});
  await assert.rejects(transition({db,actor:actor(),command:"staff.deactivate",payload:{uid:"other",reason:"Requested removal"},now:at}),{code:"notFound"});
  const batch=db.batch();batch.set(db.doc("portalMemberships/admin2"),{schoolId:"alpha",role:"schoolAdmin",active:true,authVersion:1});batch.set(db.doc("schools/alpha/staff/admin2"),{role:"schoolAdmin",active:true,authVersion:1});await batch.commit();
  await assert.rejects(transition({db,actor:actor(),command:"staff.deactivate",payload:{uid:"admin2",reason:"Requested removal"},now:at}),{code:"lastSchoolAdmin"});
});
test("claims reconciliation repairs an older Auth call that finishes after deactivation",async()=>{
  await userToken("teacher",{schoolId:"alpha",schoolRole:"instructor",portalVersion:1});
  let interrupt=true;
  const racingAuth={getUser:auth.getUser.bind(auth),revokeRefreshTokens:auth.revokeRefreshTokens.bind(auth),setCustomUserClaims:async(uid,claims)=>{
    if(interrupt){interrupt=false;await transition({db,actor:actor(),command:"staff.deactivate",payload:{uid:"teacher",reason:"Concurrency check"},now:at});await syncMembershipClaims({db,auth,uid});}
    await auth.setCustomUserClaims(uid,claims);
  }};
  await syncMembershipClaims({db,auth:racingAuth,uid:"teacher"});
  assert.equal((await auth.getUser("teacher")).customClaims.schoolId,undefined);
  assert.equal((await db.doc("authOperations/teacher").get()).data().status,"completed");
});
test("a learner account is refused even with a valid Firebase token",async()=>{
  const learner=await userToken("learner");await assert.rejects(requirePortalStaff(await request(learner),{db,auth}),{code:"notSchoolStaff"});
});
test("instructor, suspended-school and stale-role requests cannot mutate staff records",async()=>{
  const command=identity=>transition({db,actor:identity,command:"staff.invite",payload:{email:"a@example.invalid",role:"schoolAdmin"},now:at});
  await assert.rejects(command(actor("teacher","alpha","instructor")),{code:"schoolAdminRequired"});
  await assert.rejects(command({...actor(),authVersion:0}),{code:"membershipChanged"});
  await db.doc("schools/alpha").update({"portal.status":"suspended"});await assert.rejects(command(actor()),{code:"schoolUnavailable"});
});
test("rules: instructor can read only assigned lessons and the price-free projection",async()=>{
  const seed=db.batch();
  seed.set(db.doc("lessons/own"),{schoolId:"alpha",instructorUid:"teacher"});seed.set(db.doc("lessons/cover"),{schoolId:"alpha",instructorUid:"someoneElse"});
  seed.set(db.doc("lessons/foreign"),{schoolId:"beta",instructorUid:"teacher"});seed.set(db.doc("instructorLearners/own"),{schoolId:"alpha",instructorUid:"teacher",name:"Learner",paymentState:{p1:"paid"}});
  await seed.commit();const client=staffDb();
  await assertSucceeds(getDoc(doc(client,"lessons/own")));await assertSucceeds(getDoc(doc(client,"instructorLearners/own")));
  await assertFails(getDoc(doc(client,"lessons/cover")));await assertFails(getDoc(doc(client,"lessons/foreign")));
});
test("rules: instructors cannot read payment amounts in rich enrolments, nested/top-level payments or package documents",async()=>{
  for(const p of ["enrolments/money","payments/one","enrolments/money/payments/p1","schools/alpha/packages/price"])await db.doc(p).set({schoolId:"alpha",uid:"learner",instructorUid:"teacher",amountSen:500,totalSen:500});
  for(const p of ["enrolments/money","payments/one","enrolments/money/payments/p1","schools/alpha/packages/price"])await assertFails(getDoc(doc(staffDb(),p)));
  await assertSucceeds(getDoc(doc(staffDb("admin","alpha","schoolAdmin"),"enrolments/money/payments/p1")));
});
test("rules: deactivated membership and suspended schools deny stale-token reads immediately",async()=>{
  await db.doc("lessons/own").set({schoolId:"alpha",instructorUid:"teacher"});const client=staffDb();await assertSucceeds(getDoc(doc(client,"lessons/own")));
  await db.doc("schools/alpha/staff/teacher").update({active:false});await assertFails(getDoc(doc(client,"lessons/own")));
  await db.doc("schools/alpha/staff/teacher").update({active:true});await db.doc("schools/alpha").update({"portal.status":"suspended"});await assertFails(getDoc(doc(client,"lessons/own")));
});
test("rules: school admin is scoped; instructors have limited school resources; audit and notifications are admin only",async()=>{
  const b=db.batch();for(const p of ["schools/alpha/vehicles/v","schools/alpha/classes/c","schools/alpha/blocks/b","auditLog/a","notifications/n"]){b.set(db.doc(p),{schoolId:"alpha"});}await b.commit();
  for(const p of ["schools/alpha/vehicles/v","schools/alpha/classes/c","schools/alpha/blocks/b"])await assertSucceeds(getDoc(doc(staffDb(),p)));
  for(const p of ["auditLog/a","notifications/n"]){await assertFails(getDoc(doc(staffDb(),p)));await assertSucceeds(getDoc(doc(staffDb("admin","alpha","schoolAdmin"),p)));await assertFails(getDoc(doc(staffDb("other","beta","schoolAdmin"),p)));}
});
test("rules: no client may write portal records, including a school-admin client",async()=>{
  const client=staffDb("admin","alpha","schoolAdmin");
  for(const p of ["schools/alpha/staff/x","schools/alpha/vehicles/v","schools/alpha/classes/c","schools/alpha/packages/p","schools/alpha/blocks/b","enrolments/e","enrolments/e/payments/p1","payments/p","lessons/l","lessonLogs/l","auditLog/a","notifications/n","portalMemberships/admin","slotLocks/x","authOperations/admin","invites/x","inviteIndexes/x"]){await assertFails(setDoc(doc(client,p),{schoolId:"alpha"}));}
});
test("rules: invitations and auth work are unreadable; learners retain own enrolment/payment reads",async()=>{
  const b=db.batch();b.set(db.doc("enrolments/e"),{uid:"learner",schoolId:"alpha"});b.set(db.doc("enrolments/e/payments/p1"),{amountSen:100});b.set(db.doc("invites/hash"),{schoolId:"alpha"});b.set(db.doc("authOperations/admin"),{schoolId:"alpha"});await b.commit();
  const learner=env.authenticatedContext("learner").firestore();await assertSucceeds(getDoc(doc(learner,"enrolments/e")));await assertSucceeds(getDoc(doc(learner,"enrolments/e/payments/p1")));
  await assertFails(getDoc(doc(env.authenticatedContext("different").firestore(),"enrolments/e")));
  for(const p of ["invites/hash","authOperations/admin"])await assertFails(getDoc(doc(staffDb("admin","alpha","schoolAdmin"),p)));
});

test('one UID has separate school roles and revocation never grants or removes sibling access',async()=>{
 const first=await invite('invited@example.invalid','schoolAdmin'),second=await transition({db,actor:actor('other','beta'),command:'staff.invite',payload:{email:'invited@example.invalid',role:'instructor',licenceClasses:['DA']},now:at});
 const user=await userToken('invited'),identity=await identify(await request(user),auth);
 for(const invitation of [first,second])await transition({db,actor:identity,command:'invite.accept',payload:{token:invitation.token},now:at});
 await syncMembershipClaims({db,auth,uid:'invited'});await user.getIdToken(true);
 const scoped=async schoolId=>new Request('http://localhost/api/portal/session',{headers:{Authorization:'Bearer '+await user.getIdToken(),'X-Portal-School':schoolId}});
 assert.equal((await portalSession(await request(user),{db,auth})).schools.length,2);
 assert.equal((await requirePortalStaff(await scoped('alpha'),{db,auth},'schoolAdmin')).schoolId,'alpha');
 await assert.rejects(requirePortalStaff(await scoped('beta'),{db,auth},'schoolAdmin'),{code:'schoolAdminRequired'});
 await assert.rejects(requirePortalStaff(await scoped('unknown'),{db,auth}),{code:'notSchoolStaff'});
 await transition({db,actor:actor(),command:'staff.deactivate',payload:{uid:'invited',reason:'Removed from alpha'},now:at});
 await syncMembershipClaims({db,auth,uid:'invited'});
 await assert.rejects(requirePortalStaff(await scoped('alpha'),{db,auth}),{code:'notSchoolStaff'});
 assert.equal((await requirePortalStaff(await scoped('beta'),{db,auth})).role,'instructor');
 const client=env.authenticatedContext('invited').firestore();
 await assertSucceeds(getDoc(doc(client,'schools/beta/staff/invited')));await assertFails(getDoc(doc(client,'schools/alpha/staff/invited')));
 await assertFails(setDoc(doc(client,'portalMemberships/invited/schools/alpha'),{active:true}));
 assert.equal((await portalSession(await scoped('alpha'),{db,auth})).schoolId,'beta');
});
