import "server-only";
import { getAdminServices } from "@/lib/firebase/admin";
import { requirePortalStaff } from "@/lib/server/portalAuth";
import { TransitionError } from "@/lib/server/errors";

export async function requireSchoolStaff(request) {
  try { return await requirePortalStaff(request, getAdminServices(), "schoolAdmin"); }
  catch (error) {
    const status = error instanceof TransitionError ? error.status : 503;
    return { error: Response.json({ error: error instanceof TransitionError ? error.code : "serviceUnavailable" }, { status }) };
  }
}

export function portalErrorResponse(error, PortalError) {
  if (error instanceof PortalError || error instanceof TransitionError) {
    return Response.json({ error: error.code, fields: error.fields }, { status: error.status });
  }
  console.error("Portal action failed", error.code || "internal");
  return Response.json({ error: "serverError" }, { status: 500 });
}
