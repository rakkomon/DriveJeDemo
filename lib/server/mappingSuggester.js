import {STANDARD_FIELDS} from '../app/exportStandard.js';
import {DATE_FORMATS} from '../app/exportProfiles.js';

// AI-assisted mapping is a SETUP-TIME helper only. It looks at the header row (and up to three fake or blank example
// rows) of a vendor's import template and SUGGESTS a column mapping. A person reviews and approves it; only the
// approved profile is ever used to export, and exports never call this module. Real learner data is never an input:
// the provider receives headers and sanitized examples and nothing else, and examples that look like real
// personal data are refused before any provider is called.
export const MAX_HEADERS = 60, MAX_EXAMPLE_ROWS = 3, MAX_CELL = 100;
const FAKE_IC = /^(\d)\1{5}-?\1{2}-?\1{4}$/, ANY_IC = /\b\d{6}-?\d{2}-?\d{4}\b/, ANY_PHONE = /(?:\+?60|\b0)1\d[-\s]?\d{3,4}[-\s]?\d{4}\b/, EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const FAKE_PHONE = /^(?:\+?60|0)1(\d)\1{7,8}$|^0123456789$|^\+60123456789$/;
// Returns the first example value that looks like a real person's data, or null. Blank and obviously fake values pass.
export function findRealLookingValue(examples) {
  for (const row of examples) for (const cell of row) {
    const v = String(cell).trim(); if (!v) continue;
    const compact = v.replace(/[\s-]/g, '');
    if (EMAIL.test(v) && !/@example\.(?:com|invalid|org)$/i.test(v)) return v;
    if (ANY_IC.test(v) && !FAKE_IC.test(v.match(ANY_IC)[0]) ) return v;
    if ((ANY_PHONE.test(v) || ANY_PHONE.test(compact)) && !FAKE_PHONE.test(compact)) return v;
  }
  return null;
}
export function sanitizeSample({headers, examples = []}) {
  if (!Array.isArray(headers) || !headers.length || headers.length > MAX_HEADERS || headers.some(h => typeof h !== 'string' || !h.trim() || h.length > 80)) return {error: 'invalidRequest'};
  if (!Array.isArray(examples) || examples.length > MAX_EXAMPLE_ROWS || examples.some(r => !Array.isArray(r) || r.length > headers.length || r.some(c => typeof c !== 'string' || c.length > MAX_CELL))) return {error: 'invalidRequest'};
  if (new Set(headers.map(h => h.trim().toLowerCase())).size !== headers.length) return {error: 'invalidRequest'};
  const real = findRealLookingValue(examples); if (real !== null) return {error: 'sampleLooksReal'};
  return {headers: headers.map(h => h.trim()), examples: examples.map(r => headers.map((_, i) => String(r[i] ?? '').trim()))};
}

const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const STATE_CODES = {Johor: 'JHR', Kedah: 'KDH', Kelantan: 'KTN', Melaka: 'MLK', 'Negeri Sembilan': 'NSN', Pahang: 'PHG', Perak: 'PRK', Perlis: 'PLS', 'Pulau Pinang': 'PNG', Sabah: 'SBH', Sarawak: 'SWK', Selangor: 'SEL', Terengganu: 'TRG', 'Kuala Lumpur': 'KUL', Labuan: 'LBN', Putrajaya: 'PJY'};
const RULES = [
  [/^(no )?(rujukan|ruj|ref|learner ref|id pelajar|learner id)\b/, 'learnerRef', .9],
  [/\b(nama|full name|name)\b/, 'fullName', .97], [/\b(no kp|nokp|no k p|ic|mykad|nric|identity|id number|document number|no pasport|passport)\b/, 'documentNumber', .94],
  [/\b(tarikh lahir|tkh lahir|dob|date of birth|birth)\b/, 'dateOfBirth', .96], [/\b(jantina|gender|sex)\b/, 'gender', .88], [/\b(warganegara|nationality|kewarganegaraan)\b/, 'nationality', .9],
  [/\b(telefon|telephone|phone|mobile|hp|no tel)\b/, 'phone', .85], [/\b(emel|e mel|email|e mail)\b/, 'email', .93],
  [/\b(alamat 2|address 2|address line 2)\b/, 'address2', .9], [/\b(alamat|address)\b/, 'address1', .9], [/\b(poskod|postcode|zip)\b/, 'postcode', .99], [/\b(bandar|city|town)\b/, 'city', .92], [/\b(negeri|state)\b/, 'state', .8],
  [/\b(kelas|class|licence class|jenis lesen)\b/, 'licenceClass', .72], [/\b(tarikh daftar|tarikh pendaftaran|enrol)/, 'enrolmentDate', .8], [/\b(peringkat|stage|status)\b/, 'currentStage', .7],
  [/\b(sekolah|school|akademi)\b/, 'school', .85], [/\b(pakej|package)\b/, 'packageCode', .8], [/\b(pengajar|instructor)\b/, 'assignedInstructor', .85],
];
function dateFormatOf(example) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(example)) return 'YYYY-MM-DD'; if (/^\d{2}-\d{2}-\d{4}$/.test(example)) return 'DD-MM-YYYY';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(example)) { const [a, b] = example.split('/').map(Number); return b > 12 ? 'MM/DD/YYYY' : 'DD/MM/YYYY'; } return null;
}
function suggestOne(header, examples) {
  const text = norm(header), rule = RULES.find(([re]) => re.test(text));
  if (!rule) return {header, field: null, transform: {type: 'none'}, confidence: 0};
  const [, field, base] = rule; let transform = {type: 'none'}, confidence = base; const sample = examples.map(r => r).find(v => v) || '';
  if (field === 'fullName') { transform = sample && sample === sample.toUpperCase() ? {type: 'upper'} : {type: 'none'}; }
  if (field === 'documentNumber') transform = {type: 'ic', dashes: /-/.test(sample)};
  if (field === 'postcode') transform = {type: 'text'};
  if (field === 'dateOfBirth' || field === 'enrolmentDate') { const f = dateFormatOf(sample); transform = {type: 'date', format: f || 'DD/MM/YYYY'}; if (!f) confidence = Math.min(confidence, .75); }
  if (field === 'phone') { transform = /^\+/.test(sample) ? {type: 'phone', style: sample.includes(' ') || sample.includes('-') ? 'e164spaced' : 'e164'} : {type: 'phone', style: 'local'}; if (!sample) confidence = Math.min(confidence, .75); }
  if (field === 'gender') { transform = {type: 'map', map: {M: sample === 'L' ? 'L' : 'M', F: sample === 'L' ? 'P' : 'F'}}; confidence = .88; }
  if (field === 'state') { if (/^[A-Za-z]{3}$/.test(sample) && sample === sample.toUpperCase()) { transform = {type: 'map', map: STATE_CODES}; confidence = .71; } else confidence = .8; }
  if (field === 'licenceClass') { transform = {type: 'map', map: {D: sample === 'D' ? 'D' : 'D', DA: sample === 'D' ? 'D' : 'DA', B2: 'B2', BFULL: sample === 'B' ? 'B' : 'B FULL'}}; confidence = .63; }
  return {header, field, transform, confidence: Math.round(confidence * 100) / 100};
}
// The fake provider is deterministic and offline: used on the emulator and in tests. It follows the provider contract.
export const fakeProvider = {name: 'fake', async suggest({headers, examples}) {
  return headers.map((h, i) => suggestOne(h, examples.map(r => r[i] || '')));
}};
// A real provider would call an external service. It is intentionally not implemented in this revision: using one
// needs a PDPA review of cross-border processing and processor terms (open question for the lawyer).
export const unavailableProvider = {name: 'unconfigured', async suggest() { const e = new Error('providerUnavailable'); e.code = 'providerUnavailable'; e.status = 503; throw e; }};
export function providerFor(env = process.env) {
  return (env.FIREBASE_TARGET || 'emulator') === 'emulator' && (env.EXPORT_AI_PROVIDER || 'fake') === 'fake' ? fakeProvider : unavailableProvider;
}
const KNOWN = new Set(STANDARD_FIELDS.map(f => f.key));
export function checkSuggestions(list, headers) {
  return list.length === headers.length && list.every((s, i) => s.header === headers[i] && (s.field === null || KNOWN.has(s.field)) && s.confidence >= 0 && s.confidence <= 1 && (s.transform?.type !== 'date' || DATE_FORMATS.includes(s.transform.format)));
}
