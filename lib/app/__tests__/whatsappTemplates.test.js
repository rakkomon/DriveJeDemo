import {WHATSAPP_TEMPLATES, formatRM, templateLanguage, whatsappMessage} from "../whatsappTemplates";

const base = {name: "Aina", school: "Metro Driving Academy (Puchong)"};
const link = "https://www.driveje.com/app/registration?id=abc";
const values = {
  bookingAccepted: {...base, link},
  finishRegistration: {...base, link},
  stagePayable: {...base, stageNumber: 2, trigger: "After LDL", amountSen: 132300},
  kpp01Reminder: {...base, classStart: "2026-11-28T02:00:00Z", address: "12, Jalan Kenari 5, Puchong"},
};

test("every template exists in BM and English and has no unfilled placeholder", () => {
  for (const id of WHATSAPP_TEMPLATES) for (const language of ["ms", "en"]) {
    const text = whatsappMessage(id, language, values[id]);
    expect(text).toContain("Aina"); expect(text).toContain("Metro Driving Academy (Puchong)");
    expect(text).not.toMatch(/undefined|null|\{|\}/);
  }
});

test("booking accepted and finish registration carry the registration link", () => {
  expect(whatsappMessage("bookingAccepted", "en", values.bookingAccepted)).toBe(`Hi Aina, Metro Driving Academy (Puchong) has accepted your booking. Please complete your registration here: ${link}`);
  expect(whatsappMessage("bookingAccepted", "ms", values.bookingAccepted)).toBe(`Hai Aina, Metro Driving Academy (Puchong) telah menerima tempahan anda. Sila lengkapkan pendaftaran anda di sini: ${link}`);
  expect(whatsappMessage("finishRegistration", "en", values.finishRegistration)).toContain("please finish your registration");
  expect(whatsappMessage("finishRegistration", "ms", values.finishRegistration)).toContain("sila lengkapkan pendaftaran anda");
  for (const language of ["ms", "en"]) expect(whatsappMessage("finishRegistration", language, values.finishRegistration).endsWith(link)).toBe(true);
});

test("stage payable names the stage and the exact RM amount", () => {
  expect(whatsappMessage("stagePayable", "en", values.stagePayable)).toBe("Hi Aina, your Stage 2 (After LDL) payment of RM1,323.00 to Metro Driving Academy (Puchong) is now payable. Please contact the office to arrange payment.");
  expect(whatsappMessage("stagePayable", "ms", values.stagePayable)).toBe("Hai Aina, bayaran Peringkat 2 (After LDL) anda sebanyak RM1,323.00 kepada Metro Driving Academy (Puchong) kini perlu dibayar. Sila hubungi pejabat untuk membuat bayaran.");
  expect(formatRM(1655100)).toBe("RM16,551.00");
});

test("KPP01 reminder gives the Malaysian date, 10:00–16:00 and the school's address", () => {
  const en = whatsappMessage("kpp01Reminder", "en", values.kpp01Reminder), ms = whatsappMessage("kpp01Reminder", "ms", values.kpp01Reminder);
  expect(en).toBe("Hi Aina, reminder: your KPP01 class at Metro Driving Academy (Puchong) is on Saturday, 28 November 2026, 10:00–16:00, at 12, Jalan Kenari 5, Puchong. Please arrive on time.");
  expect(ms).toContain("Sabtu"); expect(ms).toContain("28 November 2026"); expect(ms).toContain("10:00–16:00"); expect(ms).toContain("12, Jalan Kenari 5, Puchong");
  // 23:30 UTC on Friday is already Saturday in Malaysia.
  expect(whatsappMessage("kpp01Reminder", "en", {...values.kpp01Reminder, classStart: "2026-11-27T23:30:00Z"})).toContain("Saturday, 28 November 2026");
});

test("language defaults to BM, and a missing value or unknown template is refused", () => {
  expect(templateLanguage(undefined)).toBe("ms"); expect(templateLanguage("zh")).toBe("ms"); expect(templateLanguage("en")).toBe("en");
  expect(whatsappMessage("finishRegistration", null, values.finishRegistration)).toMatch(/^Hai Aina/);
  expect(() => whatsappMessage("finishRegistration", "en", {...base})).toThrow("templateValueMissing");
  expect(() => whatsappMessage("stagePayable", "en", {...base, stageNumber: 1})).toThrow("templateValueMissing");
  expect(() => whatsappMessage("promo", "en", base)).toThrow("unknownTemplate");
});
