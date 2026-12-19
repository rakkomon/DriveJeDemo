// Export profiles: which standard fields, column names, order and transforms a school's system needs.
// Exports are deterministic: the same data and the same approved profile always give the same file. No AI runs here.
import { STANDARD_FIELDS, canonicalField, fieldByKey, isKnownField, isSensitiveField } from './exportStandard.js';

export const DATE_FORMATS = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'DD-MM-YYYY'];
export const TRANSFORM_TYPES = ['none', 'upper', 'title', 'date', 'ic', 'phone', 'map', 'text'];
export const PHONE_STYLES = ['e164', 'e164spaced', 'local'];
const MAX_MAP_ENTRIES = 100;

export function validateTransform(transform) {
  if (transform === undefined || transform === null) return { type: 'none' };
  if (typeof transform !== 'object' || Array.isArray(transform) || !TRANSFORM_TYPES.includes(transform.type)) return null;
  const allowed = { none: [], text: [], upper: [], title: [], date: ['format'], ic: ['dashes'], phone: ['style'], map: ['map'] }[transform.type];
  if (Object.keys(transform).some(k => k !== 'type' && !allowed.includes(k))) return null;
  if (transform.type === 'date' && !DATE_FORMATS.includes(transform.format)) return null;
  if (transform.type === 'ic' && typeof transform.dashes !== 'boolean') return null;
  if (transform.type === 'phone' && !PHONE_STYLES.includes(transform.style)) return null;
  if (transform.type === 'map') {
    const m = transform.map;
    if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
    const entries = Object.entries(m);
    if (!entries.length || entries.length > MAX_MAP_ENTRIES || entries.some(([k, v]) => typeof k !== 'string' || typeof v !== 'string' || k.length > 100 || v.length > 100 || /[\r\n]/.test(v))) return null;
  }
  return { ...transform };
}
const titleCase = s => s.toLowerCase().replace(/(^|[\s'(-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
function formatDate(value, format) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value); if (!m) return null;
  const parsed = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) return null;
  const [, y, mo, d] = m; return { 'YYYY-MM-DD': `${y}-${mo}-${d}`, 'DD/MM/YYYY': `${d}/${mo}/${y}`, 'MM/DD/YYYY': `${mo}/${d}/${y}`, 'DD-MM-YYYY': `${d}-${mo}-${y}` }[format];
}
function formatPhone(value, style) {
  const digits = value.replace(/\D/g, ''); if (!/^\+/.test(value) || !digits) return null;
  if (style === 'e164') return `+${digits}`;
  if (style === 'local') return digits.startsWith('60') ? `0${digits.slice(2)}` : null;
  return digits.startsWith('60') ? `+60 ${digits.slice(2, 4)}-${digits.slice(4, 7)} ${digits.slice(7)}`.trim() : `+${digits}`;
}
// Applies one column's transform. Returns {value} or {error} where error is 'unmapped' | 'badDate' | 'badPhone'.
export function applyTransform(value, transform = { type: 'none' }) {
  const v = value === undefined || value === null ? '' : String(value);
  if (v === '') return { value: '' };
  switch (transform.type) {
    case 'upper': return { value: v.toUpperCase() };
    case 'title': return { value: titleCase(v) };
    case 'date': { const out = formatDate(v, transform.format); return out === null ? { error: 'badDate' } : { value: out }; }
    case 'ic': { const d = v.replace(/[- ]/g, ''); return /^\d{12}$/.test(d) ? { value: transform.dashes ? `${d.slice(0, 6)}-${d.slice(6, 8)}-${d.slice(8)}` : d } : { value: v }; }
    case 'phone': { const out = formatPhone(v, transform.style); return out === null ? { error: 'badPhone' } : { value: out }; }
    case 'map': { const hit = Object.entries(transform.map).find(([k]) => k.toLowerCase() === v.toLowerCase()); return hit ? { value: hit[1] } : { error: 'unmapped' }; }
    default: return { value: v };
  }
}
// Formula injection: a cell that starts with = + - @ (or a tab/CR) can run as a formula when opened in Excel.
// Such values are written with a single-quote prefix. A real phone number such as +60123456789 or +60 12-345 6789
// is recognised and left alone.
const SAFE_PLUS_PHONE = /^\+[1-9][\d -]{7,20}$/;
export function escapeFormula(value) {
  const v = String(value ?? '');
  return /^(?:[\t\r\n]|\s*[=+\-@])/.test(v) && !SAFE_PLUS_PHONE.test(v) ? `'${v}` : v;
}

// Renders one learner for a profile. `columns` may be pre-filtered (for example without sensitive fields).
export function renderRecord(columns, record) {
  const cells = [], issues = [];
  for (const column of columns) {
    const raw = record[column.field] ?? record[canonicalField(column.field)] ?? '';
    const out = applyTransform(raw, column.transform || { type: 'none' });
    if (out.error) { issues.push({ field: column.field, header: column.header, code: out.error, value: undefined }); cells.push(''); continue; }
    const text = out.value;
    const limit = column.maxLength || fieldByKey(canonicalField(column.field))?.maxLength || 500;
    if (text.length > Math.max(limit, column.transform?.type === 'date' ? 10 : 0)) issues.push({ field: column.field, header: column.header, code: 'tooLong' });
    cells.push(escapeFormula(text));
  }
  return { cells, issues };
}
export const sensitiveColumns = columns => columns.filter(c => isSensitiveField(c.field));
export function dropSensitive(columns) { return columns.filter(c => !isSensitiveField(c.field)); }

// Header check: the vendor's own template headers against the headers of the approved profile. Any difference blocks.
export function headerCheck(approvedHeaders, providedHeaders) {
  const clean = list => list.map(h => String(h).trim());
  const a = clean(approvedHeaders), b = clean(providedHeaders);
  const missing = a.filter(h => !b.includes(h)), extra = b.filter(h => !a.includes(h));
  const reordered = !missing.length && !extra.length && (a.length !== b.length || a.some((h, i) => b[i] !== h));
  return { ok: !missing.length && !extra.length && !reordered, missing, extra, reordered };
}

const col = (field, header, transform, extra = {}) => ({ field, header, transform: transform || { type: 'none' }, ...extra });
const DATE = { type: 'date', format: 'DD/MM/YYYY' };
const STANDARD_COLUMNS = [
  col('learnerRef', 'Learner ref', { type: 'text' }), col('fullName', 'Full name', { type: 'upper' }), col('documentType', 'Document type'), col('documentNumber', 'Document number', { type: 'ic', dashes: false }),
  col('dateOfBirth', 'Date of birth', DATE), col('gender', 'Gender'), col('nationality', 'Nationality'), col('phone', 'Phone', { type: 'phone', style: 'e164spaced' }), col('email', 'Email'),
  col('address1', 'Address 1'), col('address2', 'Address 2'), col('postcode', 'Postcode', { type: 'text' }), col('city', 'City'), col('state', 'State'),
  col('school', 'School'), col('licenceClass', 'Licence class'), col('packageCode', 'Package code'), col('packageVersion', 'Package version'), col('enrolmentDate', 'Enrolment date', DATE), col('currentStage', 'Current stage'),
  col('kpp01ClassDate', 'KPP01 class date', DATE), col('computerTestDate', 'Computer test date', DATE), col('computerTestResult', 'Computer test result'), col('ldlNumber', 'LDL number'), col('ldlIssuedOn', 'LDL issue date', DATE), col('ldlExpiresOn', 'LDL expiry date', DATE),
  col('kpp02Hours', 'KPP02 hours'), col('kpp03Hours', 'KPP03 hours'), col('qtiDate', 'QTI date', DATE), col('jpjTestDate', 'JPJ test date', DATE), col('jpjTestResult', 'JPJ test result'), col('pdlDate', 'PDL date', DATE),
  col('amountDueSen', 'Total due (sen)'), col('amountPaidSen', 'Total paid (sen)'), col('assignedInstructor', 'Instructor'), col('officeNotes', 'Office notes'),
];
// Built-in profiles. MyDiims stays a draft until Metro supplies a sample file (TO_CONFIRM); it cannot be generated.
export const BUILT_IN_PROFILES = [
  { id: 'driveje-standard-xlsx', name: 'DriveJe Standard (XLSX)', format: 'xlsx', version: 'v1', status: 'approved', columns: STANDARD_COLUMNS },
  { id: 'driveje-standard-csv', name: 'DriveJe Standard (CSV, UTF-8)', format: 'csv', version: 'v1', status: 'approved', columns: STANDARD_COLUMNS.map(c => c.field === 'dateOfBirth' || c.transform?.type === 'date' ? { ...c, transform: { type: 'date', format: 'YYYY-MM-DD' } } : c) },
  { id: 'registration-sheet-pdf', name: 'Registration sheet (PDF, one per learner)', format: 'pdf', version: 'v1', status: 'approved', columns: STANDARD_COLUMNS.filter(c => ['learnerRef', 'fullName', 'documentType', 'documentNumber', 'dateOfBirth', 'phone', 'address1', 'postcode', 'state', 'school', 'licenceClass', 'currentStage', 'enrolmentDate'].includes(c.field)) },
  { id: 'mydiims-draft', name: 'MyDiims (draft)', format: 'xlsx', version: 'draft', status: 'draft', columns: [], note: 'needsSample' },
];
export const profileById = id => BUILT_IN_PROFILES.find(p => p.id === id) || null;
export const NOT_TRACKED_FIELDS = STANDARD_FIELDS.filter(x => !x.tracked).map(x => x.key);
export { isKnownField };
