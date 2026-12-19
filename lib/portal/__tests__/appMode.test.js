import {routeMode} from "../appMode";
import {safePortalNext,STAFF_NAVIGATION} from "../staffNavigation";
test.each(["/app","/app/sign-in","/learning","/learning/theory","/api/enrolments","/schools","/portalish","/private.json"])("portal blocks %s",path=>expect(routeMode(path,"portal")).toBe("notFound"));
test.each(["/portal","/portal/sign-in","/portal/invite/token","/portal/staff","/api/portal/session","/api/invites/accept","/_next/static/a.js","/logo-horizontal.png"])("portal allows %s",path=>expect(routeMode(path,"portal")).toBe("allow"));
test("portal root redirects and superseded APIs cannot bypass the transition",()=>{
  expect(routeMode("/","portal")).toBe("redirect");
  for(const p of ["/api/portal/lessons","/api/portal/enrolments/e1","/portal/students"]){expect(routeMode(p,"portal")).toBe("notFound");}
});
test.each(["/portal","/portal/sign-in","/api/portal/staff","/api/invites/accept"])("site hides staff routes %s",path=>expect(routeMode(path,"site")).toBe("notFound"));
test("site keeps learner and learning routes and defaults to site",()=>{
  expect(routeMode("/app")).toBe("allow");expect(routeMode("/learning","site")).toBe("allow");
  expect(routeMode("/portal","typo")).toBe("notFound");
});
test("sign-in return URLs cannot leave the portal or carry encoded redirects",()=>{
  const invite="/portal/invite/"+"a".repeat(43);expect(safePortalNext(invite)).toBe(invite);
  for(const v of ["https://example.org","//example.org","/portal\\evil","/portal/%2f%2fevil","/portal/sign-in","/learning"]){expect(safePortalNext(v)).toBe("/portal");}
});
test("A02/I01 instructor shell contains only instructor navigation",()=>{
  expect(STAFF_NAVIGATION.instructor.map(x=>x[0])).toEqual(["today","mySchedule","myLearners","logbook"]);
  expect(STAFF_NAVIGATION.schoolAdmin.map(x=>x[0])).toEqual(["navOverview","navSlots","navPipeline","navSchedule","navLearners","navPayments","navExport","navAutomations","navSettings"]);
});
test("every enabled school sidebar destination opens only in portal mode", () => {
  for (const [, path, enabled] of STAFF_NAVIGATION.schoolAdmin) {
    if (!enabled) continue;
    expect(routeMode(path, "portal")).toBe("allow");
    expect(routeMode(path, "site")).toBe("notFound");
  }
});
