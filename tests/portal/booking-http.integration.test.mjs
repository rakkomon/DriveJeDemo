import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { bookingPayload, seedBookings } from "./fixtures/booking.mjs";
import { registerLearnerProfileTests } from "./learner-profile.integration.test.mjs";

assert.ok(process.env.FIREBASE_PROJECT_ID?.startsWith("demo-") &&
  process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080" && process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9099");
const processes = [], tokens = {};
let app, db, auth;
const website = "http://127.0.0.1:4280", portal = "http://127.0.0.1:4281";
const startupTimeout = Number(process.env.PORTAL_HTTP_STARTUP_TIMEOUT_MS || 240000);
assert.ok(Number.isFinite(startupTimeout) && startupTimeout >= 1000 && startupTimeout <= 900000);
async function start(mode, port, retry = true) {
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, APP_MODE: mode, PORTAL_ORIGIN: `http://127.0.0.1:${port}`,
      NEXT_PUBLIC_FIREBASE_API_KEY: "demo-api-key", NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "localhost", NEXT_PUBLIC_FIREBASE_APP_ID: "demo-app",
      NEXT_DIST_DIR: `.next-http-${mode}-${process.pid}`, NEXT_PUBLIC_PILOT_BOOKING: "true", NEXT_PUBLIC_BOOKING_OPEN: "true", NEXT_PUBLIC_DEMO_SCHOOLS: "false" },
    stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
  });
  processes.push(child);
  // Output may contain local sign-in tokens if a dependency misbehaves. Keep
  // server logs out of test output; surface only request status assertions.
  let upgradeReminder = false;
  for (const stream of [child.stdout, child.stderr]) {
    stream.on("data", chunk => {
      upgradeReminder ||= chunk.toString().includes("This command stopped to show the upgrade recommendation");
    });
  }
  const deadline = Date.now() + startupTimeout;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      if (retry && upgradeReminder) return start(mode, port, false);
      throw new Error(`Local ${mode} server exited ${child.exitCode}`);
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}/${mode === "portal" ? "portal/sign-in" : "app/sign-in"}`, { signal: AbortSignal.timeout(5000) });
      if (response.status === 200) return;
    } catch { /* Wait for route compilation. */ }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  throw new Error(`Local ${mode} server did not become ready within ${startupTimeout}ms`);
}
async function api(base, path, uid, body, key) {
  return fetch(base + path, { method: body ? "POST" : "GET", headers: {
    ...(uid ? { Authorization: `Bearer ${tokens[uid]}` } : {}), "Content-Type": "application/json",
    ...(key ? { "Idempotency-Key": key } : {}), Origin: base,
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
}
before(async () => {
  app = initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID }, "booking-http");
  db = getFirestore(app); auth = getAuth(app);
  await seedBookings(db);
  for (const [uid, schoolId, role] of [["learner-http"], ["admin", "alpha", "schoolAdmin"], ["other", "beta", "schoolAdmin"], ["teacher", "alpha", "instructor"]]) {
    try { await auth.deleteUser(uid); } catch (error) { if (error.code !== "auth/user-not-found") throw error; }
    const password = "Only-local-fixture-42";
    await auth.createUser({ uid, email: `${uid}@example.invalid`, emailVerified: true, password });
    if (schoolId) await auth.setCustomUserClaims(uid, { schoolId, schoolRole: role, portalVersion: 1 });
    const response = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: `${uid}@example.invalid`, password, returnSecureToken: true }),
    });
    assert.equal(response.status, 200); tokens[uid] = (await response.json()).idToken;
  }
  await Promise.all([start("site", 4280), start("portal", 4281)]);
});
after(async () => {
  for (const child of processes) {
    if (child.exitCode === null) {
      child.kill();
      await Promise.race([once(child, "exit"), new Promise(resolve => setTimeout(resolve, 5000))]);
    }
  }
  if (db) await db.terminate();
  if (app) await deleteApp(app);
});
test("real website HTTP booking reaches own portal inbox, is accepted and visible to learner", async () => {
  const entry = await fetch(website + "/app/schools/alpha/enrol?package=da", { signal: AbortSignal.timeout(30000) });
  assert.equal(entry.status, 200);
  assert.match(await entry.text(), /Local fixture DA/);
  assert.equal((await fetch(website+'/app/schools/alpha',{signal:AbortSignal.timeout(30000)})).status,200);
  assert.equal((await api(website, "/api/enrolments", null, bookingPayload, "http-booking-key-0001")).status, 401);
  const profilePath = "/api/learner/profile";
  const { consentVersion } = await (await api(website, profilePath, "learner-http")).json();
  assert.equal((await api(website, profilePath, "learner-http",
    { ...bookingPayload.contact, consentVersion }, "http-learner-profile-key")).status, 200);
  const response = await api(website, "/api/enrolments", "learner-http", bookingPayload, "http-booking-key-0001");
  assert.equal(response.status, 201);
  const result = await response.json();
  const inbox = await api(portal, "/api/portal/bookings", "admin");
  assert.equal(inbox.status, 200);
  assert.ok((await inbox.json()).bookings.some(row => row.id === result.bookingId));
  assert.equal((await api(portal, "/api/portal/bookings", null)).status, 401);
  assert.equal((await api(portal, "/api/portal/bookings", "teacher")).status, 403);
  const other = await api(portal, "/api/portal/bookings", "other");
  assert.equal((await other.json()).bookings.length, 0);
  const body = { bookingId: result.bookingId, action: "accept", revision: 1 };
  assert.equal((await api(portal, "/api/portal/bookings", "other", body, "http-other-key-0001")).status, 404);
  const accepted = await api(portal, "/api/portal/bookings", "admin", body, "http-decision-key-0001");
  assert.equal(accepted.status, 200);
  const own = await api(website, "/api/enrolments", "learner-http");
  const enrolment = (await own.json()).enrolment;
  assert.equal(enrolment.status, "awaitingRegistration"); assert.equal(enrolment.stages.length, 0);
  const setupBody={kind:'profile',id:'school',revision:0,data:{name:'HTTP school',address:'Local test address',ownCircuit:true,testCentre:null,active:true}};
  assert.equal((await api(portal,'/api/portal/setup','admin',setupBody,'http-setup-campus-key')).status,200);
  assert.equal((await api(portal,'/api/portal/setup','teacher',setupBody,'http-setup-teacher-key')).status,403);
  const otherProfiles=await api(portal,'/api/portal/setup?kind=profile','other');
  assert.equal((await otherProfiles.json()).records.length,0);
  for(const path of ['/portal/settings','/portal/exports','/portal/pipeline','/portal/payments','/portal/settings/registration',`/portal/learners/${result.enrolmentId}`,'/portal/settings/profile','/portal/settings/packages','/portal/settings/hours','/portal/settings/availability','/portal/classes','/portal/learners','/portal/vehicles']) {
    assert.equal((await fetch(portal+path,{signal:AbortSignal.timeout(30000)})).status,200);
  }
  await db.doc("portalMemberships/admin").update({ active: false });
  assert.equal((await api(portal, "/api/portal/bookings", "admin")).status, 403);
});

registerLearnerProfileTests({ website, portal, api, tokens, services: () => ({ db, auth }) });
