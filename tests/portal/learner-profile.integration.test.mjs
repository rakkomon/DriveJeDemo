import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { bookingPayload } from "./fixtures/booking.mjs";

const projectId = process.env.FIREBASE_PROJECT_ID;
const emulator = "http://127.0.0.1:9099";
const profileRoute = "/api/learner/profile";
const details = { fullName: "Nur Aisyah binti Abdullah", phone: "012-345 6789" };

export function registerLearnerProfileTests({ website, portal, api, tokens, services }) {
  assert.ok(projectId?.startsWith("demo-") && process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9099");
  const account = async (method, body) => {
    const response = await fetch(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:${method}?key=demo-api-key`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    assert.equal(response.status, 200, method);
    return response.json();
  };
  const emailLink = async email => {
    await account("sendOobCode", { email, requestType: "EMAIL_SIGNIN", continueUrl: website + "/app/sign-in/finish", canHandleCodeInApp: true });
    const { oobCodes } = await (await fetch(`${emulator}/emulator/v1/projects/${projectId}/oobCodes`)).json();
    const code = oobCodes.filter(entry => entry.email === email && entry.requestType === "EMAIL_SIGNIN").at(-1);
    assert.ok(code);
    return account("signInWithEmailLink", { email, oobCode: code.oobCode });
  };
  const google = async () => account("signInWithIdp", { requestUri: website, returnSecureToken: true,
    postBody: new URLSearchParams({ providerId: "google.com", id_token: JSON.stringify({
      sub: randomUUID(), email: `${randomUUID()}@example.invalid`, email_verified: true, name: "Google Learner",
    }) }).toString() });
  const remember = user => {
    tokens[user.localId] = user.idToken;
    return user.localId;
  };
  const freshLearner = async () => remember(await emailLink(`${randomUUID()}@example.invalid`));
  const read = uid => api(website, profileRoute, uid);
  const save = async (uid, overrides = {}, key = randomUUID()) => {
    const { consentVersion } = await (await read(uid)).json();
    return api(website, profileRoute, uid, { ...details, consentVersion, ...overrides }, key);
  };
  const book = uid => api(website, "/api/enrolments", uid, bookingPayload, randomUUID());

  test("STU-01 email link creates a learner who can save and read a server profile", async () => {
    const uid = await freshLearner();
    assert.equal((await (await read(uid)).json()).profile, null);
    const key = randomUUID();
    assert.equal((await save(uid, {}, key)).status, 200);
    assert.equal((await save(uid, {}, key)).status, 200);
    const { profile, consentVersion } = await (await read(uid)).json();
    assert.equal(profile.fullName, details.fullName);
    assert.equal(profile.phoneE164, "+60123456789");
    assert.equal(profile.complete, true);
    assert.equal(profile.phoneVerifiedAt, null);
    assert.equal(profile.consent.version, consentVersion);
    const audit = await services().db.collection("auditLog").where("actorUid", "==", uid).get();
    assert.equal(audit.size, 1);
    assert.equal(audit.docs[0].data().phone, "***89");
    assert.equal(audit.docs[0].data().fullName, "***");
  });

  for (const [name, input, fields] of [
    ["A2 invalid phone", { phone: "+65 12345678" }, { phone: "phoneInvalid" }],
    ["A2 015 phone", { phone: "015-123 4567" }, { phone: "phoneNotMobile" }],
    ["A3 invalid name", { fullName: "a" }, { fullName: "nameInvalid" }],
    ["A4 no consent", { consentVersion: null }, { consent: "consentRequired" }],
    ["all invalid fields", { fullName: "a", phone: "!", consentVersion: "old" },
      { fullName: "nameInvalid", phone: "phoneInvalid", consent: "consentRequired" }],
  ]) {
    test(`STU-01 ${name}`, async () => {
      const uid = await freshLearner();
      const response = await save(uid, input);
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { code: "invalidProfile", fields });
      assert.equal((await (await read(uid)).json()).profile, null);
    });
  }

  test("STU-01 A7 a second email link resolves to the existing account and profile", async () => {
    const email = `${randomUUID()}@example.invalid`;
    const uid = remember(await emailLink(email));
    assert.equal((await save(uid)).status, 200);
    assert.equal(remember(await emailLink(email)), uid);
    assert.equal((await (await read(uid)).json()).profile.fullName, details.fullName);
    assert.equal((await services().auth.getUserByEmail(email)).uid, uid);
  });

  test("STU-01 A8 a verified email without a profile cannot book", async () => {
    const response = await book(await freshLearner());
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { error: "profileIncomplete" });
  });

  test("STU-01 A9 the twenty-first save attempt returns 429 with Retry-After", async () => {
    const uid = await freshLearner();
    const { consentVersion } = await (await read(uid)).json();
    const request = () => api(website, profileRoute, uid, { ...details, consentVersion }, randomUUID());
    for (let count = 0; count < 20; count += 1) assert.equal((await request()).status, 200);
    const response = await request();
    assert.equal(response.status, 429);
    const body = await response.json();
    assert.equal(body.code, "rateLimited");
    assert.equal(response.headers.get("retry-after"), String(body.retryAfterSeconds));
    assert.ok(body.retryAfterSeconds > 0 && body.retryAfterSeconds <= 3600);
  });

  test("STU-01 A10 Google provider tokens can save the profile", async () => {
    const uid = remember(await google());
    assert.equal((await save(uid)).status, 200);
  });

  test("booking uses validated contact despite tampered users and request contact", async () => {
    const uid = await freshLearner();
    assert.equal((await save(uid)).status, 200);
    const { db } = services();
    await db.doc(`users/${uid}`).set({ name: "Tampered Name", fullName: "Tampered Name", phone: "99999" });
    const response = await book(uid);
    assert.equal(response.status, 201);
    const { bookingId, enrolmentId } = await response.json();
    const expected = { fullName: details.fullName, phone: "+60123456789" };
    assert.deepEqual((await db.doc(`bookings/${bookingId}`).get()).data().contact, expected);
    assert.deepEqual((await db.doc(`enrolments/${enrolmentId}`).get()).data().learner, expected);
    const record = (await db.doc(`learners/${enrolmentId}`).get()).data();
    assert.deepEqual({ fullName: record.fullName, phone: record.phone }, expected);
  });

  test("STU-02 a valid token with an unverified email cannot read or save", async () => {
    const uid = remember(await account("signUp", { email: `${randomUUID()}@example.invalid`,
      password: "Emulator-only-42", returnSecureToken: true }));
    for (const response of [await read(uid), await api(website, profileRoute, uid, details, randomUUID())]) {
      assert.equal(response.status, 403);
      assert.deepEqual(await response.json(), { error: "verifiedEmailRequired" });
    }
  });

  test("STU-02 a learner token cannot open a staff session", async () => {
    const response = await api(portal, "/api/portal/session", await freshLearner());
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "notSchoolStaff" });
  });

  test("profile rules allow only own reads and preserve users self-writes", async () => {
    const uid = await freshLearner();
    assert.equal((await save(uid)).status, 200);
    const env = await initializeTestEnvironment({ projectId, firestore: { host: "127.0.0.1", port: 8080 } });
    try {
      const own = env.authenticatedContext(uid).firestore();
      const other = env.authenticatedContext("other-learner").firestore();
      const guest = env.unauthenticatedContext().firestore();
      const path = `learnerProfiles/${uid}`;
      assert.equal((await assertSucceeds(getDoc(doc(own, path)))).exists(), true);
      await assertFails(getDoc(doc(other, path)));
      await assertFails(getDoc(doc(guest, path)));
      await assertFails(setDoc(doc(own, path), { complete: false }));
      for (const restricted of ["phoneIndex/+60123456789", "rateLimits/private"]) {
        await assertFails(getDoc(doc(own, restricted)));
        await assertFails(setDoc(doc(own, restricted), { uid }));
      }
      await assertSucceeds(setDoc(doc(own, `users/${uid}`), { name: "Editable Name" }));
    } finally {
      await env.cleanup();
    }
  });
}
