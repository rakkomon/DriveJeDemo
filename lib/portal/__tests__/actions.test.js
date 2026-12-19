import { addLesson, applySchoolAction, cancelLesson } from "../actions";

// In-memory stand-in for the Firestore Admin API, enough for the portal actions.
function fakeDb(seed = {}) {
  const store = new Map(Object.entries(seed));
  let nextId = 1;
  const ref = (path) => ({
    path,
    id: path.split("/").pop(),
    get: async () => ({ exists: store.has(path), data: () => store.get(path) }),
    set: async (data) => store.set(path, data),
    update: async (data) => store.set(path, { ...store.get(path), ...data }),
  });
  return {
    store,
    collection: (name) => ({ doc: (id) => ref(`${name}/${id ?? `new-${nextId++}`}`) }),
    batch: () => {
      const ops = [];
      return {
        set: (r, data) => ops.push(() => store.set(r.path, data)),
        update: (r, data) => ops.push(() => store.set(r.path, { ...store.get(r.path), ...data })),
        commit: async () => ops.forEach((op) => op()),
      };
    },
  };
}

const enrolment = (overrides = {}) => ({
  uid: "learner-1",
  schoolId: "ikmas",
  status: "reserved",
  milestone: "awaitingSchool",
  learner: { fullName: "Aiman Hakim" },
  licenceClass: "D",
  ...overrides,
});

// The rules themselves are tested in lib/app/__tests__/enrolmentLifecycle.test.js; these check the actions apply them.
const act = (db, action, overrides = {}) => applySchoolAction({ db, schoolId: "ikmas", enrolmentId: "e1", action, now: "NOW", ...overrides });

test("accepting writes the lifecycle's changes to the enrolment and its one payment", async () => {
  const db = fakeDb({ "enrolments/e1": enrolment(), "payments/e1": { status: "reserved", amount: 341000 } });
  const result = await act(db, "accept");
  expect(result).toEqual({ status: "active", milestone: "awaitingKpp01" });
  expect(db.store.get("enrolments/e1")).toMatchObject({ status: "active", milestone: "awaitingKpp01", acceptedAt: "NOW" });
  expect(db.store.get("payments/e1")).toEqual({ status: "due", amount: 341000 });
});

test("a school can't act on another school's student, and a disallowed action is a 409", async () => {
  const db = fakeDb({ "enrolments/e1": enrolment(), "enrolments/e2": enrolment({ status: "active" }) });
  await expect(act(db, "accept", { schoolId: "pmkk" })).rejects.toMatchObject({ code: "notFound", status: 404 });
  await expect(act(db, "decline", { enrolmentId: "e2" })).rejects.toMatchObject({ code: "notPending", status: 409 });
  await expect(act(db, "sell")).rejects.toMatchObject({ code: "unknownAction", status: 400 });
});

test("confirming milestones writes no payments; the JPJ test completes the enrolment", async () => {
  const db = fakeDb({ "enrolments/e1": enrolment({ status: "active", milestone: "awaitingTheoryTest" }) });
  expect(await act(db, "advance")).toEqual({ status: "active", milestone: "awaitingKpp02" });
  expect([...db.store.keys()].some((key) => key.startsWith("payments/"))).toBe(false);

  const done = fakeDb({ "enrolments/e1": enrolment({ status: "active", milestone: "awaitingJpjTest" }) });
  expect((await act(done, "advance")).status).toBe("completed");
  expect(done.store.get("enrolments/e1")).toMatchObject({ status: "completed", milestone: "licenceIssued", completedAt: "NOW" });
});

test("lessons are validated, attached to an active student of this school, and can be cancelled", async () => {
  const db = fakeDb({ "enrolments/e1": enrolment({ status: "active", milestone: "awaitingKpp02" }) });
  await expect(addLesson({ db, schoolId: "ikmas", now: 0, input: { enrolmentId: "e1", type: "KPP99", startsAt: "x", durationMin: 5 } })).rejects.toMatchObject({
    code: "invalidLesson",
    fields: { type: "portal.error.lessonType", startsAt: "portal.error.lessonTime", durationMin: "portal.error.lessonDuration" },
  });

  const { id } = await addLesson({
    db,
    schoolId: "ikmas",
    now: "NOW",
    input: { enrolmentId: "e1", type: "KPP02", startsAt: "2026-10-10T08:15:00+08:00", durationMin: 240, instructor: "En. Rahim" },
  });
  expect(db.store.get(`lessons/${id}`)).toMatchObject({
    schoolId: "ikmas",
    uid: "learner-1",
    learnerName: "Aiman Hakim",
    type: "KPP02",
    durationMin: 240,
    instructor: "En. Rahim",
    status: "scheduled",
  });
  expect(db.store.get(`lessons/${id}`).startsAt.toISOString()).toBe("2026-10-10T00:15:00.000Z");

  await expect(cancelLesson({ db, schoolId: "pmkk", lessonId: id, now: 0 })).rejects.toMatchObject({ code: "notFound" });
  await cancelLesson({ db, schoolId: "ikmas", lessonId: id, now: "NOW" });
  expect(db.store.get(`lessons/${id}`).status).toBe("cancelled");
});
