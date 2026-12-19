import { handlePortal, json } from "./portalHttp";
import { requirePortalStaff } from "./portalAuth.js";
import { readStaffInTransaction } from "./commands/booking.js";

// Older-format records are read-only under the v2 contract. These superseded
// endpoints stay fail-closed even if a proxy rule is later removed.
export async function legacyPortalMutation(request) {
  return handlePortal(async services => {
    const actor = await requirePortalStaff(request, services, "schoolAdmin");
    await services.db.runTransaction(tx => readStaffInTransaction(tx, services.db, actor));
    return json({ error: "legacyReadOnly" }, 409);
  });
}
