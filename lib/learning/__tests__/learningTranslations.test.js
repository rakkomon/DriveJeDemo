import { learningTranslations } from "../learningTranslations";

test("Learning Hub English and BM dictionaries have identical keys", () => {
  expect(Object.keys(learningTranslations.en).sort()).toEqual(
    Object.keys(learningTranslations.bm).sort()
  );
});

test("Learning Hub translations never silently fall back to an untranslated key", () => {
  for (const dictionary of Object.values(learningTranslations)) {
    for (const [key, value] of Object.entries(dictionary)) {
      expect(value).not.toBe(key);
      expect(value.trim()).not.toBe("");
    }
  }
});
