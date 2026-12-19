import { staffCopy } from "./staffCopy";

// Only allowlisted codes reach the UI. Never render SDK messages/customData,
// which can include emails, request URLs, tokens or configuration values.
const FIREBASE_ERRORS = Object.freeze({
  "auth/popup-blocked": "authPopupBlocked",
  "auth/popup-closed-by-user": "authPopupClosed",
  "auth/cancelled-popup-request": "authPopupClosed",
  "auth/unauthorized-domain": "authDomainBlocked",
  "auth/unauthorized-continue-uri": "authDomainBlocked",
  "auth/operation-not-allowed": "authProviderDisabled",
  "auth/configuration-not-found": "authConfiguration",
  "auth/invalid-api-key": "authConfiguration",
  "auth/app-not-authorized": "authConfiguration",
  "auth/invalid-continue-uri": "authConfiguration",
  "auth/network-request-failed": "authNetwork",
  "auth/too-many-requests": "authRateLimited",
  "auth/quota-exceeded": "authEmailQuota",
  "auth/invalid-email": "invalidEmail",
  "auth/invalid-action-code": "authLinkExpired",
  "auth/expired-action-code": "authLinkExpired",
  "auth/web-storage-unsupported": "authStorage",
  "auth/operation-not-supported-in-this-environment": "authStorage",
  "auth/user-disabled": "authAccountDisabled",
});
export function safeAuthErrorCode(error) {
  return Object.hasOwn(FIREBASE_ERRORS,error?.code) ? error.code : "";
}
export function staffErrorKey(error) {
  const code=safeAuthErrorCode(error);
  if(code)return FIREBASE_ERRORS[code];
  if(["TimeoutError","AbortError"].includes(error?.name))return "authNetwork";
  if(Object.hasOwn(staffCopy.en,error?.message))return error.message;
  return "error";
}
