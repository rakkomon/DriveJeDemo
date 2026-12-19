import { currentConsentVersion, saveLearnerProfile } from "@/lib/server/commands/learnerProfile";
import { identify } from "@/lib/server/portalAuth";
import { handlePortal, json, readBody } from "@/lib/server/portalHttp";
import { requireValue, TransitionError } from "@/lib/server/errors";
import { validId } from "@/lib/server/rules/staff";

export async function GET(request) {
  return handlePortal(async ({ db, auth }) => {
    const actor = await identify(request, auth);
    requireValue(validId(actor.uid), "signInRequired", 401);
    const profile = (await db.doc(`learnerProfiles/${actor.uid}`).get()).data();
    const ownProfile = profile ? { ...profile, updatedAt: profile.updatedAt.toDate().toISOString(),
      phoneVerifiedAt: profile.phoneVerifiedAt?.toDate().toISOString() ?? null,
      consent: { ...profile.consent, at: profile.consent.at.toDate().toISOString() } } : null;
    return json({ profile: ownProfile, consentVersion: currentConsentVersion() });
  });
}

export async function POST(request) {
  return handlePortal(async ({ db, auth }) => {
    const actor = await identify(request, auth);
    const payload = await readBody(request);
    const result = await saveLearnerProfile({ db, actor, payload, idempotencyKey: request.headers.get("idempotency-key") })
      .catch(error => {
        if (error instanceof TransitionError && error.code === "invalidProfile") return { fields: error.fields };
        throw error;
      });
    if (result.fields) return json({ code: "invalidProfile", fields: result.fields }, 400);
    if (result.retryAfterSeconds) {
      const response = json({ code: "rateLimited", retryAfterSeconds: result.retryAfterSeconds }, 429);
      response.headers.set("Retry-After", String(result.retryAfterSeconds));
      return response;
    }
    return json(result);
  });
}
