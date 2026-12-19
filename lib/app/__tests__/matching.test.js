import { rankSchools } from "../matching";
import { SCHOOLS } from "../schools";

const base = { licenceClass: "D", areas: [], priorities: [], schedule: [], budgetMax: null };

test("only schools publishing a package for the chosen licence are ranked", () => {
  const ranked = rankSchools(SCHOOLS, { ...base, licenceClass: "BFULL" });
  expect(ranked.every(({ pkg }) => pkg.licenceClass === "BFULL")).toBe(true);
  expect(ranked.some(({ school }) => school.id === "ikmas" || school.id === "metro-puchong")).toBe(false);
});

test("schools in the learner's area come first", () => {
  const ranked = rankSchools(SCHOOLS, { ...base, areas: ["Puchong"] });
  expect(ranked.slice(0, 1).map(({ school }) => school.area)).toEqual(["Puchong"]);
  expect(ranked[0].reasons).toContain("inArea");
});

test("prioritising price puts the cheapest first and labels it", () => {
  const ranked = rankSchools(SCHOOLS, { ...base, priorities: ["price"] });
  expect(ranked[0].school.id).toBe("pmkk");
  expect(ranked[0].reasons).toContain("lowestPrice");
});

test("a high rating from few reviews does not beat a slightly lower one from thousands", () => {
  const ranked = rankSchools(SCHOOLS, { ...base, priorities: ["rating"] });
  const top = ranked.find(({ reasons }) => reasons.includes("topRated"));
  expect(top.school.id).toBe("ps-samy");
});

test("over-budget schools sink below those within budget", () => {
  const ranked = rankSchools(SCHOOLS, { ...base, budgetMax: 150000 });
  const firstOver = ranked.findIndex(({ withinBudget }) => !withinBudget);
  expect(ranked.slice(firstOver).every(({ withinBudget }) => !withinBudget)).toBe(true);
});
