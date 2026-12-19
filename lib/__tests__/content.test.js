import { content } from "../content";

test("bm exposes the same set of keys as en", () => {
  expect(Object.keys(content.bm).sort()).toEqual(Object.keys(content.en).sort());
});
