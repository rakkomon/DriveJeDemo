import { getAdminServices } from "../firebase/admin";
import { TransitionError, requireValue } from "./errors.js";
import { requirePortalStaff } from "./portalAuth.js";
import { transition } from "./transition.js";
import { syncMembershipClaims } from "./authSync.js";

export function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
export async function handlePortal(callback) {
  try { return await callback(getAdminServices()); }
  catch (error) {
    if(error.code === "portalProductionBlocked")return json({error:"productionTargetBlocked"},503);
    if (error instanceof TransitionError) return json({ error: error.code, ...(error.fields ? { fields: error.fields } : {}) },error.status);
    // No request bodies, invitation URLs, ID tokens or emails in operational logs.
    console.error("Portal request failed", error.code || "internal");
    return json({ error: "serviceUnavailable" },503);
  }
}
export async function readBody(request) {
  const length = Number(request.headers.get("content-length") || 0);
  requireValue(length <= 16384,"invalidRequest");
  const origin = request.headers.get("origin");
  // Next may normalize request.url to localhost behind its server/proxy.
  // The configured public origin is authoritative, never a forwarded Host header.
  const expected = new URL(process.env.PORTAL_ORIGIN || request.url);
  let allowed = !origin || origin === expected.origin;
  if(origin && (process.env.FIREBASE_TARGET || "emulator") === "emulator") {
    const supplied = new URL(origin);
    const loopback = host => ["localhost","127.0.0.1"].includes(host);
    allowed ||= loopback(expected.hostname) && loopback(supplied.hostname) && supplied.port === expected.port && supplied.protocol === expected.protocol;
  }
  requireValue(allowed, "forbidden",403);
  try {
    const text = await request.text();requireValue(text.length <= 16384,"invalidRequest");
    const body = JSON.parse(text);requireValue(body && typeof body === "object" && !Array.isArray(body),"invalidRequest");return body;
  } catch(error) { if(error instanceof TransitionError) throw error; throw new TransitionError("invalidRequest"); }
}
export function inviteUrl(token) {
  requireValue(process.env.PORTAL_ORIGIN,"portalOriginRequired",503);
  const origin = new URL(process.env.PORTAL_ORIGIN);
  requireValue(origin.protocol === "https:" || origin.hostname === "localhost" || origin.hostname === "127.0.0.1","portalOriginRequired",503);
  return new URL(`/portal/invite/${token}`,origin).href;
}
export async function staffCommand(request, command, payloadOverride) {
  return handlePortal(async ({db,auth}) => {
    const actor=await requirePortalStaff(request,{db,auth},"schoolAdmin");
    const payload=payloadOverride ? {...await readBody(request),...payloadOverride} : await readBody(request);
    // Validate origin configuration before committing an invite the caller cannot use.
    if(command === "staff.invite") inviteUrl("configuration-check");
    const result=await transition({db,actor,command,payload});
    if(command === "staff.deactivate") {
      try { await syncMembershipClaims({db,auth,uid:result.uid}); }
      catch { return json({...result,authSyncPending:true},202); }
    }
    if(result.token) {
      const {token,...publicResult}=result;
      return json({...publicResult,inviteUrl:inviteUrl(token)},201);
    }
    return json(result);
  });
}
