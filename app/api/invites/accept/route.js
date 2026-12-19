import { handlePortal, json, readBody } from "@/lib/server/portalHttp";
import { identify } from "@/lib/server/portalAuth";
import { transition } from "@/lib/server/transition";
import { syncMembershipClaims } from "@/lib/server/authSync";

export async function POST(request) {
  return handlePortal(async ({db,auth}) => {
    const actor=await identify(request,auth),payload=await readBody(request);
    const result=await transition({db,actor,command:"invite.accept",payload});
    try { await syncMembershipClaims({db,auth,uid:actor.uid}); }
    catch { return json({...result,authSyncPending:true},202); }
    return json(result);
  });
}
