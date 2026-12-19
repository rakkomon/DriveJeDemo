import {operationalRecord} from '../operationalRecord.js';
import { createHash, randomUUID } from "node:crypto";
import { requireValue } from "../errors.js";
import { assertMembership, validId } from "../rules/staff.js";
import { DECLINE_REASONS, pilotQuote, selectPackageVariant } from "../../app/pilotBooking.js";
import { perfCommand } from "../perf.js";
import { enrolmentSummary, readSummarySources, summaryAfter } from "../enrolmentSummary.js";
import { availabilityOptions, availabilityProblem, sortSlots } from "../../app/availability.js";
import { pickHours } from "../../app/schoolHours.js";

const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
function onlyKeys(value, keys) {
  requireValue(value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every(key => keys.includes(key)), "invalidRequest");
}
function text(value, max) {
  requireValue(typeof value === "string" && value.trim().length > 0 && value.length <= max, "invalidRequest");
  return value.trim();
}
function requestInput(payload) {
  onlyKeys(payload, ["schemaVersion", "schoolId", "packageId", "packageVersionId", "contact", "consentVersion", "facts", "preferredTimes"]);
  // Optional availability ("sat:morning", ...); checked against the school's opening hours in the transaction.
  if (payload.preferredTimes !== undefined) requireValue(availabilityProblem(payload.preferredTimes, null) !== "invalidRequest", "invalidRequest");
  const preferredTimes = payload.preferredTimes === undefined ? [] : sortSlots(payload.preferredTimes);
  requireValue(payload.schemaVersion === 2, "invalidRequest");
  for (const key of ["schoolId", "packageId", "packageVersionId"]) requireValue(validId(payload[key]), "invalidRequest");
  if (payload.contact !== undefined) onlyKeys(payload.contact, ["fullName", "phone"]);
  const facts = payload.facts || { hasMyKad:null, licencesHeld:[], b2IssuedOn:null, pickup:null, language:null };
  onlyKeys(facts,['hasMyKad','licencesHeld','b2IssuedOn','pickup','language']);
  requireValue([true,false,null].includes(facts.hasMyKad) && [true,false,null].includes(facts.pickup) &&
    Array.isArray(facts.licencesHeld) && facts.licencesHeld.length<=4 && facts.licencesHeld.every(v=>['D','DA','B2','BFULL'].includes(v)) &&
    (facts.b2IssuedOn===null || typeof facts.b2IssuedOn==='string' && /^\d{4}-\d{2}-\d{2}$/.test(facts.b2IssuedOn)) &&
    (facts.language===null || ['ms','en'].includes(facts.language)), 'invalidRequest');
  return { schemaVersion: 2, schoolId: payload.schoolId,
    packageId: payload.packageId, packageVersionId: payload.packageVersionId,
    ...(payload.contact === undefined ? {} : {
      contact: { fullName: text(payload.contact.fullName, 100), phone: text(payload.contact.phone, 30) },
    }),
    consentVersion: text(payload.consentVersion, 80), facts, ...(preferredTimes.length ? { preferredTimes } : {}) };
}
function receiptRef(db, actor, command, schoolId, key) {
  requireValue(typeof key === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(key), "idempotencyKeyRequired");
  return db.doc(`commandReceipts/${hash([actor.uid, command, schoolId, key])}`);
}
function replay(receipt, requestHash) {
  requireValue(receipt.requestHash === requestHash, "idempotencyConflict", 409);
  return receipt.result;
}
export async function readStaffInTransaction(tx, db, actor, role = "schoolAdmin") {
  requireValue(validId(actor?.uid) && validId(actor?.schoolId), "signInRequired", 401);
  const [school, membership, staff, scoped] = await tx.getAll(db.doc(`schools/${actor.schoolId}`),
    db.doc(`portalMemberships/${actor.uid}`), db.doc(`schools/${actor.schoolId}/staff/${actor.uid}`), db.doc(`portalMemberships/${actor.uid}/schools/${actor.schoolId}`));
  assertMembership({ actor, role, school: school.data(), membership: scoped.exists?scoped.data():membership.data(), staff: staff.data() });
}

export async function requestBooking({ db, actor, payload, idempotencyKey, now = new Date() }) {
  requireValue(validId(actor?.uid), "signInRequired", 401);
  requireValue(actor.emailVerified === true, "verifiedEmailRequired", 403);
  const input = requestInput(payload), requestHash = hash(input);
  const receipt = receiptRef(db, actor, "booking.request", input.schoolId, idempotencyKey);
  const bookingId = randomUUID(), enrolmentId = randomUUID();
  const booking = db.doc(`bookings/${bookingId}`), enrolment = db.doc(`enrolments/${enrolmentId}`);
  const guard = db.doc(`activeBookings/${actor.uid}`);
  return db.runTransaction(async tx => {
    const [previous, school, version, active, learnerProfile] = await tx.getAll(receipt,
      db.doc(`schools/${input.schoolId}`), db.doc(`schools/${input.schoolId}/packageVersions/${input.packageVersionId}`),
      guard, db.doc(`learnerProfiles/${actor.uid}`));
    if (previous.exists) return replay(previous.data(), requestHash);
    const profile = learnerProfile.data();
    requireValue(profile?.complete === true, "profileIncomplete", 409);
    if (process.env.AUTH_REQUIRE_PHONE === "true") requireValue(profile.phoneVerifiedAt, "phoneUnverified", 409);
    const contact = { fullName: profile.fullName, phone: profile.phoneE164 };
    requireValue(school.data()?.listed === true && school.data()?.partnerStatus === "partner" && school.data()?.portal?.status === "active", "schoolUnavailable", 409);
    const pkg = version.data();
    requireValue(pkg?.published === true && pkg.schoolId === input.schoolId && pkg.packageId === input.packageId &&
      ["D", "DA", "B2", "BFULL"].includes(pkg.licenceClass), "packageUnavailable", 409);
    requireValue(pkg.consentVersion === input.consentVersion, "packageChanged", 409);
    let quote, selected;
    try { selected=selectPackageVariant(pkg,input.facts,now); quote = pilotQuote(selected); } catch { requireValue(false, "packageUnavailable", 409); }
    requireValue(!active.exists, "alreadyEnrolled", 409);
    // Availability must fall inside the school's opening hours (the default 08:00-18:00 when none are set).
    if (input.preferredTimes) {
      const hours = await tx.get(db.collection(`schools/${input.schoolId}/hours`).limit(10));
      requireValue(availabilityProblem(input.preferredTimes, pickHours(hours.docs)) === null, "availabilityOutsideHours");
    }
    const legacy = await tx.get(db.collection("enrolments").where("uid", "==", actor.uid)
      .where("status", "in", ["reserved", "active", "awaitingSchool", "awaitingPayment", "awaitingInstructor"]).limit(1));
    requireValue(legacy.empty, "alreadyEnrolled", 409);
    const snapshot = { ...quote, packageId: pkg.packageId, packageVersionId: input.packageVersionId,
      name: text(pkg.name, 100), licenceClass: pkg.licenceClass, variantCondition:selected.variantCondition,
      requiresEvidence:Boolean(pkg.variants?.length) };
    const common = { schemaVersion: 2, schoolId: input.schoolId,
      learnerUid: actor.uid, uid: actor.uid, source: "driveje_website", createdAt: now, updatedAt: now };
    const times = input.preferredTimes ? { preferredTimes: input.preferredTimes } : {};
    tx.create(booking, { ...common, ...times, enrolmentId, packageVersionId: input.packageVersionId,
      contact, snapshot, status: "requested", revision: 1, requestedAt: now,
      statusChangedAt: now, consentVersion: input.consentVersion });
    const created = { ...common, bookingId, learner: contact, snapshot,
      licenceClass: pkg.licenceClass, status: "awaitingSchool",statusChangedAt:now, assignmentVersion: 0, ...times };
    // A new enrolment has no registration and no stage balances yet, so its summary needs no extra read.
    tx.create(enrolment, { ...created, summary: enrolmentSummary({ enrolment: created }) });
    tx.create(db.doc(`learners/${enrolmentId}`), { ...common, ...contact, ...input.facts, licenceClass:pkg.licenceClass, evidenceStatus:'unverified', revision:1, enrolmentId });
    tx.create(guard, { schoolId: input.schoolId, enrolmentId, bookingId, createdAt: now });
    tx.create(db.doc(`bookingEvents/${bookingId}-1`), { ...common, bookingId, revision: 1,
      eventId:`${bookingId}-1`,packageVersionId:input.packageVersionId,licenceClass:pkg.licenceClass,
      fromStatus: null, toStatus: "requested", reasonCode:null, actorRole:'learner', occurredAt: now, actorUid: actor.uid });
    tx.create(db.doc(`auditLog/booking-${bookingId}-1`), { schoolId: input.schoolId,
      actorUid: actor.uid, command: "booking.request", target: booking.path, at: now });
    tx.create(db.doc(`outbox/booking-${bookingId}-created`), { schoolId: input.schoolId,
      type: "booking.created", aggregateId: bookingId, version: 1, status: "pending", attempts: 0, createdAt: now });
    const result = { id: enrolmentId, bookingId, enrolmentId, status: "requested", schemaVersion: 2 };
    tx.create(receipt, { schoolId: input.schoolId, actorUid: actor.uid, command: "booking.request", requestHash, result, createdAt: now });
    return result;
  });
}

export async function decideBooking({ db, actor, payload, idempotencyKey, now = new Date() }) {
  requireValue(validId(actor?.uid) && validId(actor?.schoolId), "signInRequired", 401);
  onlyKeys(payload, ["bookingId", "action", "reasonCode", "revision"]);
  requireValue(validId(payload.bookingId) && ["accept", "decline"].includes(payload.action) &&
    Number.isInteger(payload.revision) && payload.revision > 0, "invalidRequest");
  const reasonCode = payload.action === "decline" ? payload.reasonCode : null;
  requireValue(payload.action !== "decline" || DECLINE_REASONS.includes(reasonCode), "reasonRequired");
  const requestHash = hash([payload.bookingId, payload.action, reasonCode, payload.revision]);
  const receipt = receiptRef(db, actor, "booking.decide", actor.schoolId, idempotencyKey);
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    const ref = db.doc(`bookings/${payload.bookingId}`);
    const [saved, previous] = await tx.getAll(ref, receipt);
    const booking = saved.data();
    requireValue(operationalRecord(booking) && booking.schoolId === actor.schoolId, "notFound", 404);
    if (previous.exists) return replay(previous.data(), requestHash);
    requireValue(booking.status === "requested" && booking.revision === payload.revision, "bookingChanged", 409);
    requireValue(booking.classOffer?.status !== 'pending','offerPending',409);
    const schemaConfig=payload.action==='accept'?(await tx.get(db.doc(`schools/${actor.schoolId}/registrationConfig/current`))).data():null;
    if(payload.action==='accept')requireValue(validId(schemaConfig?.version),'registrationSetupRequired',409);
    const guard = db.doc(`activeBookings/${booking.learnerUid}`);
    const enrolmentRef = db.doc(`enrolments/${booking.enrolmentId}`);
    const [active, enrolment] = await tx.getAll(guard, enrolmentRef);
    requireValue(enrolment.data()?.schoolId === actor.schoolId && enrolment.data()?.status === "awaitingSchool" &&
      active.data()?.enrolmentId === booking.enrolmentId, "bookingChanged", 409);
    const status = payload.action === "accept" ? "accepted" : "declined";
    const revision = booking.revision + 1;
    // Kept current on both outcomes; the Payments screen lists declined enrolments too (see enrolmentSummary.js).
    const sources = await readSummarySources(tx, db, enrolmentRef);
    const enrolmentPatch = { status: status === "accepted" ? "awaitingRegistration" : "declined", ...(status==="accepted"?{registrationSchemaVersion:schemaConfig.version,registrationStatus:"not_started"}:{}) };
    tx.update(ref, { status, revision, statusChangedAt: now, updatedAt: now,
      [status === "accepted" ? "acceptedAt" : "declinedAt"]: now, declineReasonCode: reasonCode });
    tx.update(enrolmentRef, { ...enrolmentPatch, statusChangedAt:now, updatedAt: now,
      summary: summaryAfter({ enrolment: enrolment.data(), sources, patch: enrolmentPatch }) });
    if(status!=="accepted")tx.delete(guard);
    else tx.create(db.doc(`outbox/registration-${booking.enrolmentId}-invited`),{schoolId:actor.schoolId,type:"registration.invited",aggregateId:booking.enrolmentId,status:"pending",attempts:0,createdAt:now});
    tx.create(db.doc(`bookingEvents/${payload.bookingId}-${revision}`), { schoolId: actor.schoolId,
      bookingId: payload.bookingId, revision, fromStatus: "requested", toStatus: status,
      eventId:`${payload.bookingId}-${revision}`,schemaVersion:2,enrolmentId:booking.enrolmentId,source:'school_portal',actorRole:actor.role,
      reasonCode, actorUid: actor.uid, occurredAt: now });
    tx.create(db.doc(`auditLog/booking-${payload.bookingId}-${revision}`), { schoolId: actor.schoolId,
      actorUid: actor.uid, command: `booking.${payload.action}`, target: ref.path, reasonCode, at: now });
    const result = { bookingId: payload.bookingId, status, revision };
    tx.create(receipt, { schoolId: actor.schoolId, actorUid: actor.uid, requestHash, result, createdAt: now });
    return result;
  });
}

export const listBookings = perfCommand("listBookings", bookingInbox);
async function bookingInbox({ db, actor, status = "requested", cursor = null }) {
  requireValue(["requested", "accepted", "declined"].includes(status), "invalidRequest");
  requireValue(cursor === null || validId(cursor), "invalidRequest");
  return db.runTransaction(async tx => {
    await readStaffInTransaction(tx, db, actor);
    let query = db.collection("bookings").where("schoolId", "==", actor.schoolId)
      .where("status", "==", status).orderBy("createdAt", "desc").orderBy("__name__", "desc");
    if (cursor) {
      const page = await tx.get(db.doc(`bookings/${cursor}`));
      requireValue(page.data()?.schoolId === actor.schoolId && page.data()?.status === status, "invalidRequest");
      query = query.startAfter(page);
    }
    // Opening hours turn each availability chip into its window clipped to the school's hours.
    const [records, hours] = await Promise.all([tx.get(query.limit(26)), tx.get(db.collection(`schools/${actor.schoolId}/hours`).limit(10))]);
    const rows = records.docs.slice(0, 25).filter(doc=>operationalRecord(doc.data())).map(doc => {
      const value = doc.data();
      return { id: doc.id, contact: value.contact,
        status: value.status, revision: value.revision, snapshot: value.snapshot, classOffer:value.classOffer || null, enrolmentId:value.enrolmentId, preferredTimes: sortSlots(value.preferredTimes),
        createdAt: value.createdAt.toDate().toISOString(), declineReasonCode: value.declineReasonCode || null };
    });
    return { bookings: rows, availability: availabilityOptions(pickHours(hours.docs)), nextCursor: records.size > 25 ? records.docs[24].id : null };
  }, { readOnly: true });
}

export async function verifyBookingEvidence({tx,db,booking,now}) {
  if(!booking.snapshot.requiresEvidence)return;
  const learner=(await tx.get(db.doc(`learners/${booking.enrolmentId}`))).data();
  const version=(await tx.get(db.doc(`schools/${booking.schoolId}/packageVersions/${booking.packageVersionId}`))).data();
  requireValue(learner?.schoolId===booking.schoolId&&learner.evidenceStatus==='verified','evidenceRequired',409);
  let selected;
  try {selected=selectPackageVariant(version,learner,now);}catch{requireValue(false,'evidenceRequired',409);}
  requireValue(selected.variantCondition===booking.snapshot.variantCondition,'variantChanged',409);
}
