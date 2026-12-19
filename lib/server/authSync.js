import { transition } from "./transition.js";

// Auth is not part of Firestore transactions. Membership is authoritative and
// access fails closed while claims synchronize. A durable operation permits retry.
export async function syncMembershipClaims({ db, auth, uid }, attempt = 0) {
  const membership = (await db.doc(`portalMemberships/${uid}`).get()).data();
  if (!membership) return;
  const user = await auth.getUser(uid);
  const claims = { ...user.customClaims };
  delete claims.schoolId; delete claims.schoolRole; delete claims.portalVersion;
  if (membership.active) Object.assign(claims, { schoolId: membership.schoolId, schoolRole: membership.role, portalVersion: membership.authVersion });
  await auth.setCustomUserClaims(uid, claims);
  if (!membership.active) {
    const other=await db.collection(`portalMemberships/${uid}/schools`).where("active","==",true).limit(1).get();
    if(other.empty)await auth.revokeRefreshTokens(uid);
  }
  const result=await transition({ db, actor: { uid: "auth-sync", role: "system" }, command: "auth.syncComplete", payload: { uid, authVersion: membership.authVersion } });
  if(result.retry) {
    if(attempt>=2)throw new Error("Staff access reconciliation remains pending");
    return syncMembershipClaims({db,auth,uid},attempt+1);
  }
}
