import {mondayOf, pickHours, usableHours, weekDays} from "../schoolHours";

const hours = {weekly: {mon: ["09:00", "17:00"], tue: ["09:00", "17:00"], wed: null, thu: ["09:00", "17:00"], fri: ["09:00", "17:00"], sat: ["08:00", "16:30"], sun: null}, closures: ["2026-12-25"]};

test("weeks start on Monday", () => {
  expect(mondayOf("2026-11-26")).toBe("2026-11-23");
  expect(mondayOf("2026-11-23")).toBe("2026-11-23");
  expect(mondayOf("2026-11-29")).toBe("2026-11-23");
});

test("closed weekdays and holidays are marked; open days carry their span", () => {
  const days = weekDays("2026-12-21", usableHours(hours));
  expect(days.map(d => d.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
  expect(days[0]).toEqual({date: "2026-12-21", day: "mon", open: ["09:00", "17:00"], closed: false, holiday: false});
  expect(days[2]).toMatchObject({day: "wed", open: null, closed: true});
  expect(days[4]).toMatchObject({day: "fri", open: null, closed: false, holiday: true});
  expect(days[5].open).toEqual(["08:00", "16:30"]);
});

test("without opening hours every day shows the default 08:00-18:00 grid", () => {
  expect(usableHours(null)).toBeNull();
  expect(usableHours({weekly: {mon: null, tue: ["10:00", "09:00"]}})).toBeNull();
  expect(weekDays("2026-11-23", null).every(d => d.open.join() === "08:00,18:00" && !d.closed && !d.holiday)).toBe(true);
});

test("the Setup -> Hours record wins over the importer's record", () => {
  const doc = (id, data) => ({id, data: () => data});
  expect(pickHours([doc("school", {weekly: {mon: ["07:00", "19:00"]}}), doc("hours", hours)]).weekly.mon).toEqual(["09:00", "17:00"]);
  expect(pickHours([doc("school", {weekly: {mon: ["07:00", "19:00"]}})]).weekly.mon).toEqual(["07:00", "19:00"]);
  expect(pickHours([doc("hours", {weekly: {}})])).toBeNull();
});
