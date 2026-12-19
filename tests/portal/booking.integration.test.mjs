import test, { before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { doc, getDoc, setDoc, collection, query, where, getDocs } from "firebase/firestore";
import { requestBooking, decideBooking, listBookings } from "../../lib/server/commands/booking.js";
import { bookingPayload, seedBookingLearner, seedBookings, staffActor } from "./fixtures/booking.mjs";

const projectId = process.env.FIREBASE_PROJECT_ID;
assert.ok(projectId?.startsWith("demo-") && process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080");
let env, app, db;
const learner = { uid: "learner", emailVerified: true };
const key = "booking-request-key-0001";
const create = (extra = {}) => requestBooking({ db, actor: learner, payload: bookingPayload, idempotencyKey: key, ...extra });
const decision = (result, action = "accept", extra = {}) => decideBooking({ db, actor: staffActor(),
  payload: { bookingId: result.bookingId, action, revision: 1, ...(action === "decline" ? { reasonCode: "capacity_unavailable" } : {}) },
  idempotencyKey: `decision-key-${action}-0001`, ...extra });
const staffDb = (uid = "admin", schoolId = "alpha", role = "schoolAdmin") => env.authenticatedContext(uid,
  { schoolId, schoolRole: role, portalVersion: 1 }).firestore();
before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { host: "127.0.0.1", port: 8080, rules: readFileSync("firestore.rules", "utf8") } });
  app = initializeApp({ projectId }, "booking-tests"); db = getFirestore(app);
});
beforeEach(async () => { await env.clearFirestore(); await seedBookings(db); await seedBookingLearner(db, learner.uid); });
after(async () => { await env.clearFirestore(); await env.cleanup(); await db.terminate(); await deleteApp(app); });

test("website booking writes one immutable quote, event and outbox; office inbox sees it", async () => {
  const result = await create();
  const inbox = await listBookings({ db, actor: staffActor() });
  assert.equal(inbox.bookings.length, 1);
  assert.equal(inbox.bookings[0].id, result.bookingId);
  assert.equal(inbox.bookings[0].snapshot.totalSen, 378000);
  assert.equal(inbox.bookings[0].snapshot.serviceFeeSen, 0);
  await db.doc("schools/alpha/packageVersions/da-v1").update({ baseSen: 400000 });
  assert.deepEqual(await create(), result);
  assert.equal((await db.collection("outbox").get()).size, 1);
  assert.equal((await db.collection("bookingEvents").get()).size, 1);
  assert.equal((await db.doc(`bookings/${result.bookingId}`).get()).data().source, "driveje_website");
});
test("concurrent retries and different submissions create only one booking", async () => {
  const results = await Promise.all([create(), create()]);
  assert.equal(results[0].bookingId, results[1].bookingId);
  await assert.rejects(create({ idempotencyKey: "another-request-key-0002" }), { code: "alreadyEnrolled" });
  await assert.rejects(create({ payload: { ...bookingPayload, contact: { ...bookingPayload.contact, fullName: "Changed" } } }), { code: "idempotencyConflict" });
  assert.equal((await db.collection("bookings").get()).size, 1);
});
test("two independent concurrent keys serialize on learner guard", async () => {
  const results = await Promise.allSettled([create(), create({ idempotencyKey: "another-request-key-0002" })]);
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(results.find(result => result.status === "rejected").reason.code, "alreadyEnrolled");
});
test("acceptance is idempotent, opens registration without allocating payment", async () => {
  const result = await create();
  const accepted = await decision(result);
  assert.deepEqual(await decision(result), accepted);
  const stage = (await db.doc(`enrolments/${result.enrolmentId}/stageBalances/registration`).get()).data();
  assert.equal(stage, undefined);
  assert.equal((await db.doc(`enrolments/${result.enrolmentId}`).get()).data().status, "awaitingRegistration");
});
test("accept/decline race has one winner and no partial history", async () => {
  const result = await create();
  const responses = await Promise.allSettled([decision(result), decision(result, "decline")]);
  assert.equal(responses.filter(item => item.status === "fulfilled").length, 1);
  assert.equal((await db.collection("bookingEvents").get()).size, 2);
});
test("decline requires a fixed reason and releases active guard", async () => {
  const result = await create();
  await assert.rejects(decision(result, "decline", { payload: { bookingId: result.bookingId, action: "decline", revision: 1, reasonCode: "anything" } }), { code: "reasonRequired" });
  await decision(result, "decline");
  assert.equal((await db.doc("activeBookings/learner").get()).exists, false);
  assert.equal((await db.doc(`bookings/${result.bookingId}`).get()).data().declineReasonCode, "capacity_unavailable");
  await create({ idempotencyKey: "new-after-decline-0002" });
});
test("other school, instructor, signed-out and deactivated staff cannot act", async () => {
  const result = await create();
  assert.equal((await listBookings({ db, actor: staffActor("other", "beta") })).bookings.length, 0);
  await assert.rejects(decision(result, "accept", { actor: staffActor("other", "beta") }), { code: "notFound" });
  await assert.rejects(decision(result, "accept", { actor: staffActor("teacher", "alpha", "instructor") }), { code: "schoolAdminRequired" });
  await assert.rejects(listBookings({ db, actor: null }), { code: "signInRequired" });
  await db.doc("portalMemberships/admin").update({ active: false });
  await assert.rejects(decision(result), { code: "notSchoolStaff" });
});
test("unsigned, unverified, tampered and unconfirmed package requests fail", async () => {
  await assert.rejects(create({ actor: null }), { code: "signInRequired" });
  await assert.rejects(create({ actor: { uid: "learner", emailVerified: false } }), { code: "verifiedEmailRequired" });
  await assert.rejects(create({ payload: { ...bookingPayload, testPayment: true } }), { code: "invalidRequest" });
  await assert.rejects(create({ payload: { ...bookingPayload, consentVersion: "old" } }), { code: "packageChanged" });
  await db.doc("schools/alpha/packageVersions/da-v1").update({ stages: "TO_CONFIRM" });
  await assert.rejects(create(), { code: "packageUnavailable" });
  assert.equal((await db.collection("bookings").get()).size, 0);
});
test("phone verification is required when the booking flag is enabled", async () => {
  const previous = process.env.AUTH_REQUIRE_PHONE;
  process.env.AUTH_REQUIRE_PHONE = "true";
  try {
    await assert.rejects(create(), { code: "phoneUnverified", status: 409 });
    await db.doc("learnerProfiles/learner").update({ phoneVerifiedAt: new Date() });
    assert.equal((await create()).status, "requested");
  } finally {
    if (previous === undefined) delete process.env.AUTH_REQUIRE_PHONE;
    else process.env.AUTH_REQUIRE_PHONE = previous;
  }
});
test("rules restrict direct reads/writes and preserve learner profile/progress", async () => {
  const result = await create();
  await assertSucceeds(getDoc(doc(staffDb(), "bookings", result.bookingId)));
  await assertFails(getDoc(doc(staffDb("other", "beta"), "bookings", result.bookingId)));
  await assertFails(getDoc(doc(staffDb("teacher", "alpha", "instructor"), "bookings", result.bookingId)));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "bookings", result.bookingId)));
  const own = env.authenticatedContext("learner").firestore();
  await assertSucceeds(getDoc(doc(own, "bookings", result.bookingId)));
  await assertSucceeds(setDoc(doc(own, "users/learner"), { fullName: "Local learner" }));
  await assertSucceeds(setDoc(doc(own, "users/learner/learnProgress/a"), { score: 1 }));
  for (const path of ["bookings/fake", "outbox/fake", "commandReceipts/fake", "activeBookings/learner", "learners/fake/restricted/identity"]) {
    await assertFails(setDoc(doc(staffDb(), path), { schoolId: "alpha" }));
  }
  await assertFails(getDocs(query(collection(staffDb("other", "beta"), "bookings"), where("schoolId", "==", "alpha"))));
  await db.doc("portalMemberships/admin").update({ active: false });
  await assertFails(getDoc(doc(staffDb(), "bookings", result.bookingId)));
});
test("legacy active enrolment blocks a new v2 booking without migration", async () => {
  await db.doc("enrolments/old").set({ uid: "learner", schoolId: "alpha", status: "active" });
  await assert.rejects(create(), { code: "alreadyEnrolled" });
  assert.equal((await db.collection("bookings").get()).size, 0);
});
