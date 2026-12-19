import {firebaseTarget,PROTECTED_PRODUCTION_PROJECT} from "../target";

const base={APP_MODE:"portal",FIREBASE_PROJECT_ID:"demo-config-only"};
test("Firebase target defaults to emulator and never accepts a real project in emulator mode",()=>{
  expect(firebaseTarget(base)).toMatchObject({target:"emulator",projectId:base.FIREBASE_PROJECT_ID});
  expect(()=>firebaseTarget({...base,FIREBASE_PROJECT_ID:"real-project"})).toThrow("synthetic");
});
test.each([
  {},{FIREBASE_TARGET:"staging"},{FIREBASE_TARGET:"production"},{ALLOW_PORTAL_ON_PRODUCTION:"true"},
  {FIREBASE_TARGET:"staging",ALLOW_PORTAL_ON_PRODUCTION:"true"},
])("production guard rejects unsafe portal configuration %j",flags=>{
  expect(()=>firebaseTarget({...base,FIREBASE_PROJECT_ID:PROTECTED_PRODUCTION_PROJECT,...flags})).toThrow("Portal startup refused");
});
test("production guard requires both deliberate flags",()=>{
  expect(firebaseTarget({...base,FIREBASE_PROJECT_ID:PROTECTED_PRODUCTION_PROJECT,FIREBASE_TARGET:"production",ALLOW_PORTAL_ON_PRODUCTION:"true"}).target).toBe("production");
});
test("staging is selected with environment configuration only and rejects mismatched public config",()=>{
  expect(firebaseTarget({...base,FIREBASE_TARGET:"staging",FIREBASE_PROJECT_ID:"staging-config-only"}).target).toBe("staging");
  expect(()=>firebaseTarget({...base,NEXT_PUBLIC_FIREBASE_PROJECT_ID:"different"})).toThrow("must match");
  expect(()=>firebaseTarget({})).toThrow("FIREBASE_PROJECT_ID");
  expect(()=>firebaseTarget({...base,FIREBASE_TARGET:"typo"})).toThrow("FIREBASE_TARGET");
});
