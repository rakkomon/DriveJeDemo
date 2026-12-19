import { handlePortal, json, readBody } from "@/lib/server/portalHttp";
import { identify, requirePortalStaff, portalSession } from "@/lib/server/portalAuth";
import { syncMembershipClaims } from "@/lib/server/authSync";
import { requireValue } from "@/lib/server/errors";

export async function GET(request) {
  return handlePortal(async (services) => json(await portalSession(request,services)));
}
// Repairs a committed invitation's claims if a previous Auth request failed.
export async function POST(request) {
  return handlePortal(async ({db,auth}) => {
    await readBody(request);
    const identity=await identify(request,auth);
    await portalSession(request,{db,auth});
    await syncMembershipClaims({db,auth,uid:identity.uid});
    return json({refreshToken:true});
  });
}
