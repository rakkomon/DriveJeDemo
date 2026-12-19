import {invitationInput,assertInviteAcceptance,assertMembership} from "../rules/staff";
import {POLICY} from "../../policy";
test("invitations normalize emails and use the beta licence enum",()=>{
  expect(invitationInput({email:"  Person@Example.com ",role:"instructor",licenceClasses:["BFULL","BFULL"]})).toEqual({email:"person@example.com",role:"instructor",licenceClasses:["BFULL"]});
  expect(()=>invitationInput({email:"a@b.com",role:"instructor",licenceClasses:["B Full"]})).toThrow("invalidLicenceClasses");
  expect(()=>invitationInput({email:"a@b.com",role:"instructor",licenceClasses:[]})).toThrow("licenceClassesRequired");
  expect(()=>invitationInput({email:"a@b.com",role:"schoolAdmin",licenceClasses:"DA"})).toThrow("invalidLicenceClasses");
});
test("A01/I01 accepting an invite requires verified matching email and a live one-time token",()=>{
  const invite={status:"pending",email:"a@b.com",expiresAt:new Date("2026-11-01")};const now=new Date("2026-10-30");
  expect(()=>assertInviteAcceptance(invite,{email:"A@b.com",emailVerified:true},now)).not.toThrow();
  expect(()=>assertInviteAcceptance(invite,{email:"a@b.com",emailVerified:false},now)).toThrow("inviteEmailMismatch");
  expect(()=>assertInviteAcceptance(invite,{email:"other@b.com",emailVerified:true},now)).toThrow("inviteEmailMismatch");
  expect(()=>assertInviteAcceptance(invite,{},new Date("2026-11-01"))).toThrow("inviteExpired");
  expect(()=>assertInviteAcceptance({...invite,status:"accepted"},{},now)).toThrow("inviteUnavailable");
});
test("fresh school membership is required even when a token claims access",()=>{
  const actor={uid:"u",schoolId:"s",role:"instructor",authVersion:2};
  const membership={schoolId:"s",role:"instructor",active:true,authVersion:2};const staff={role:"instructor",active:true,authVersion:2};const school={portal:{status:"active"}};
  const args={actor,membership,staff,school};expect(()=>assertMembership(args)).not.toThrow();
  expect(()=>assertMembership({...args,staff:{...staff,active:false}})).toThrow("notSchoolStaff");
  expect(()=>assertMembership({...args,membership:{...membership,schoolId:"another"}})).toThrow("notSchoolStaff");
  expect(()=>assertMembership({...args,actor:{...actor,authVersion:1}})).toThrow("membershipChanged");
  expect(()=>assertMembership({...args,role:"schoolAdmin"})).toThrow("schoolAdminRequired");
  expect(()=>assertMembership({...args,school:{portal:{status:"suspended"}}})).toThrow("schoolUnavailable");
});
test("policy holds the requested presentation defaults",()=>{
  expect(POLICY).toMatchObject({inviteValidDays:7,paymentRecording:"manual",logConfirmHours:48,schoolResponseHours:24});
  expect(POLICY.roles).toEqual(["schoolAdmin","instructor"]);
});
