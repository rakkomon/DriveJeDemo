import { cheapestPackage, formatRinggit, fromPrice, quote } from "../pricing";
import { SCHOOLS, findSchool } from "../schools";

test("a quote adds a visible 10% service fee to the school's price", () => {
  expect(quote({ schoolPrice: 120000 })).toEqual({ schoolPrice: 120000, serviceFee: 12000, total: 132000, addClass: false });
});

test("the service fee never goes above RM150 for a course", () => {
  expect(quote({ schoolPrice: 150000 })).toMatchObject({ serviceFee: 15000, total: 165000 });
  expect(quote({ schoolPrice: 350000 })).toMatchObject({ serviceFee: 15000, total: 365000 });
});

test("from-price is the cheapest all-in package in the chosen group, or null when none is published", () => {
  expect(fromPrice(findSchool("pmkk"), "car")).toBe(137500);
  expect(fromPrice(findSchool("perfect-driving"), "motorcycle")).toBe(75081);
  expect(fromPrice(findSchool("metro-puchong"), "car")).toBeNull();
});

test("the add-a-class price is used only where the school publishes one", () => {
  const rakan = findSchool("rakan-ehsan");
  const d = cheapestPackage(rakan, "D");
  expect(quote(d).schoolPrice).toBe(184960);
  expect(quote(d, { addClass: true })).toMatchObject({ schoolPrice: 174960, addClass: true });
  expect(fromPrice(rakan, "car", true)).toBe(quote(d, { addClass: true }).total);

  // IKMAS publishes no add-a-class price, so the learner pays the new-licence price and the quote says so.
  const ikmas = cheapestPackage(findSchool("ikmas"), "D");
  expect(quote(ikmas, { addClass: true })).toMatchObject({ schoolPrice: 155000, addClass: false });
});

test("cheapest package picks the lower tier when a school sells several", () => {
  expect(cheapestPackage(findSchool("molek"), "D").name).toBe("Basic");
  expect(cheapestPackage(findSchool("perfect-driving"), "DA").name).toBe("Base");
  expect(cheapestPackage(findSchool("ps-samy"), "DA")).toBeNull();
});

test("formats ringgit without trailing zeros on whole amounts", () => {
  expect(formatRinggit(192500)).toBe("RM1,925");
  expect(formatRinggit(60984)).toBe("RM609.84");
});

test("the seed lists all 19 schools, none live, with real packages only for the 8 that publish them", () => {
  expect(SCHOOLS).toHaveLength(19);
  expect(SCHOOLS.every((s) => s.paymentsLive === false && s.partnerStatus === "pitching")).toBe(true);
  expect(new Set(SCHOOLS.map((s) => s.id)).size).toBe(19);
  const published = SCHOOLS.filter((s) => s.packages.length > 0);
  expect(published.map((s) => s.id).sort()).toEqual(
    ["akademi-memandu-nilai", "ikmas", "molek", "perfect-driving", "pmkk", "ps-samy", "rakan-ehsan", "shah-bandar"]
  );
  expect(published.every((s) => s.sources.length > 0)).toBe(true);
});
