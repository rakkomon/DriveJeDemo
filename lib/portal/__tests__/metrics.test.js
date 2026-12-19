import { computeDashboard, groupByDay, monthKey, recentMonths } from "../metrics";

// Malaysia is UTC+8, so 31 Oct 2026 at 23:00 UTC is already 1 Nov in Malaysia.
const NOW = new Date("2026-10-15T04:00:00Z");

test("months follow the Malaysian calendar", () => {
  expect(monthKey(new Date("2026-10-31T23:00:00Z"))).toBe("2026-11");
  expect(recentMonths(NOW)).toEqual(["2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10"]);
  expect(recentMonths(new Date("2027-02-01T00:00:00Z"), 3)).toEqual(["2026-12", "2027-01", "2027-02"]);
});

test("the dashboard counts only this school's paid share and this month's accepted students", () => {
  const enrolments = [
    { status: "active", acceptedAt: new Date("2026-10-02T02:00:00Z"), schoolPrice: 155000 },
    { status: "active", acceptedAt: new Date("2026-09-20T02:00:00Z"), schoolPrice: 165000 },
    { status: "completed", acceptedAt: new Date("2026-06-01T02:00:00Z"), completedAt: new Date("2026-10-05T02:00:00Z"), schoolPrice: 155000 },
    { status: "reserved", acceptedAt: null, schoolPrice: 125000 },
    { status: "declined", acceptedAt: null, schoolPrice: 125000 },
  ];
  const payments = [
    { status: "paid", paidAt: new Date("2026-10-03T02:00:00Z"), schoolAmount: 31000 },
    { status: "paid", paidAt: new Date("2026-09-21T02:00:00Z"), schoolAmount: 33000 },
    { status: "due", paidAt: null, schoolAmount: 46500 },
    { status: "paid", paidAt: new Date("2026-01-01T02:00:00Z"), schoolAmount: 99999 },
  ];
  const lessons = [
    { status: "scheduled", startsAt: new Date("2026-10-16T01:00:00Z") },
    { status: "cancelled", startsAt: new Date("2026-10-17T01:00:00Z") },
    { status: "scheduled", startsAt: new Date("2026-10-14T01:00:00Z") },
    { status: "scheduled", startsAt: new Date("2026-11-30T01:00:00Z") },
  ];

  const dashboard = computeDashboard({ enrolments, payments, lessons, now: NOW });
  expect(dashboard).toMatchObject({
    receivedThisMonth: 31000,
    bookedThisMonth: 155000,
    enrolledThisMonth: 1,
    pending: 1,
    active: 2,
    completed: 1,
    completedThisMonth: 1,
  });
  expect(dashboard.revenueByMonth.at(-2)).toEqual({ month: "2026-09", amount: 33000 });
  expect(dashboard.upcoming).toHaveLength(1);
});

test("lessons group by Malaysian day", () => {
  const groups = groupByDay([
    { id: "a", startsAt: new Date("2026-10-16T01:00:00Z") },
    { id: "b", startsAt: new Date("2026-10-16T08:00:00Z") },
    { id: "c", startsAt: new Date("2026-10-16T17:00:00Z") },
  ]);
  expect(groups.map((group) => [group.day, group.lessons.map((lesson) => lesson.id)])).toEqual([
    ["2026-10-16", ["a", "b"]],
    ["2026-10-17", ["c"]],
  ]);
});
