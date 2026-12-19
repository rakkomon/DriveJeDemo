// Presentation defaults. These are configurable decisions, not certified school terms.
export const POLICY = Object.freeze({
  roles: ["schoolAdmin", "instructor"],
  inviteValidDays: 7,
  schoolResponseHours: 24,
  paymentWindowHours: 72,
  paymentRecording: "manual",
  paymentMethods: ["cash", "bankTransfer", "card", "fpx", "duitnow", "other"],
  logConfirmHours: 48,
  adminCanConfirmForLearner: true,
  checkInOpensMinutesBefore: 30,
  defaultSchoolHours: { open: "08:00", close: "18:00" },
  dailyPracticalCapMinutes: 240,
  kpp01MaxSeats: 50,
  ldlWarnMonths: [6, 3, 1],
  trainingMinutes: {
    car: { KPP01: 360, KPP02: 330, KPP03: 600, QTI: 30 },
    motorcycle: { KPP01: 360, KPP02: 570, KPP03: 360, QTI: 30 },
  },
  defaultStages: {
    car: [{ key: "p1", percent: 40, dueAt: "accepted" }, { key: "p2", percent: 35, dueAt: "ldlIssued" }, { key: "p3", percent: 25, dueAt: "kpp02Complete" }],
    motorcycle: [{ key: "p1", percent: 60, dueAt: "accepted" }, { key: "p2", percent: 40, dueAt: "ldlIssued" }],
  },
});
