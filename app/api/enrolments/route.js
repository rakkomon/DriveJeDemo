import { BOOKING_OPEN, PILOT_BOOKING, TEST_PAYMENTS } from "@/lib/launchDate";
import { EnrolmentError, createEnrolment } from "@/lib/app/createEnrolment";
import { handlePortal, json, readBody } from "@/lib/server/portalHttp";
import { identify } from "@/lib/server/portalAuth";
import { requireValue } from "@/lib/server/errors";

export async function POST(request) {
  if (!BOOKING_OPEN) return json({ error: "bookingClosed" }, 403);
  return handlePortal(async ({ db, auth }) => {
    const actor = await identify(request, auth);
    const body = await readBody(request);
    if (PILOT_BOOKING) requireValue(body.schemaVersion === 2, "invalidRequest");
    try {
      const result = await createEnrolment({ db, uid: actor.uid, actor, body,
        idempotencyKey: request.headers.get("idempotency-key"),
        serverNow: new Date(), testPayments: !PILOT_BOOKING && TEST_PAYMENTS });
      return json(result, 201);
    } catch (error) {
      if (error instanceof EnrolmentError) return json({ error: error.code, fields: error.fields }, error.status);
      throw error;
    }
  });
}

export async function GET(request) {
  if (!PILOT_BOOKING || !BOOKING_OPEN) return json({ error: "bookingClosed" }, 403);
  return handlePortal(async ({ db, auth }) => {
    const actor = await identify(request, auth);
    const snapshot = await db.collection("enrolments").where("learnerUid", "==", actor.uid)
      .where("schemaVersion", "==", 2).orderBy("createdAt", "desc").limit(1).get();
    if (snapshot.empty) return json({ enrolment: null });
    const row = snapshot.docs[0], value = row.data();
    const booking = (await db.doc(`bookings/${value.bookingId}`).get()).data();
    const balances = await row.ref.collection("stageBalances").get();
    return json({ enrolment: { id: row.id, schemaVersion: 2, status: value.status,
      schoolId: value.schoolId, snapshot: value.snapshot,registrationStatus:value.registrationStatus||null,
      bookingId:value.bookingId,bookingRevision:booking?.revision,classOffer:booking?.classOffer||null,
      stages: balances.docs.map(stage => ({ id: stage.id, ...stage.data() })) } });
  });
}
