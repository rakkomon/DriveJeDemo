import { checkSuggestions, fakeProvider, findRealLookingValue, providerFor, sanitizeSample, unavailableProvider } from "../mappingSuggester";
const headers = ["Nama Penuh", "No. KP", "Tarikh Lahir", "Jantina", "No. Telefon", "Poskod", "Negeri", "Kelas", "Kod Cawangan"];
const examples = [["AHMAD BIN ABU", "000000-00-0000", "01/01/2000", "L", "0123456789", "00000", "SEL", "D", "X1"]];
test("real-looking personal data in an example is refused before any provider is called; blank and fake values pass", () => {
  for (const real of ["900101-01-5544", "900101015544", "+60 12-9876543", "0198765432", "aina@gmail.com"]) expect(findRealLookingValue([[real]])).toBe(real);
  expect(findRealLookingValue([["000000-00-0000", "0123456789", "+60123456789", "fake@example.com", "", "AHMAD BIN ABU"]])).toBeNull();
  expect(sanitizeSample({ headers: ["No. KP"], examples: [["900101-01-5544"]] })).toEqual({ error: "sampleLooksReal" });
  expect(sanitizeSample({ headers, examples })).toMatchObject({ headers });
});
test("a sample is bounded and well formed: headers required, at most 3 example rows, unique headers, short cells", () => {
  expect(sanitizeSample({ headers: [] }).error).toBe("invalidRequest"); expect(sanitizeSample({ headers: ["A", "a"] }).error).toBe("invalidRequest"); expect(sanitizeSample({ headers: ["A"], examples: [[""], [""], [""], [""]] }).error).toBe("invalidRequest");
  expect(sanitizeSample({ headers: ["A"], examples: [["x".repeat(101)]] }).error).toBe("invalidRequest"); expect(sanitizeSample({ headers: ["A"], examples: [["a", "b"]] }).error).toBe("invalidRequest"); expect(sanitizeSample({ headers: Array.from({ length: 61 }, (_, i) => "H" + i) }).error).toBe("invalidRequest");
});
test("the fake provider suggests a field, transform and confidence per column, and flags what it cannot map", async () => {
  const sample = sanitizeSample({ headers, examples }), list = await fakeProvider.suggest(sample);
  expect(checkSuggestions(list, sample.headers)).toBe(true);
  const by = Object.fromEntries(list.map(s => [s.header, s]));
  expect(by["Nama Penuh"]).toMatchObject({ field: "fullName", transform: { type: "upper" }, confidence: .97 });
  expect(by["No. KP"]).toMatchObject({ field: "documentNumber", transform: { type: "ic", dashes: true } });
  expect(by["Tarikh Lahir"]).toMatchObject({ field: "dateOfBirth", transform: { type: "date", format: "DD/MM/YYYY" }, confidence: .96 });
  expect(by["Jantina"].transform).toEqual({ type: "map", map: { M: "L", F: "P" } });
  expect(by["No. Telefon"].transform).toEqual({ type: "phone", style: "local" }); expect(by["Poskod"]).toMatchObject({ field: "postcode", confidence: .99 });
  expect(by["Negeri"]).toMatchObject({ field: "state", confidence: .71 }); expect(by["Negeri"].transform.map.Selangor).toBe("SEL");
  expect(by["Kelas"].confidence).toBeLessThan(.7);                                    // low confidence is shown, never hidden
  expect(by["Kod Cawangan"]).toEqual({ header: "Kod Cawangan", field: null, transform: { type: "none" }, confidence: 0 });
  expect(await fakeProvider.suggest({ headers: ["Tarikh Lahir"], examples: [["31/12/1999"]] })).toEqual([{ header: "Tarikh Lahir", field: "dateOfBirth", transform: { type: "date", format: "DD/MM/YYYY" }, confidence: .96 }]);
  expect((await fakeProvider.suggest({ headers: ["Tarikh Lahir"], examples: [[""]] }))[0].confidence).toBeLessThanOrEqual(.75);
});
test("only the fake provider runs, and only on the emulator; anything else is unavailable", async () => {
  expect(providerFor({ FIREBASE_TARGET: "emulator" })).toBe(fakeProvider); expect(providerFor({})).toBe(fakeProvider);
  expect(providerFor({ FIREBASE_TARGET: "staging" })).toBe(unavailableProvider); expect(providerFor({ FIREBASE_TARGET: "production", EXPORT_AI_PROVIDER: "fake" })).toBe(unavailableProvider); expect(providerFor({ EXPORT_AI_PROVIDER: "openai" })).toBe(unavailableProvider);
  await expect(unavailableProvider.suggest({})).rejects.toMatchObject({ code: "providerUnavailable" });
});
test("a provider answer that does not match the headers or uses unknown fields is rejected", () => {
  expect(checkSuggestions([{ header: "A", field: "fullName", transform: { type: "none" }, confidence: .5 }], ["B"])).toBe(false);
  expect(checkSuggestions([{ header: "A", field: "passwordHash", transform: { type: "none" }, confidence: .5 }], ["A"])).toBe(false);
  expect(checkSuggestions([{ header: "A", field: "fullName", transform: { type: "none" }, confidence: 1.5 }], ["A"])).toBe(false);
});
