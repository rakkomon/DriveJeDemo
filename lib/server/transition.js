import {readSchoolMembership} from "./schoolMembership.js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { POLICY } from "../policy.js";
import { requireValue } from "./errors.js";
import { invitationInput, assertInviteAcceptance, assertMembership, millis, validId } from "./rules/staff.js";

export const hashToken = (token) => createHash("sha256").update(token).digest("hex");
export const newInviteToken = () => randomBytes(32).toString("base64url");

// Only route-authenticated actors or the operator CLI may enter here. All reads
// used for authorization and decisions are repeated inside the transaction.
export async function transition({ db, actor, command, payload = {}, now = new Date() }) {
  requireValue(actor && validId(actor.uid), "signInRequired", 401);
  const at = new Date(millis(now));
  requireValue(Number.isFinite(at.getTime()), "invalidTime");
  const auditId = randomUUID();
  const rawToken = ["staff.invite", "school.create"].includes(command) ? newInviteToken() : null;
  const tokenHash = rawToken ? hashToken(rawToken) : null;
  const result = await db.runTransaction(async (tx) => {
    const schoolId = command === "school.create" ? payload.schoolId : actor.schoolId;
    let before = null, after = null, target = null, notification = null;
    const audit = (sid, details) => tx.create(db.doc(`auditLog/${auditId}`), {
      at, schoolId: sid, actor: { uid: actor.uid, role: actor.role || "invitee", schoolId: sid }, command,
      target, before, after, reason: payload.reason || "", ...details,
    });
    if (command === "invite.accept") {
      requireValue(typeof payload.token === "string" && /^[A-Za-z0-9_-]{43}$/.test(payload.token), "inviteUnavailable", 404);
      const ref = db.doc(`invites/${hashToken(payload.token)}`);
      const invite = (await tx.get(ref)).data();
      assertInviteAcceptance(invite, actor, at);
      const sid = invite.schoolId;
      const [schoolSnap, memberSnap, staffSnap] = await Promise.all([
        tx.get(db.doc(`schools/${sid}`)), tx.get(db.doc(`portalMemberships/${actor.uid}`)), tx.get(db.doc(`schools/${sid}/staff/${actor.uid}`)),
      ]);
      const school = schoolSnap.data(), primary=memberSnap.data(), previous=await readSchoolMembership(tx,db,actor.uid,sid);
      requireValue(school?.portal?.status === "active", "schoolUnavailable", 403);
      requireValue(!previous?.active && !staffSnap.data()?.active, "alreadySchoolMember", 409);

      const authVersion = (previous?.authVersion || 0) + 1;
      after = { schoolId: sid, role: invite.role, active: true, authVersion };
      const staff = { ...after, name: String(actor.name || invite.email).slice(0,100), email: invite.email,
        phone: "", licenceClasses: invite.licenceClasses, invitedBy: invite.createdBy, joinedAt: at };
      tx.set(db.doc(`schools/${sid}/staff/${actor.uid}`), staff);
      tx.set(db.doc(`portalMemberships/${actor.uid}/schools/${sid}`), after);
      if(!primary?.active||primary.schoolId===sid)tx.set(db.doc(`portalMemberships/${actor.uid}`), after);
      tx.update(ref, { status: "accepted", acceptedAt: at, acceptedBy: actor.uid });
      if(!primary?.active||primary.schoolId===sid)tx.set(db.doc(`authOperations/${actor.uid}`), { uid: actor.uid, schoolId: sid, authVersion, status: "pending", createdAt: at });
      if (invite.role === "schoolAdmin") tx.update(schoolSnap.ref, { "portal.adminCount": (school.portal.adminCount || 0) + 1 });
      target = `schools/${sid}/staff/${actor.uid}`;
      audit(sid);
      return { schoolId: sid, role: invite.role, uid: actor.uid, authVersion };
    }
    if (command === "auth.syncComplete") {
      requireValue(actor.role === "system", "forbidden", 403);
      requireValue(validId(payload.uid), "invalidRequest");
      const ref = db.doc(`authOperations/${payload.uid}`);
      const op = (await tx.get(ref)).data();
      if(op && op.authVersion !== payload.authVersion) {
        // An older Auth call completed after a newer membership operation.
        // Requeue even if the newer operation had already been acknowledged.
        tx.update(ref,{status:"pending",retryAt:at});
        target=ref.path;before={status:op.status};after={status:"pending"};audit(op.schoolId);
        return {retry:true};
      }
      if (op && op.authVersion === payload.authVersion && op.status === "pending") {
        tx.update(ref, { status: "completed", completedAt: at });
        target = ref.path; before = { status: "pending" }; after = { status: "completed" };audit(op.schoolId);
      }
      return {};
    }
    requireValue(validId(schoolId), "invalidSchool");
    const schoolRef = db.doc(`schools/${schoolId}`);
    const schoolSnap = await tx.get(schoolRef);
    const school = schoolSnap.data();
    if (command === "school.create") {
      requireValue(actor.role === "drivejeAdmin", "forbidden", 403);
      requireValue(!school?.portal || school.portal.status === "active" && school.portal.adminCount === 0, "portalAlreadyCreated", 409);
      requireValue(school || (typeof payload.name === "string" && payload.name.trim().length >= 2), "schoolNameRequired");
      after = school?.portal || { status: "active", hours: POLICY.defaultSchoolHours, createdBy: actor.uid, createdAt: at, adminCount: 0 };
    } else {
      const [memberSnap, staffSnap] = await Promise.all([
        tx.get(db.doc(`portalMemberships/${actor.uid}`)), tx.get(db.doc(`schools/${schoolId}/staff/${actor.uid}`)),
      ]);
      assertMembership({ membership: await readSchoolMembership(tx,db,actor.uid,schoolId), staff: staffSnap.data(), school, actor, role: "schoolAdmin" });
    }
    if (["staff.invite", "school.create"].includes(command)) {
      const input = invitationInput(command === "school.create" ? { email: payload.email, role: "schoolAdmin" } : payload);
      const indexRef = db.doc(`inviteIndexes/${hashToken(schoolId + ":" + input.email)}`);
      const index = (await tx.get(indexRef)).data();
      const priorInvite = index ? (await tx.get(db.doc(`invites/${index.tokenHash}`))).data() : null;
      requireValue(!priorInvite || priorInvite.status !== "pending" || millis(priorInvite.expiresAt) <= millis(at), "inviteAlreadyPending", 409);
      if (command === "school.create") {
        if (school) tx.update(schoolRef, { portal: after });
        else tx.create(schoolRef, { name: payload.name.trim(), listed: false, portal: after });
      }
      const invite = { ...input, schoolId, status: "pending", createdBy: actor.uid, createdAt: at,
        expiresAt: new Date(at.getTime() + POLICY.inviteValidDays * 86400000) };
      tx.create(db.doc(`invites/${tokenHash}`), invite);
      tx.set(indexRef, { tokenHash });
      target = `invites/${tokenHash}`;
      after = { email: input.email, role: input.role, status: "pending" };
      audit(schoolId);
      // Token/link is deliberately not retained in Firestore, logs or notifications.
      return { tokenHash, expiresAt: invite.expiresAt.toISOString(), email: input.email };
    }
    if (command === "invite.revoke") {
      requireValue(typeof payload.tokenHash === "string" && /^[a-f0-9]{64}$/.test(payload.tokenHash), "invalidRequest");
      const ref = db.doc(`invites/${payload.tokenHash}`);const invite = (await tx.get(ref)).data();
      requireValue(invite?.schoolId === schoolId, "notFound", 404);
      requireValue(invite.status === "pending", "inviteUnavailable", 409);
      before = { status: invite.status };after = { status: "revoked" };target = ref.path;
      tx.update(ref, { status: "revoked", revokedAt: at, revokedBy: actor.uid });audit(schoolId);return {};
    }
    if (command === "staff.deactivate") {
      requireValue(typeof payload.reason === "string" && payload.reason.trim().length >= 3 && payload.reason.length <= 300, "reasonRequired");
      requireValue(validId(payload.uid), "invalidRequest");
      requireValue(payload.uid !== actor.uid, "cannotDeactivateSelf", 409);
      const ref = db.doc(`schools/${schoolId}/staff/${payload.uid}`);
      const memberRef = db.doc(`portalMemberships/${payload.uid}`);
      const [staffSnap, memberSnap] = await Promise.all([tx.get(ref),tx.get(memberRef)]);
      const staff = staffSnap.data(), primary=memberSnap.data(), member=await readSchoolMembership(tx,db,payload.uid,schoolId);
      requireValue(staff?.active && member?.schoolId === schoolId && member.active, "notFound", 404);
      requireValue(staff.role !== "schoolAdmin" || school.portal.adminCount > 1, "lastSchoolAdmin", 409);
      const authVersion = member.authVersion + 1;
      before = { active: true, role: staff.role };after = { active: false, role: staff.role, authVersion };target=ref.path;
      tx.update(ref, { active: false, deactivatedAt: at, deactivatedBy: actor.uid, authVersion });
      tx.set(db.doc(`portalMemberships/${payload.uid}/schools/${schoolId}`), {...member,active:false,authVersion});
      if(primary?.schoolId===schoolId)tx.update(memberRef, { active: false, authVersion });
      if(primary?.schoolId===schoolId)tx.set(db.doc(`authOperations/${payload.uid}`), { uid: payload.uid, schoolId, authVersion, status: "pending", createdAt: at });
      if (staff.role === "schoolAdmin") tx.update(schoolRef, { "portal.adminCount": school.portal.adminCount - 1 });
      notification = { schoolId, template: "staffReassignment", staffUid: payload.uid, status: "queued", createdAt: at };
      tx.create(db.doc(`notifications/${auditId}`), notification);audit(schoolId);
      return { uid: payload.uid, authVersion, needsReassignment: true };
    }
    requireValue(false, "unknownCommand");
  });
  return { ...result, ...(rawToken ? { token: rawToken } : {}) };
}
