import { EnrolmentError, createEnrolment } from "../createEnrolment";
import { ageOn, validateDetails } from "../enrolment";
import { findSchool } from "../schools";

// Just enough of the Firestore Admin API for createEnrolment.
function fakeDb({ schools = [], enrolments = [] } = {}) {
  const writes = [];
  let nextId = 1;
  const docRef = (path) => ({
    path,
    id: path.split("/").pop(),
    get: async () => {
      const [collection, id] = path.split("/");
      const school = collection === "schools" ? schools.find((s) => s.id === id) : null;
      return { exists: Boolean(school), id, data: () => school && (({ id: _id, ...rest }) => rest)(school) };
    },
    collection: (name) => collectionRef(`${path}/${name}`),
  });
  const collectionRef = (path) => ({
    doc: (id) => docRef(`${path}/${id ?? `generated-${nextId++}`}`),
    where: (field, op, value) => {
      const filters = [[field, op, value]];
      const query = {
        where: (f, o, v) => (filters.push([f, o, v]), query),
        limit: () => query,
        get: async () => {
          const matches = enrolments.filter((e) =>
            filters.every(([f, o, v]) => (o === "in" ? v.includes(e[f]) : e[f] === v))
          );
          return { empty: matches.length === 0 };
        },
      };
      return query;
    },
  });
  return {
    writes,
    collection: collectionRef,
    batch: () => ({
      set: (ref, data, options) => writes.push({ path: ref.path, data, options }),
      commit: async () => {},
    }),
  };
}

const TODAY = new Date(2026, 9, 6);
const details = {
  fullName: "Aiman Hakim",
  phone: "012-345 6789",
  dateOfBirth: "2008-03-14",
  preferredTimes: ["weekend"],
  note: "",
  acceptedRefundPolicy: true,
};

test("age counts whole years and respects the birthday", () => {
  expect(ageOn("2009-10-06", TODAY)).toBe(17);
  expect(ageOn("2009-10-07", TODAY)).toBe(16);
});

test("details are checked, including the minimum age for the licence", () => {
  expect(validateDetails(details, "D", TODAY)).toEqual({});
  expect(validateDetails({ ...details, dateOfBirth: "2010-01-01" }, "D", TODAY)).toEqual({ dateOfBirth: "enrol.error.tooYoung" });
  expect(validateDetails({ ...details, dateOfBirth: "2010-01-01" }, "B2", TODAY)).toEqual({});
  expect(validateDetails({ ...details, preferredTimes: [], acceptedRefundPolicy: false, phone: "x" }, "D", TODAY)).toEqual({
    phone: "enrol.error.phone",
    preferredTimes: "enrol.error.times",
    acceptedRefundPolicy: "enrol.error.policy",
  });
});

test("creates a reserved enrolment with one full payment, priced on the server, ignoring any price the browser sends", async () => {
  const db = fakeDb({ schools: [findSchool("shah-bandar")] });
  const result = await createEnrolment({
    db,
    serverNow: "NOW",
    uid: "u1",
    today: TODAY,
    body: { schoolId: "shah-bandar", packageId: "d", addClass: true, details, allInPrice: 1 },
  });

  expect(result.id).toBe("generated-1");
  const enrolment = db.writes.find((w) => w.path === "enrolments/generated-1").data;
  expect(enrolment).toMatchObject({
    uid: "u1",
    schoolId: "shah-bandar",
    packageId: "d",
    addClass: true,
    schoolPrice: 165000,
    serviceFee: 15000,
    allInPrice: 180000,
    status: "reserved",
    milestone: "awaitingSchool",
    paymentMode: "reservation",
  });
  expect(enrolment).not.toHaveProperty("stageAmounts");
  expect(db.writes.filter((w) => w.path.startsWith("payments/")).map((w) => w.path)).toEqual(["payments/generated-1"]);
  expect(db.writes.find((w) => w.path === "payments/generated-1").data).toMatchObject({
    enrolmentId: "generated-1",
    uid: "u1",
    schoolId: "shah-bandar",
    amount: 180000,
    schoolAmount: 165000,
    serviceFee: 15000,
    status: "reserved",
  });
  expect(db.writes.find((w) => w.path === "users/u1").data).toMatchObject({ fullName: "Aiman Hakim", phone: "012-345 6789" });
});

test("refuses a second open enrolment, unknown packages and invalid details", async () => {
  const school = findSchool("shah-bandar");
  const body = { schoolId: "shah-bandar", packageId: "d", details };

  await expect(
    createEnrolment({ db: fakeDb({ schools: [school], enrolments: [{ uid: "u1", status: "reserved" }] }), serverNow: 0, uid: "u1", body, today: TODAY })
  ).rejects.toMatchObject({ code: "alreadyEnrolled", status: 409 });

  await expect(
    createEnrolment({ db: fakeDb({ schools: [school] }), serverNow: 0, uid: "u1", body: { ...body, packageId: "vip" }, today: TODAY })
  ).rejects.toMatchObject({ code: "packageNotFound" });

  const invalid = createEnrolment({
    db: fakeDb({ schools: [school] }),
    serverNow: 0,
    uid: "u1",
    body: { ...body, details: { ...details, acceptedRefundPolicy: false } },
    today: TODAY,
  });
  await expect(invalid).rejects.toBeInstanceOf(EnrolmentError);
  await expect(invalid).rejects.toMatchObject({ code: "invalidDetails", fields: { acceptedRefundPolicy: "enrol.error.policy" } });
});

test("a test payment enrols the learner, but only when the server allows test payments", async () => {
  const body = { schoolId: "shah-bandar", packageId: "d", details, testPayment: true };

  const allowed = fakeDb({ schools: [findSchool("shah-bandar")] });
  await createEnrolment({ db: allowed, serverNow: "NOW", uid: "u1", body, today: TODAY, testPayments: true });
  expect(allowed.writes.find((w) => w.path === "enrolments/generated-1").data).toMatchObject({
    status: "active",
    milestone: "awaitingKpp01",
    paymentMode: "test",
  });
  expect(allowed.writes.find((w) => w.path === "payments/generated-1").data).toMatchObject({
    status: "paid",
    method: "test",
    paidAt: "NOW",
  });

  const refused = fakeDb({ schools: [findSchool("shah-bandar")] });
  await createEnrolment({ db: refused, serverNow: "NOW", uid: "u1", body, today: TODAY, testPayments: false });
  expect(refused.writes.find((w) => w.path === "enrolments/generated-1").data).toMatchObject({ status: "reserved" });
});
