import {parseSlot, slotLabel, sortSlots} from "../availability";
import {waitingForClass} from "../todayRules";

test("slot labels in English and Bahasa Malaysia", () => {
  expect(slotLabel("sat:morning", "en")).toBe("Sat · Morning");
  expect(slotLabel("sat:morning", "bm")).toBe("Sab · Pagi");
  expect(slotLabel("mon:afternoon", "bm")).toBe("Isn · Petang");
  expect(slotLabel("sun:evening", "ms")).toBe("Ahd · Malam");
  expect(slotLabel("sun:night", "en")).toBeNull(); expect(parseSlot("xyz")).toBeNull();
});
test("slots sort in calendar order without duplicates or unknown values", () => {
  expect(sortSlots(["sat:evening", "mon:morning", "sat:morning", "mon:morning", "bad"])).toEqual(["mon:morning", "sat:morning", "sat:evening"]);
  expect(sortSlots(undefined)).toEqual([]);
});
test("waiting for a class: verified, stage 1 paid, no class, not on hold", () => {
  const row = {stage: "registered", registrationVerified: true, firstStagePaid: true, hold: false, intakeId: null, completed: false};
  expect(waitingForClass(row)).toBe(true);
  expect(waitingForClass({...row, stage: "kpp01_theory"})).toBe(true);
  expect(waitingForClass({...row, intakeId: "kpp01-2026-11-28"})).toBe(false);
  expect(waitingForClass({...row, hold: true})).toBe(false);
  expect(waitingForClass({...row, firstStagePaid: false})).toBe(false);
  expect(waitingForClass({...row, registrationVerified: false})).toBe(false);
  expect(waitingForClass({...row, stage: "ldl"})).toBe(false);
});

import {availabilityOptions, availabilityProblem, slotText} from "../availability";
const metroLike = {weekly: {mon: ["09:00", "18:00"], tue: ["09:00", "18:00"], wed: null, thu: ["09:00", "18:00"], fri: ["14:00", "21:00"], sat: ["08:00", "12:00"], sun: null}, closures: []};

test("availabilityOptions: one row per open weekday, closed days left out, windows clipped to opening hours", () => {
  const options = availabilityOptions(metroLike);
  expect(options.map(r => r.day)).toEqual(["mon", "tue", "thu", "fri", "sat"]);
  // Monday evening would be 17:00-18:00: shorter than 2 hours, so it is not offered.
  expect(options[0].windows).toEqual([
    {id: "morning", slot: "mon:morning", start: "09:00", end: "12:00"},
    {id: "afternoon", slot: "mon:afternoon", start: "12:00", end: "17:00"}]);
  expect(options.find(r => r.day === "fri").windows.map(w => [w.id, w.start, w.end])).toEqual([["afternoon", "14:00", "17:00"], ["evening", "17:00", "21:00"]]);
  expect(options.find(r => r.day === "sat").windows.map(w => w.id)).toEqual(["morning"]); // closes at 12:00: no afternoon
});
test("without opening hours the options follow the default 08:00-18:00 every day", () => {
  const options = availabilityOptions(null);
  expect(options).toHaveLength(7);
  expect(options[6].windows.map(w => `${w.start}-${w.end}`)).toEqual(["08:00-12:00", "12:00-17:00"]);
});
test("windows shorter than 2 hours are hidden; exactly 2 hours is offered", () => {
  const hours = {weekly: {mon: ["10:30", "18:30"], tue: ["11:00", "19:00"], wed: null, thu: null, fri: null, sat: ["08:00", "13:59"], sun: ["15:00", "19:00"]}, closures: []};
  const windows = day => availabilityOptions(hours).find(r => r.day === day)?.windows.map(w => `${w.id} ${w.start}-${w.end}`);
  expect(windows("mon")).toEqual(["afternoon 12:00-17:00"]); // morning 1h30, evening 1h30
  expect(windows("tue")).toEqual(["afternoon 12:00-17:00", "evening 17:00-19:00"]); // morning 1h, evening exactly 2h
  expect(windows("sat")).toEqual(["morning 08:00-12:00"]); // afternoon 1h59
  expect(windows("sun")).toEqual(["afternoon 15:00-17:00", "evening 17:00-19:00"]); // both exactly 2h
  expect(availabilityProblem(["mon:evening"], hours)).toBe("availabilityOutsideHours");
  expect(availabilityProblem(["mon:evening"], null)).toBe("availabilityOutsideHours"); // default 17:00-18:00
});
test("the server check rejects times outside opening hours and malformed values", () => {
  expect(availabilityProblem(["mon:morning", "sat:morning"], metroLike)).toBeNull();
  expect(availabilityProblem(["wed:morning"], metroLike)).toBe("availabilityOutsideHours");
  expect(availabilityProblem(["sat:afternoon"], metroLike)).toBe("availabilityOutsideHours");
  expect(availabilityProblem(["fri:morning"], metroLike)).toBe("availabilityOutsideHours");
  expect(availabilityProblem(["mon:night"], metroLike)).toBe("invalidRequest");
  expect(availabilityProblem("mon:morning", metroLike)).toBe("invalidRequest");
  expect(availabilityProblem(Array(22).fill("mon:morning"), metroLike)).toBe("invalidRequest");
});
test("chip text gives the clipped window in BM and EN, and flags a slot the hours no longer offer", () => {
  const options = availabilityOptions(metroLike);
  expect(slotText("fri:evening", options, "en")).toEqual({label: "Fri · Evening 17:00–21:00", offered: true});
  expect(slotText("fri:evening", options, "bm")).toEqual({label: "Jum · Malam 17:00–21:00", offered: true});
  expect(slotText("wed:morning", options, "bm")).toEqual({label: "Rab · Pagi", offered: false});
});
