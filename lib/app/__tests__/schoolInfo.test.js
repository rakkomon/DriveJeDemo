import { directionsUrl, homeRows, initials, malaysiaClock, nearbySchools, openStatus } from "../schoolInfo";
import { SCHOOLS, findSchool } from "../schools";

// 6 Oct 2026 is a Tuesday. Times are given in UTC; Malaysia is UTC+8.
const at = (malaysiaHour, minute = 0, date = 6) => new Date(Date.UTC(2026, 9, date, malaysiaHour - 8, minute));

test("reads the day and time in Malaysia regardless of the visitor's time zone", () => {
  expect(malaysiaClock(at(9, 15))).toEqual({ day: 2, minutes: 555 });
});

test("open now uses the school's published hours", () => {
  const hours = findSchool("akademi-memandu-nilai").hours;
  expect(openStatus(hours, at(10))).toEqual({ open: true, closesAt: "18:30" });
  expect(openStatus(hours, at(6))).toEqual({ open: false, opensAt: "07:30", opensDay: 2 });
  expect(openStatus(hours, at(20))).toEqual({ open: false, opensAt: "07:30", opensDay: 3 });
  // Sunday closes earlier.
  expect(openStatus(hours, at(18, 0, 4))).toEqual({ open: false, opensAt: "07:30", opensDay: 1 });
  expect(openStatus(findSchool("molek").hours, at(10))).toBeNull();
});

test("nearby schools are the closest others, never the school itself", () => {
  const nearby = nearbySchools(findSchool("perfect-driving"), SCHOOLS);
  expect(nearby).toHaveLength(4);
  expect(nearby[0].id).toBe("metro-puchong");
  expect(nearby.map((s) => s.id)).not.toContain("perfect-driving");
});

test("directions open Google Maps searching the school's name and address", () => {
  expect(directionsUrl(findSchool("pmkk"))).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Pusat%20Memandu/);
});

test("home rows come from real data and drop rows with fewer than two schools", () => {
  const rows = homeRows(SCHOOLS);
  const byKey = Object.fromEntries(rows.map((row) => [row.key, row]));
  expect(byKey["best-value"].schools[0].id).toBe("pmkk");
  expect(byKey.bookable.schools).toHaveLength(8);
  expect(byKey.tiers.schools.map((s) => s.id).sort()).toEqual(["molek", "perfect-driving"]);
  expect(byKey["area-Shah Alam"].schools).toHaveLength(3);
  expect(rows.every((row) => row.schools.length >= 2)).toBe(true);
});

test("placeholder initials skip generic words", () => {
  expect(initials("Pusat Latihan Memandu Shah Bandar")).toBe("SB");
  expect(initials("Metro Driving Academy (Puchong)")).toBe("M");
  expect(initials("IKMAS Driving Institute")).toBe("IKMAS");
});
