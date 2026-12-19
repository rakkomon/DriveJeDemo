// TO_VERIFY: MCMC numbering plan
const mobileSubscriberLengths = Object.freeze({
  "10": 7, "11": 8, "12": 7, "13": 7, "14": 7,
  "16": 7, "17": 7, "18": 7, "19": 7,
});

export function normaliseName(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/gu, " ").normalize("NFC") : "";
}

export function validateName(value) {
  const name = normaliseName(value);
  const length = [...name].length;
  return length >= 3 && length <= 100 && /^[\p{L}\p{M} '’\-.@/]+$/u.test(name) &&
    /\p{L}.*\p{L}/u.test(name);
}

function mobileParts(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\+?\d(?:[\d\s-]*\d)?$/u.test(trimmed)) return null;
  const compact = trimmed.replace(/[\s-]/gu, "");
  return /^(?:0|\+?60)(\d{2})(\d*)$/.exec(compact);
}

export function normaliseMyMobile(value) {
  const parts = mobileParts(value);
  if (!parts || mobileSubscriberLengths[parts[1]] !== parts[2].length) return null;
  return `+60${parts[1]}${parts[2]}`;
}

export function validateLearnerProfile(payload, consentVersion) {
  const fields = {};
  if (!validateName(payload.fullName)) fields.fullName = "nameInvalid";
  if (!normaliseMyMobile(payload.phone)) {
    fields.phone = mobileParts(payload.phone)?.[1] === "15" ? "phoneNotMobile" : "phoneInvalid";
  }
  if (payload.consentVersion !== consentVersion) fields.consent = "consentRequired";
  return fields;
}
