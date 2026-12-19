import {DEFAULT_REGISTRATION_FIELDS} from '../../../lib/app/registrationSchema.js';
import {currentConsentVersion, saveLearnerProfile} from '../../../lib/server/commands/learnerProfile.js';
// Synthetic emulator data only. These amounts are not Metro's payment policy.
export const packageVersion = {
  schemaVersion: 2, schoolId: "alpha", packageId: "da",
  name: "Local fixture DA", licenceClass: "DA", published: true,
  pricingPolicy: "metro-pilot-v1", baseSen: 350000, sstBasisPoints: 800,
  serviceFeeSen: 0, consentVersion: "fixture-terms-1",
  stages: [{ id: "registration", amountSen: 100000, trigger: "School acceptance" },
    { id: "lessons", amountSen: 278000, trigger: "Before practical lessons" }],
};
export const bookingPayload = {
  schemaVersion: 2, schoolId: "alpha", packageId: "da",
  packageVersionId: "da-v1", consentVersion: "fixture-terms-1",
  contact: { fullName: "Local Learner", phone: "0100000000" },
};
export const staffActor = (uid = "admin", schoolId = "alpha", role = "schoolAdmin") =>
  ({ uid, schoolId, role, authVersion: 1, email: `${uid}@example.invalid`, emailVerified: true });
export function seedBookingLearner(db, uid) {
  return saveLearnerProfile({ db, actor: { uid, emailVerified: true },
    payload: { ...bookingPayload.contact, consentVersion: currentConsentVersion() },
    idempotencyKey: "fixture-learner-profile" });
}
export async function seedBookings(db) {
  if (!db.projectId.startsWith("demo-") || !process.env.FIRESTORE_EMULATOR_HOST?.startsWith("127.0.0.1:")) {
    throw new Error("Synthetic fixtures require a loopback emulator and demo project");
  }
  const batch = db.batch();
  for (const id of ["alpha", "beta"]) batch.set(db.doc(`schools/${id}`), {
    name: `Local fixture ${id}`, listed: true, partnerStatus: "partner", portal: { status: "active", adminCount: 1 },
    packages: [], photos: [], perks: [], area: "Local", state: "Selangor",
  });
  for (const [uid, schoolId, role] of [["admin", "alpha", "schoolAdmin"], ["teacher", "alpha", "instructor"], ["other", "beta", "schoolAdmin"]]) {
    const record = { schoolId, role, active: true, authVersion: 1, name: uid, email: `${uid}@example.invalid`, licenceClasses: ["DA"] };
    batch.set(db.doc(`portalMemberships/${uid}`), record);
    batch.set(db.doc(`schools/${schoolId}/staff/${uid}`), record);
  }
  batch.set(db.doc("schools/alpha/packageVersions/da-v1"), packageVersion);
  batch.set(db.doc('schools/alpha/registrationSchemas/test-v1'),{version:'test-v1',noticeVersion:'test-notice',fields:DEFAULT_REGISTRATION_FIELDS});
  batch.set(db.doc('schools/alpha/registrationConfig/current'),{version:'test-v1'});
  await batch.commit();
}
