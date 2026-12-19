import { requestBooking } from "../server/commands/booking.js";
import { OPEN_STATUSES, paymentId, startEnrolment, validateDetails } from "./enrolment";

export class EnrolmentError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

// Server-side enrolment, written with Firestore Admin access (bypasses the rules, which forbid learners from writing
// enrolments). Takes the database and server-timestamp sentinel as arguments so it can be tested without Firebase.
export async function createEnrolment({ db, serverNow, uid, body, today = new Date(), testPayments = false, actor, idempotencyKey }) {
  if (body?.schemaVersion === 2) {
    return requestBooking({ db, actor, payload: body, idempotencyKey, now: today });
  }
  const { schoolId, packageId, addClass, details, testPayment } = body ?? {};
  // A test payment is only accepted when the server itself allows it (localhost); otherwise it is ignored.
  const paid = testPayments && testPayment === true;
  if (typeof schoolId !== "string" || typeof packageId !== "string" || !details) {
    throw new EnrolmentError("invalidRequest", 400);
  }

  const schoolSnap = await db.collection("schools").doc(schoolId).get();
  if (!schoolSnap.exists || schoolSnap.data().listed === false) throw new EnrolmentError("schoolNotFound", 404);
  const school = { id: schoolSnap.id, ...schoolSnap.data() };
  const pkg = (school.packages ?? []).find((candidate) => candidate.id === packageId);
  if (!pkg) throw new EnrolmentError("packageNotFound", 404);

  const errors = validateDetails(details, pkg.licenceClass, today);
  if (Object.keys(errors).length > 0) {
    const error = new EnrolmentError("invalidDetails", 422);
    error.fields = errors;
    throw error;
  }

  // One open enrolment per learner: a second would double-book them and charge them twice.
  const open = await db.collection("enrolments").where("uid", "==", uid).where("status", "in", OPEN_STATUSES).limit(1).get();
  if (!open.empty) throw new EnrolmentError("alreadyEnrolled", 409);

  const enrolmentRef = db.collection("enrolments").doc();
  const { enrolment, payment } = startEnrolment({ enrolmentId: enrolmentRef.id, uid, school, pkg, addClass, details, now: serverNow, paid });
  const batch = db.batch();
  batch.set(enrolmentRef, enrolment);
  batch.set(db.collection("payments").doc(paymentId(enrolmentRef.id)), payment);
  batch.set(
    db.collection("users").doc(uid),
    { fullName: enrolment.learner.fullName, phone: enrolment.learner.phone, dateOfBirth: enrolment.learner.dateOfBirth, updatedAt: serverNow },
    { merge: true }
  );
  await batch.commit();
  return { id: enrolmentRef.id };
}
