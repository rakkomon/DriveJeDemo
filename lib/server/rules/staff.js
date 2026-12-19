import { POLICY } from "../../policy.js";
import { requireValue } from "../errors.js";

export const LICENCE_CLASSES = ["D", "DA", "B2", "BFULL"];
export const normalizeEmail = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
export const millis = (value) => value?.toMillis?.() ?? (value instanceof Date ? value.getTime() : Number(value));
export const validId = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

export function invitationInput(input) {
  const email = normalizeEmail(input?.email);
  requireValue(email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "invalidEmail");
  requireValue(POLICY.roles.includes(input.role), "invalidRole");
  requireValue(input.licenceClasses === undefined || Array.isArray(input.licenceClasses), "invalidLicenceClasses");
  const licenceClasses = [...new Set(input.licenceClasses || [])];
  requireValue(licenceClasses.every((c) => LICENCE_CLASSES.includes(c)), "invalidLicenceClasses");
  requireValue(input.role !== "instructor" || licenceClasses.length > 0, "licenceClassesRequired");
  return { email, role: input.role, licenceClasses };
}

export function assertInviteAcceptance(invite, actor, now) {
  requireValue(invite && invite.status === "pending", "inviteUnavailable", 409);
  requireValue(millis(invite.expiresAt) > millis(now), "inviteExpired", 410);
  requireValue(actor.emailVerified && normalizeEmail(actor.email) === invite.email, "inviteEmailMismatch", 403);
}

export function assertMembership({ membership, staff, school, actor, role }) {
  requireValue(school?.portal?.status === "active", "schoolUnavailable", 403);
  requireValue(membership?.active === true && staff?.active === true, "notSchoolStaff", 403);
  requireValue(POLICY.roles.includes(staff.role) && staff.role === membership.role, "notSchoolStaff", 403);
  requireValue(membership.schoolId === actor.schoolId && staff.role === actor.role, "notSchoolStaff", 403);
  requireValue(actor.authVersion === membership.authVersion && staff.authVersion === membership.authVersion, "membershipChanged", 403);
  if (role) requireValue(staff.role === role, "schoolAdminRequired", 403);
}
