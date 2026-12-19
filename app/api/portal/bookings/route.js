import { handlePortal, json, readBody } from "@/lib/server/portalHttp";
import { requirePortalStaff } from "@/lib/server/portalAuth";
import { decideBooking, listBookings } from "@/lib/server/commands/booking";

export async function GET(request) {
  return handlePortal(async services => {
    const actor = await requirePortalStaff(request, services, "schoolAdmin");
    const params = new URL(request.url).searchParams;
    return json(await listBookings({ db: services.db, actor,
      status: params.get("status") || "requested", cursor: params.get("cursor") }));
  });
}
export async function POST(request) {
  return handlePortal(async services => {
    const actor = await requirePortalStaff(request, services, "schoolAdmin");
    return json(await decideBooking({ db: services.db, actor, payload: await readBody(request),
      idempotencyKey: request.headers.get("idempotency-key") }));
  });
}
