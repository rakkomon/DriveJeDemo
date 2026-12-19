import {
  addMonths,
  bookableMonths,
  holdExpiresAt,
  holdRemaining,
  isBookableMonth,
  monthLabel,
  monthState,
  monthStates,
  nextOpenMonth,
  slotsProblem,
  takesSlot,
} from "../monthlySlots";

// 31 Dec 2026, 23:30 in Malaysia (15:30 UTC): still December there.
const NEW_YEARS_EVE = new Date("2026-12-31T15:30:00Z");

describe("bookable months", () => {
  it("are this Malaysian month and the next five, crossing the year", () => {
    expect(bookableMonths(NEW_YEARS_EVE)).toEqual(["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"]);
  });

  it("roll over at Malaysian midnight, not UTC", () => {
    expect(bookableMonths(new Date("2026-12-31T16:00:00Z"))[0]).toBe("2027-01");
  });

  it("include the current month until its last day", () => {
    expect(isBookableMonth("2026-12", NEW_YEARS_EVE)).toBe(true);
    expect(isBookableMonth("2026-11", NEW_YEARS_EVE)).toBe(false);
    expect(isBookableMonth("2027-06", NEW_YEARS_EVE)).toBe(false);
  });

  it("adds months across years", () => {
    expect(addMonths("2026-11", 3)).toBe("2027-02");
  });
});

describe("holds", () => {
  const now = new Date("2027-01-10T02:00:00Z");

  it("last one hour", () => {
    expect(+holdExpiresAt(now) - +now).toBe(60 * 60 * 1000);
  });

  it("take a slot only while live; secured bookings always do", () => {
    const held = { slotStatus: "held", holdExpiresAt: holdExpiresAt(now) };
    expect(takesSlot(held, now)).toBe(true);
    expect(takesSlot(held, new Date(+now + 60 * 60 * 1000))).toBe(false);
    expect(takesSlot({ slotStatus: "secured" }, new Date("2030-01-01"))).toBe(true);
    expect(takesSlot({ slotStatus: "released" }, now)).toBe(false);
  });

  it("accept Firestore timestamps", () => {
    const expires = holdExpiresAt(now);
    expect(takesSlot({ slotStatus: "held", holdExpiresAt: { toDate: () => expires } }, now)).toBe(true);
  });

  it("count down to zero", () => {
    const expires = holdExpiresAt(now);
    expect(holdRemaining(expires, new Date(+now + 90 * 1000))).toMatchObject({ minutes: 58, seconds: 30 });
    expect(holdRemaining(expires, new Date(+expires + 5000)).ms).toBe(0);
  });
});

describe("month states", () => {
  const now = new Date("2027-01-10T02:00:00Z");
  const live = { slotStatus: "held", holdExpiresAt: holdExpiresAt(now) };
  const lapsed = { slotStatus: "held", holdExpiresAt: new Date(+now - 1000) };

  it("are not open until the school gives a number", () => {
    expect(monthState({ slots: undefined }).state).toBe("notOpen");
  });

  it("are full once secured bookings and live holds use every slot; lapsed holds free theirs", () => {
    const states = monthStates({
      slotsByMonth: { "2027-01": 2, "2027-02": 1, "2027-03": 5 },
      bookings: [
        { month: "2027-01", slotStatus: "secured" },
        { month: "2027-01", ...live },
        { month: "2027-02", ...lapsed },
        { month: "2027-03", slotStatus: "cancelled" },
      ],
      now,
    });
    expect(states.slice(0, 4).map(({ month, state, remaining }) => [month, state, remaining])).toEqual([
      ["2027-01", "full", 0],
      ["2027-02", "open", 1],
      ["2027-03", "open", 5],
      ["2027-04", "notOpen", 0],
    ]);
    expect(nextOpenMonth(states, "2027-01")).toBe("2027-02");
    expect(nextOpenMonth(states, "2027-03")).toBeNull();
  });

  it("treat zero slots as full", () => {
    expect(monthState({ slots: 0 }).state).toBe("full");
  });
});

describe("setting slots", () => {
  it("can't go below what is already taken", () => {
    expect(slotsProblem(10, 4)).toBeNull();
    expect(slotsProblem(4, 4)).toBeNull();
    expect(slotsProblem(3, 4)).toBe("slotsBelowBooked");
    expect(slotsProblem(-1)).toBe("invalidSlots");
    expect(slotsProblem(2.5)).toBe("invalidSlots");
    expect(slotsProblem(1000)).toBe("invalidSlots");
  });
});

describe("labels", () => {
  it("name the month in English and Malay", () => {
    expect(monthLabel("2027-01", "en")).toMatch(/January 2027/);
    expect(monthLabel("2027-01", "bm")).toMatch(/Januari 2027/);
  });
});
