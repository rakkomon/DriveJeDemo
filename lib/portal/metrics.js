import { isBooked } from "../app/enrolment";

// The school dashboard's figures, computed from the school's own enrolments, payments and lessons. Months follow the
// Malaysian calendar, whatever the viewer's time zone. Money is the school's share only; DriveJe's fee is excluded.

const TIME_ZONE = "Asia/Kuala_Lumpur";

export function monthKey(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit" })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}`;
}

// The last `count` month keys, oldest first, ending with the month of `now`.
export function recentMonths(now, count = 6) {
  const [year, month] = monthKey(now).split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const offset = count - 1 - index;
    const total = year * 12 + (month - 1) - offset;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
  });
}

export function computeDashboard({ enrolments, payments, lessons, now = new Date(), upcomingDays = 14 }) {
  const thisMonth = monthKey(now);
  const months = recentMonths(now);

  const receivedByMonth = Object.fromEntries(months.map((key) => [key, 0]));
  for (const payment of payments) {
    if (payment.status !== "paid" || !payment.paidAt) continue;
    const key = monthKey(payment.paidAt);
    if (key in receivedByMonth) receivedByMonth[key] += payment.schoolAmount;
  }

  const acceptedThisMonth = enrolments.filter(
    (enrolment) => isBooked(enrolment) && enrolment.acceptedAt && monthKey(enrolment.acceptedAt) === thisMonth
  );
  const count = (status) => enrolments.filter((enrolment) => enrolment.status === status).length;

  const horizon = now.getTime() + upcomingDays * 86400000;
  const upcoming = lessons
    .filter((lesson) => lesson.status !== "cancelled" && lesson.startsAt && lesson.startsAt.getTime() >= now.getTime() && lesson.startsAt.getTime() <= horizon)
    .sort((a, b) => a.startsAt - b.startsAt);

  return {
    receivedThisMonth: receivedByMonth[thisMonth],
    bookedThisMonth: acceptedThisMonth.reduce((sum, enrolment) => sum + enrolment.schoolPrice, 0),
    enrolledThisMonth: acceptedThisMonth.length,
    pending: count("reserved"),
    active: count("active"),
    completed: count("completed"),
    completedThisMonth: enrolments.filter((enrolment) => enrolment.status === "completed" && enrolment.completedAt && monthKey(enrolment.completedAt) === thisMonth).length,
    revenueByMonth: months.map((key) => ({ month: key, amount: receivedByMonth[key] })),
    upcoming,
  };
}

// Lessons grouped by Malaysian calendar day, for the schedule list.
export function groupByDay(lessons) {
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
  const groups = new Map();
  for (const lesson of lessons) {
    const key = format.format(lesson.startsAt);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(lesson);
  }
  return [...groups.entries()].map(([day, items]) => ({ day, lessons: items }));
}
