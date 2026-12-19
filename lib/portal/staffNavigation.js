// Each entry: [copy key, route, built, icon]. Only built screens are shown. Staff, Vehicles and Hours live inside
// Settings; KPP01 intakes live inside the Pipeline. Flip an entry to true in the same change that ships its screen.
export const STAFF_NAVIGATION = {
  schoolAdmin: [
    ["navOverview","/portal",true,"◫"],["navSlots","/portal/monthly-slots",true,"▱"],["navPipeline","/portal/pipeline",true,"▥"],["navSchedule","/portal/schedule",true,"▦"],["navLearners","/portal/learners",true,"○"],
    ["navPayments","/portal/payments",true,"↗"],["navExport","/portal/exports",true,"⇧"],["navAutomations","/portal/automations",true,"⌁"],["navSettings","/portal/settings",true,"⚙"],
  ],
  instructor: [["today","/portal",true,"◫"],["mySchedule","/portal/my-schedule",false,"▱"],["myLearners","/portal/my-learners",false,"○"],["logbook","/portal/logbook",false,"▥"]],
};
// The Settings sub-pages shown as pill tabs: [copy key, route].
export const SETTINGS_TABS = [
  ["tabSetup","/portal/settings"],["tabProfile","/portal/settings/profile"],["tabPackages","/portal/settings/packages"],["navStaff","/portal/settings/staff"],
  ["navVehicles","/portal/settings/vehicles"],["navHours","/portal/settings/hours"],["tabRegistration","/portal/settings/registration"],["tabAvailability","/portal/settings/availability"],
];
export function navActive(pathname, href) { return href === "/portal" ? pathname === "/portal" : pathname === href || pathname.startsWith(href + "/"); }
export function safePortalNext(value) {
  return typeof value === "string" && (value === "/portal" || /^\/portal\/invite\/[A-Za-z0-9_-]{43}$/.test(value)) ? value : "/portal";
}
