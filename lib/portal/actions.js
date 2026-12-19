import { EnrolmentStateError, LESSON_TYPES, STATUS, paymentId, transition } from "../app/enrolment";

// What school staff can do in the portal. Every action runs on the server with Admin access and first checks that the
// enrolment belongs to the staff member's school (their `schoolId` claim), so a school can never touch another's
// students. Takes the database and server-timestamp sentinel as arguments so it can be tested without Firebase.

export class PortalError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

async function loadOwnEnrolment(db, schoolId, enrolmentId) {
  if (typeof enrolmentId !== "string" || !enrolmentId) throw new PortalError("invalidRequest", 400);
  const ref = db.collection("enrolments").doc(enrolmentId);
  const snapshot = await ref.get();
  // Another school's enrolment is reported as missing, not forbidden, so ids can't be probed.
  if (!snapshot.exists || snapshot.data().schoolId !== schoolId) throw new PortalError("notFound", 404);
  return { ref, enrolment: snapshot.data() };
}

function paymentRef(db, enrolmentId) {
  return db.collection("payments").doc(paymentId(enrolmentId));
}

// Applies a school action (accept, decline, advance) decided by the enrolment lifecycle: this only loads the
// enrolment and its payment, and writes the patches the lifecycle returns.
export async function applySchoolAction({ db, schoolId, enrolmentId, action, now }) {
  const { ref, enrolment } = await loadOwnEnrolment(db, schoolId, enrolmentId);
  const paymentSnap = await paymentRef(db, enrolmentId).get();
  const payment = paymentSnap.exists ? paymentSnap.data() : null;
  let change;
  try {
    change = transition(enrolment, payment, action, now);
  } catch (error) {
    if (error instanceof EnrolmentStateError) throw new PortalError(error.code, error.code === "unknownAction" ? 400 : 409);
    throw error;
  }
  const batch = db.batch();
  batch.update(ref, change.enrolment);
  if (change.payment) batch.update(paymentRef(db, enrolmentId), change.payment);
  await batch.commit();
  const updated = { ...enrolment, ...change.enrolment };
  return { status: updated.status, milestone: updated.milestone };
}

function validateLesson(input) {
  const errors = {};
  if (!LESSON_TYPES.includes(input?.type)) errors.type = "portal.error.lessonType";
  const startsAt = new Date(input?.startsAt);
  if (!input?.startsAt || Number.isNaN(startsAt.getTime())) errors.startsAt = "portal.error.lessonTime";
  const duration = Number(input?.durationMin);
  if (!Number.isInteger(duration) || duration < 30 || duration > 480) errors.durationMin = "portal.error.lessonDuration";
  if ((input?.instructor ?? "").length > 60) errors.instructor = "portal.error.tooLong";
  if ((input?.note ?? "").length > 200) errors.note = "portal.error.tooLong";
  return { errors, startsAt, duration };
}

// Lessons are top-level so both the school's schedule and the learner's My schedule can list them.
export async function addLesson({ db, schoolId, input, now }) {
  const { errors, startsAt, duration } = validateLesson(input);
  if (Object.keys(errors).length) {
    const error = new PortalError("invalidLesson", 422);
    error.fields = errors;
    throw error;
  }
  const { enrolment } = await loadOwnEnrolment(db, schoolId, input.enrolmentId);
  if (enrolment.status !== STATUS.active) throw new PortalError("notActive", 409);

  const ref = db.collection("lessons").doc();
  await ref.set({
    schoolId,
    enrolmentId: input.enrolmentId,
    uid: enrolment.uid,
    learnerName: enrolment.learner.fullName,
    licenceClass: enrolment.licenceClass,
    type: input.type,
    startsAt,
    durationMin: duration,
    instructor: (input.instructor ?? "").trim(),
    note: (input.note ?? "").trim(),
    status: "scheduled",
    createdAt: now,
  });
  return { id: ref.id };
}

export async function cancelLesson({ db, schoolId, lessonId, now }) {
  if (typeof lessonId !== "string" || !lessonId) throw new PortalError("invalidRequest", 400);
  const ref = db.collection("lessons").doc(lessonId);
  const snapshot = await ref.get();
  if (!snapshot.exists || snapshot.data().schoolId !== schoolId) throw new PortalError("notFound", 404);
  await ref.update({ status: "cancelled", cancelledAt: now });
  return { status: "cancelled" };
}
