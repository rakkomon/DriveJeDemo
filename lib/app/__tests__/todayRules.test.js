import {ldlExpiringSoon, payableStage, readyForNextStep, registrationSubmitted, registrationUnfinished, thisWeekend} from "../todayRules";

const now = new Date("2026-11-24T02:00:00Z"); // Tuesday 24 Nov, 10:00 in Malaysia
const row = (extra = {}) => ({stage: "registered", registrationStatus: null, registrationVerified: false, firstStagePaid: false, intakeId: null,
  hold: false, completed: false, licenceClass: "DA", hours: {}, ldl: null, awaitingSince: null, ...extra});

test("this weekend is the coming Saturday and Sunday in Malaysian time, or the current one at the weekend", () => {
  expect(thisWeekend(now)).toEqual({saturday: "2026-11-28", sunday: "2026-11-29"});
  expect(thisWeekend(new Date("2026-11-27T20:00:00Z"))).toEqual({saturday: "2026-11-28", sunday: "2026-11-29"}); // Sat 04:00 MYT
  expect(thisWeekend(new Date("2026-11-22T08:00:00Z"))).toEqual({saturday: "2026-11-21", sunday: "2026-11-22"}); // Sunday
});

test("registration submitted and unfinished after 48 hours", () => {
  expect(registrationSubmitted(row({registrationStatus: "submitted"}))).toBe(true);
  expect(registrationSubmitted(row({registrationStatus: "verified"}))).toBe(false);
  const since = h => new Date(+now - h * 3600000).toISOString();
  expect(registrationUnfinished(row({awaitingSince: since(48)}), now)).toBe(true);
  expect(registrationUnfinished(row({awaitingSince: since(47), registrationStatus: "draft"}), now)).toBe(false);
  expect(registrationUnfinished(row({awaitingSince: since(100), registrationStatus: "draft"}), now)).toBe(true);
  expect(registrationUnfinished(row({awaitingSince: since(100), registrationStatus: "submitted"}), now)).toBe(false);
  expect(registrationUnfinished(row({awaitingSince: null}), now)).toBe(false);
});

test("LDL expiring within 60 days, not past, not for finished learners", () => {
  const ldl = expiresOn => ({ldl: {expiresOn}, stage: "kpp02"});
  expect(ldlExpiringSoon(row(ldl("2026-11-24")), now)).toBe(true);
  expect(ldlExpiringSoon(row(ldl("2027-01-23")), now)).toBe(true);
  expect(ldlExpiringSoon(row(ldl("2027-01-24")), now)).toBe(false);
  expect(ldlExpiringSoon(row(ldl("2026-11-23")), now)).toBe(false);
  expect(ldlExpiringSoon(row({...ldl("2026-12-01"), completed: true}), now)).toBe(false);
});

test("ready for the next step: placement, or enough practical hours; never on hold", () => {
  expect(readyForNextStep(row({registrationVerified: true, firstStagePaid: true}))).toBe(true);
  expect(readyForNextStep(row({registrationVerified: true, firstStagePaid: true, intakeId: "c1"}))).toBe(false);
  expect(readyForNextStep(row({registrationVerified: true, firstStagePaid: true, hold: true}))).toBe(false);
  expect(readyForNextStep(row({registrationVerified: true}))).toBe(false);
  expect(readyForNextStep(row({stage: "kpp02", hours: {kpp02: 10000}}))).toBe(true);
  expect(readyForNextStep(row({stage: "kpp02", hours: {kpp02: 0}}))).toBe(false);
  expect(readyForNextStep(row({stage: "ldl"}))).toBe(false);
});

test("payable stage matches the Payments screen: first unpaid stage after paid ones, verified only", () => {
  const stages = [{id: "s1", amountSen: 100}, {id: "s2", amountSen: 200}];
  expect(payableStage({stages, receivedSen: {}, registrationVerified: true})).toEqual(stages[0]);
  expect(payableStage({stages, receivedSen: {s1: 100}, registrationVerified: true})).toEqual(stages[1]);
  expect(payableStage({stages, receivedSen: {s1: 100, s2: 200}, registrationVerified: true})).toBeNull();
  expect(payableStage({stages, receivedSen: {}, registrationVerified: false})).toBeNull();
});
