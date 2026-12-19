import { readFileSync } from "fs";
import { join } from "path";
import { BOOKED_STATUSES, EnrolmentStateError, isBooked, journey, startEnrolment, transition } from "../enrolment";
import { findSchool } from "../schools";

const details = { fullName: " Aiman Hakim ", phone: "012-345 6789", dateOfBirth: "2008-03-14", preferredTimes: ["weekend"], note: "" };
const start = (overrides = {}) =>
  startEnrolment({ enrolmentId: "e1", uid: "u1", school: findSchool("shah-bandar"), pkg: findSchool("shah-bandar").packages[0], details, now: "NOW", ...overrides });

test("a new enrolment is one reserved payment of the full all-in price", () => {
  const { enrolment, payment } = start();
  expect(enrolment).toMatchObject({ status: "reserved", milestone: "awaitingSchool", paymentMode: "reservation" });
  expect(enrolment.learner.fullName).toBe("Aiman Hakim");
  expect(payment).toMatchObject({
    enrolmentId: "e1",
    amount: enrolment.allInPrice,
    schoolAmount: enrolment.schoolPrice,
    serviceFee: enrolment.serviceFee,
    status: "reserved",
    paidAt: null,
  });
  expect(payment.schoolAmount + payment.serviceFee).toBe(payment.amount);
});

test("a paid enrolment starts active, and a live school's payment starts due", () => {
  expect(start({ paid: true })).toMatchObject({
    enrolment: { status: "active", milestone: "awaitingKpp01", paymentMode: "test" },
    payment: { status: "paid", method: "test", paidAt: "NOW" },
  });
  const live = { ...findSchool("shah-bandar"), paymentsLive: true };
  expect(start({ school: live }).payment.status).toBe("due");
});

test("accepting makes the learner active and the reserved payment due", () => {
  const { enrolment, payment } = start();
  expect(transition(enrolment, payment, "accept", "T")).toEqual({
    enrolment: { status: "active", milestone: "awaitingKpp01", acceptedAt: "T", updatedAt: "T" },
    payment: { status: "due" },
  });
  // A payment that's already due or paid is left alone.
  expect(transition(enrolment, { status: "paid" }, "accept", "T").payment).toBeNull();
});

test("declining cancels an unpaid payment but never a paid one", () => {
  const { enrolment } = start();
  expect(transition(enrolment, { status: "reserved" }, "decline", "T")).toEqual({
    enrolment: { status: "declined", declinedAt: "T", updatedAt: "T" },
    payment: { status: "cancelled" },
  });
  expect(transition(enrolment, { status: "paid" }, "decline", "T").payment).toBeNull();
});

test("milestones only track progress; confirming the JPJ test completes the enrolment", () => {
  const active = { status: "active", milestone: "awaitingTheoryTest" };
  expect(transition(active, { status: "paid" }, "advance", "T")).toEqual({
    enrolment: { milestone: "awaitingKpp02", updatedAt: "T" },
    payment: null,
  });
  expect(transition({ status: "active", milestone: "awaitingJpjTest" }, null, "advance", "T").enrolment).toEqual({
    milestone: "licenceIssued",
    status: "completed",
    completedAt: "T",
    updatedAt: "T",
  });
});

test("actions the current state doesn't allow are refused with a code", () => {
  const refused = (enrolment, action) => {
    try {
      transition(enrolment, null, action, "T");
    } catch (error) {
      expect(error).toBeInstanceOf(EnrolmentStateError);
      return error.code;
    }
    return null;
  };
  expect(refused({ status: "active", milestone: "awaitingKpp01" }, "accept")).toBe("notPending");
  expect(refused({ status: "reserved", milestone: "awaitingSchool" }, "advance")).toBe("notActive");
  expect(refused({ status: "completed", milestone: "licenceIssued" }, "advance")).toBe("notActive");
  expect(refused({ status: "active", milestone: "licenceIssued" }, "advance")).toBe("alreadyComplete");
  expect(refused({ status: "reserved" }, "refund")).toBe("unknownAction");
});

test("the journey checklist marks done, current and upcoming milestones", () => {
  const steps = journey({ status: "active", milestone: "awaitingKpp02" });
  expect(steps.map((step) => step.state)).toEqual(["done", "done", "current", "upcoming", "upcoming", "upcoming"]);
  expect(journey({ status: "completed", milestone: "licenceIssued" }).every((step) => step.state === "done")).toBe(true);
});

test("booked means active or completed, and firestore.rules uses the same list for reviews", () => {
  expect(isBooked({ status: "active" })).toBe(true);
  expect(isBooked({ status: "reserved" })).toBe(false);
  expect(isBooked(null)).toBe(false);
  const rules = readFileSync(join(__dirname, "../../../firestore.rules"), "utf8");
  expect(rules).toContain(`.data.status in [${BOOKED_STATUSES.map((status) => `"${status}"`).join(", ")}]`);
});
