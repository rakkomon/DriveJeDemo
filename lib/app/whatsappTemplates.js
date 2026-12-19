// WhatsApp message templates the office can send from the portal (opened in wa.me, sent by the office's own phone).
// Each template exists in Bahasa Malaysia and English; the learner's registration language picks one (default BM).
// Only the template ID is ever audited: never the phone number or the message text.
export const WHATSAPP_TEMPLATES = ['bookingAccepted', 'finishRegistration', 'stagePayable', 'kpp01Reminder'];
export const KPP01_HOURS = '10:00–16:00';
export const templateLanguage = language => (language === 'en' ? 'en' : 'ms');

const TEXT = {
  ms: {
    bookingAccepted: v => `Hai ${v.name}, ${v.school} telah menerima tempahan anda. Sila lengkapkan pendaftaran anda di sini: ${v.link}`,
    finishRegistration: v => `Hai ${v.name}, peringatan daripada ${v.school}: sila lengkapkan pendaftaran anda supaya tempat anda dapat disahkan: ${v.link}`,
    stagePayable: v => `Hai ${v.name}, bayaran ${v.stage} anda sebanyak ${v.amount} kepada ${v.school} kini perlu dibayar. Sila hubungi pejabat untuk membuat bayaran.`,
    kpp01Reminder: v => `Hai ${v.name}, peringatan: kelas KPP01 anda di ${v.school} adalah pada ${v.date}, ${KPP01_HOURS}, di ${v.address}. Sila hadir tepat pada masanya.`,
    stage: (n, trigger) => `Peringkat ${n}` + (trigger ? ` (${trigger})` : ''),
  },
  en: {
    bookingAccepted: v => `Hi ${v.name}, ${v.school} has accepted your booking. Please complete your registration here: ${v.link}`,
    finishRegistration: v => `Hi ${v.name}, a reminder from ${v.school}: please finish your registration so we can confirm your place: ${v.link}`,
    stagePayable: v => `Hi ${v.name}, your ${v.stage} payment of ${v.amount} to ${v.school} is now payable. Please contact the office to arrange payment.`,
    kpp01Reminder: v => `Hi ${v.name}, reminder: your KPP01 class at ${v.school} is on ${v.date}, ${KPP01_HOURS}, at ${v.address}. Please arrive on time.`,
    stage: (n, trigger) => `Stage ${n}` + (trigger ? ` (${trigger})` : ''),
  },
};
const NEEDS = {bookingAccepted: ['link'], finishRegistration: ['link'], stagePayable: ['stageNumber', 'amountSen'], kpp01Reminder: ['classStart', 'address']};

export const formatRM = sen => 'RM' + (sen / 100).toLocaleString('en-MY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
export const classDate = (start, language) => new Intl.DateTimeFormat(language === 'en' ? 'en-MY' : 'ms-MY',
  {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur'}).format(new Date(start));

// templateId, language ('ms' | 'en', anything else is BM) and the values the template needs; throws if one is missing.
export function whatsappMessage(templateId, language, values) {
  if (!WHATSAPP_TEMPLATES.includes(templateId)) throw Error('unknownTemplate');
  const lang = templateLanguage(language), text = TEXT[lang];
  for (const key of ['name', 'school', ...NEEDS[templateId]]) if (values[key] === undefined || values[key] === null || values[key] === '') throw Error('templateValueMissing');
  return text[templateId]({
    name: values.name, school: values.school, link: values.link, address: values.address,
    stage: templateId === 'stagePayable' ? text.stage(values.stageNumber, values.trigger) : undefined,
    amount: templateId === 'stagePayable' ? formatRM(values.amountSen) : undefined,
    date: templateId === 'kpp01Reminder' ? classDate(values.classStart, lang) : undefined,
  });
}
