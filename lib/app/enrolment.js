import { quote } from "./pricing.js";

// The enrolment lifecycle: every rule about an enrolment and its single payment lives here, shared by the enrol
// screens (to guide the learner), both apps' views and the server (which enforces the rules and is the only thing
// allowed to write an enrolment). The server code only applies what this module decides. Amounts are always
// recomputed from the stored package; whatever price a browser sends is ignored.

export const STATUS = {
  reserved: "reserved",
  active: "active",
  completed: "completed",
  cancelled: "cancelled",
  declined: "declined",
};
export const OPEN_STATUSES = [STATUS.reserved, STATUS.active];

// Statuses in which a learner holds a place at the school: they count as booked, and may review it. firestore.rules
// repeats this list for reviews (it can't import JS); a test keeps the two in step.
export const BOOKED_STATUSES = [STATUS.active, STATUS.completed];

export function isBooked(enrolment) {
  return Boolean(enrolment) && BOOKED_STATUSES.includes(enrolment.status);
}

// The learner pays the whole all-in price once, up front. Until online payments open, a reservation records the
// amount without charging it; when the school accepts, it becomes due (paid in the app once payments are live).
export const PAYMENT = {
  reserved: "reserved",
  due: "due",
  paid: "paid",
  cancelled: "cancelled",
  refunded: "refunded",
};

// Where the learner is in their journey. A new reservation waits for the school to accept it; after that the school
// confirms each milestone in the school portal. Milestones track progress only; they don't affect payment.
export const MILESTONES = [
  "awaitingSchool",
  "awaitingKpp01",
  "awaitingTheoryTest",
  "awaitingKpp02",
  "awaitingKpp03",
  "awaitingJpjTest",
  "licenceIssued",
];

// The milestone after `milestone`, or null at the end of the journey.
export function nextMilestone(milestone) {
  const index = MILESTONES.indexOf(milestone);
  return index >= 0 && index < MILESTONES.length - 1 ? MILESTONES[index + 1] : null;
}

// Each milestone's state for a journey checklist: "done", "current" or "upcoming". The first milestone (waiting for
// the school) is left out once the place is confirmed, since it's no longer a step the learner takes.
export function journey(enrolment) {
  const currentIndex = MILESTONES.indexOf(enrolment.milestone);
  const completed = enrolment.status === STATUS.completed;
  return MILESTONES.slice(1).map((milestone) => {
    const index = MILESTONES.indexOf(milestone);
    const state = completed || index < currentIndex ? "done" : index === currentIndex ? "current" : "upcoming";
    return { milestone, state };
  });
}

// Journey progress counts confirmed milestones, so it moves with the learner.
export function journeyProgress(milestone) {
  const index = Math.max(0, MILESTONES.indexOf(milestone));
  return Math.round((index / (MILESTONES.length - 1)) * 100);
}

// When a learner can take lessons; asked in "Find my match" and on enrolment.
export const SCHEDULE_CHOICES = ["weekdayMorning", "weekdayEvening", "weekend"];

// The lessons and tests a school can put in a learner's schedule.
export const LESSON_TYPES = ["KPP01", "KPP02", "KPP03", "QTI", "JPJ"];

export const MIN_AGE = { B2: 16, BFULL: 16, D: 17, DA: 17 };

export function ageOn(dateOfBirth, today) {
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  let age = today.getFullYear() - year;
  const beforeBirthday = today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day);
  if (beforeBirthday) age -= 1;
  return age;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{8,20}$/;

// Returns a map of field -> message key; empty when the details are acceptable.
export function validateDetails(details, licenceClass, today = new Date()) {
  const errors = {};
  const fullName = details.fullName?.trim() ?? "";
  if (fullName.length < 2 || fullName.length > 100) errors.fullName = "enrol.error.name";
  if (!PHONE_PATTERN.test(details.phone?.trim() ?? "")) errors.phone = "enrol.error.phone";

  const dob = details.dateOfBirth ?? "";
  if (!DATE_PATTERN.test(dob) || Number.isNaN(new Date(`${dob}T00:00:00`).getTime())) {
    errors.dateOfBirth = "enrol.error.dob";
  } else {
    const age = ageOn(dob, today);
    if (age > 100 || age < 0) errors.dateOfBirth = "enrol.error.dob";
    else if (age < MIN_AGE[licenceClass]) errors.dateOfBirth = "enrol.error.tooYoung";
  }

  const times = details.preferredTimes ?? [];
  if (!Array.isArray(times) || times.length === 0 || times.some((time) => !SCHEDULE_CHOICES.includes(time))) {
    errors.preferredTimes = "enrol.error.times";
  }
  if ((details.note ?? "").length > 500) errors.note = "enrol.error.note";
  if (details.acceptedRefundPolicy !== true) errors.acceptedRefundPolicy = "enrol.error.policy";
  return errors;
}

// An enrolment has exactly one payment, stored at top level (so the learner and the school can each list theirs
// under firestore.rules) with the enrolment's id.
export function paymentId(enrolmentId) {
  return enrolmentId;
}

// A new enrolment and its payment, decided together. `now` is a server timestamp sentinel or Date. `paid` means the
// full amount was paid (today only via the localhost test payment), which makes the learner enrolled straight away.
export function startEnrolment({ enrolmentId, uid, school, pkg, addClass, details, now, paid = false }) {
  const price = quote(pkg, { addClass });
  const paymentMode = paid ? "test" : school.paymentsLive ? "online" : "reservation";
  const enrolment = {
    uid,
    schoolId: school.id,
    schoolName: school.name,
    packageId: pkg.id,
    packageName: pkg.name,
    licenceClass: pkg.licenceClass,
    addClass: price.addClass,
    schoolPrice: price.schoolPrice,
    serviceFee: price.serviceFee,
    allInPrice: price.total,
    status: paid ? STATUS.active : STATUS.reserved,
    acceptedAt: paid ? now : null,
    milestone: paid ? "awaitingKpp01" : "awaitingSchool",
    paymentMode,
    learner: {
      fullName: details.fullName.trim(),
      phone: details.phone.trim(),
      dateOfBirth: details.dateOfBirth,
    },
    preferredTimes: details.preferredTimes,
    note: (details.note ?? "").trim(),
    acceptedRefundPolicyAt: now,
    createdAt: now,
    updatedAt: now,
  };
  const status = paid ? PAYMENT.paid : paymentMode === "online" ? PAYMENT.due : PAYMENT.reserved;
  const payment = {
    enrolmentId,
    uid,
    schoolId: school.id,
    amount: price.total,
    schoolAmount: price.schoolPrice,
    serviceFee: price.serviceFee,
    status,
    method: paid ? "test" : null,
    paidAt: paid ? now : null,
    createdAt: now,
  };
  return { enrolment, payment };
}

// A school action the enrolment's current state doesn't allow (e.g. accepting a student who is already active).
export class EnrolmentStateError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// What a school action does to an enrolment and its payment, as patches for the caller to write. Throws
// EnrolmentStateError when the action isn't allowed from the current state.
//   accept:  a reservation becomes an active student; the reserved payment becomes due.
//   decline: a reservation is declined; an unpaid payment is cancelled.
//   advance: confirms the current milestone; confirming the JPJ test completes the enrolment.
export function transition(enrolment, payment, action, now) {
  if (action === "accept" || action === "decline") {
    if (enrolment.status !== STATUS.reserved) throw new EnrolmentStateError("notPending");
    if (action === "accept") {
      return {
        enrolment: { status: STATUS.active, milestone: "awaitingKpp01", acceptedAt: now, updatedAt: now },
        payment: payment?.status === PAYMENT.reserved ? { status: PAYMENT.due } : null,
      };
    }
    return {
      enrolment: { status: STATUS.declined, declinedAt: now, updatedAt: now },
      payment: payment && payment.status !== PAYMENT.paid ? { status: PAYMENT.cancelled } : null,
    };
  }
  if (action === "advance") {
    if (enrolment.status !== STATUS.active) throw new EnrolmentStateError("notActive");
    const next = nextMilestone(enrolment.milestone);
    if (!next) throw new EnrolmentStateError("alreadyComplete");
    const patch = { milestone: next, updatedAt: now };
    if (next === "licenceIssued") Object.assign(patch, { status: STATUS.completed, completedAt: now });
    return { enrolment: patch, payment: null };
  }
  throw new EnrolmentStateError("unknownAction");
}
