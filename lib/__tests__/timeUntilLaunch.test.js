import { timeUntilLaunch } from "../timeUntilLaunch";

test("breaks down the remaining time into days, hours, minutes, and seconds", () => {
  const now = new Date("2026-12-01T00:00:00Z");
  const target = new Date("2026-12-03T04:05:06Z");

  expect(timeUntilLaunch(target, now)).toEqual({
    days: 2,
    hours: 4,
    minutes: 5,
    seconds: 6,
  });
});

test("rolls seconds over into minutes correctly", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  const target = new Date("2026-01-01T00:01:30Z");

  expect(timeUntilLaunch(target, now)).toEqual({
    days: 0,
    hours: 0,
    minutes: 1,
    seconds: 30,
  });
});

test("returns all zeros when now is exactly the target", () => {
  const now = new Date("2027-01-01T00:00:00Z");
  const target = new Date("2027-01-01T00:00:00Z");

  expect(timeUntilLaunch(target, now)).toEqual({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
});

test("clamps to all zeros (not negative) once the target has passed", () => {
  const now = new Date("2027-02-01T00:00:00Z");
  const target = new Date("2027-01-01T00:00:00Z");

  expect(timeUntilLaunch(target, now)).toEqual({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
});
