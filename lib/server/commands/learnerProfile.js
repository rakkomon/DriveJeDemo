import { createHash } from "node:crypto";
import { normaliseMyMobile, normaliseName, validateLearnerProfile } from "../../app/learnerProfile.js";
import { requireValue, TransitionError } from "../errors.js";
import { validId } from "../rules/staff.js";

const HOUR_MS = 60 * 60 * 1000;
// Profiles belong to the learner before they have a school relationship.
const schoolId = null;
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");

export function currentConsentVersion() {
  return process.env.CURRENT_CONSENT_VERSION || "learner-terms-v1";
}

export async function saveLearnerProfile({ db, actor, payload, idempotencyKey, now = new Date() }) {
  requireValue(validId(actor?.uid), "signInRequired", 401);
  requireValue(actor.emailVerified === true, "verifiedEmailRequired", 403);
  requireValue(typeof idempotencyKey === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(idempotencyKey), "idempotencyKeyRequired");
  const consentVersion = currentConsentVersion();
  const fields = validateLearnerProfile(payload, consentVersion);
  const command = "learner.profileSaved";
  const receiptId = hash([command, actor.uid, idempotencyKey]);
  const receipt = db.doc(`commandReceipts/${receiptId}`);
  const profile = db.doc(`learnerProfiles/${actor.uid}`);
  const rate = db.doc(`rateLimits/${hash([command, actor.uid])}`);
  const requestWindow = Math.floor(now.getTime() / HOUR_MS);
  const fullName = normaliseName(payload.fullName);
  const phoneE164 = normaliseMyMobile(payload.phone);
  const requestHash = hash([fullName, phoneE164, payload.consentVersion]);

  const result = await db.runTransaction(async tx => {
    const [previous, limit, saved] = await tx.getAll(receipt, rate, profile);
    if (previous.exists) {
      requireValue(previous.data().requestHash === requestHash, "idempotencyConflict", 409);
      return previous.data().result;
    }
    const storedLimit = limit.data();
    // A transaction retry from the previous hour can see a newer rate-limit record.
    const window = Math.max(requestWindow, storedLimit?.window ?? requestWindow);
    const count = storedLimit?.window === window ? storedLimit.count : 0;
    if (count >= 20) {
      const waitMs = Math.min(HOUR_MS, (window + 1) * HOUR_MS - now.getTime());
      return { retryAfterSeconds: Math.ceil(waitMs / 1000) };
    }
    tx.set(rate, { schoolId, window, count: count + 1 });
    if (Object.keys(fields).length) return { fields };

    const existing = saved.data();
    tx.set(profile, { schoolId, fullName, phoneE164, consent: { version: consentVersion, at: now },
      complete: true, phoneVerifiedAt: existing?.phoneE164 === phoneE164 ? existing.phoneVerifiedAt ?? null : null,
      updatedAt: now });
    tx.create(db.doc(`auditLog/${receiptId}`), { schoolId, actorUid: actor.uid, command,
      target: profile.path, at: now, fullName: "***", phone: `***${phoneE164.slice(-2)}` });
    const result = { complete: true };
    tx.create(receipt, { schoolId, actorUid: actor.uid, command, requestHash, result, createdAt: now });
    return result;
  });
  if (result.fields) throw new TransitionError("invalidProfile", 400, result.fields);
  return result;
}
