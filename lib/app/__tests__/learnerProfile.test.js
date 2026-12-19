import { normaliseMyMobile, normaliseName, validateLearnerProfile, validateName } from "../learnerProfile";

test.each([
  "Nur Aisyah binti Abdullah", "Muthu a/l Rajan", "Siti a/p Kumar", "Ahmad @ Ali bin Hassan",
  "O'Neil", "Tan Wei-Ling", "D’Arcy", "A. Rahman", " 李 小龍 ", "محمد علي", "José Silva",
  "Jose\u0301 Silva", "  Nur\t\n Aisyah  ", "A-B", "A".repeat(100),
])("accepts the name %s", value => expect(validateName(value)).toBe(true));

test.each([
  "a", "ab", "123", "John123", "<script>alert(1)</script>", "'’--. @/", "A--", "John_Doe",
  "John & Jane", "A😀B", "A".repeat(101), "", "   ", null, 123, "A\u200bB", "\u0301\u0301a",
])("rejects the name %s", value => expect(validateName(value)).toBe(false));

test("normalises whitespace and Unicode before saving", () => {
  expect(normaliseName("  Jose\u0301\t  Silva\n")).toBe("José Silva");
});

test.each([
  ["012-345 6789", "+60123456789"], ["0123456789", "+60123456789"], ["60123456789", "+60123456789"],
  ["+60123456789", "+60123456789"], ["+60 12-345 6789", "+60123456789"],
  ["0101234567", "+60101234567"], ["01112345678", "+601112345678"], ["0131234567", "+60131234567"],
  ["0141234567", "+60141234567"], ["0161234567", "+60161234567"], ["0171234567", "+60171234567"],
  ["0181234567", "+60181234567"], ["0191234567", "+60191234567"], ["  019 123-4567  ", "+60191234567"],
])("normalises %s", (input, expected) => expect(normaliseMyMobile(input)).toBe(expected));

test.each([
  ["0151234567", "phoneNotMobile"], ["+60 15-12345678", "phoneNotMobile"],
  ...["0111234567", "011123456789", "012123456", "01212345678", "0312345678", "061234567",
    "+6512345678", "+441234567890", "+600121234567", "012.123.4567", "(012)1234567", "012abc4567",
    "", null, 121234567, "00123456789", "012123４567"].map(value => [value, "phoneInvalid"]),
])("rejects %s as %s", (phone, code) => {
  expect(normaliseMyMobile(phone)).toBeNull();
  expect(validateLearnerProfile({ fullName: "Nur Aisyah", phone, consentVersion: "v1" }, "v1")).toEqual({ phone: code });
});

test("collects all invalid fields", () => {
  expect(validateLearnerProfile({}, "v1")).toEqual({ fullName: "nameInvalid", phone: "phoneInvalid", consent: "consentRequired" });
});
