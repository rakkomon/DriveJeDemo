// DriveJe Standard Learner Record, version 1.
// One canonical, versioned field list held by DriveJe. Every export is produced from it; an export profile only
// chooses columns, names, order and transforms. Field definitions are published in
// docs/architecture/export-standard-v1.md and as a JSON Schema (standardJsonSchema) for the Flutter app and vendors.
export const STANDARD_VERSION = '1';
const f = (group, key, label, type, extra = {}) => ({ group, key, label, type, tracked: true, sensitive: false, maxLength: 200, ...extra });
export const STANDARD_FIELDS = [
  f('identity', 'learnerRef', 'Learner reference', 'string', { maxLength: 128, description: 'Stable DriveJe ID. Never reused. Sent in every row so a vendor can spot duplicates.' }),
  f('identity', 'fullName', 'Full name (as on the document)', 'string', { maxLength: 100 }),
  f('identity', 'documentType', 'Document type', 'enum', { allowed: ['ic', 'passport'], maxLength: 8 }),
  f('identity', 'documentNumber', 'Document number (IC or passport)', 'string', { sensitive: true, maxLength: 20, description: 'Restricted. Off by default; needs an administrator, a recent sign-in, a stated reason and is audited.' }),
  f('identity', 'dateOfBirth', 'Date of birth', 'date', { sensitive: true, maxLength: 10, description: 'ISO 8601 date in the standard. Profiles choose a display format.' }),
  f('identity', 'gender', 'Gender', 'enum', { allowed: ['M', 'F'], tracked: false, maxLength: 1, description: 'Reserved. Not collected yet.' }),
  f('identity', 'nationality', 'Nationality', 'string', { tracked: false, maxLength: 60, description: 'Reserved. Not collected yet.' }),
  f('contact', 'phone', 'Phone', 'phone', { maxLength: 20, description: 'E.164, e.g. +60123456789.' }),
  f('contact', 'email', 'Email', 'string', { tracked: false, maxLength: 254, description: 'Reserved. Not collected yet.' }),
  f('contact', 'address1', 'Address line 1', 'string', { sensitive: true, maxLength: 500, description: 'The residential address as entered (one line).' }),
  f('contact', 'address2', 'Address line 2', 'string', { sensitive: true, tracked: false, maxLength: 200, description: 'Reserved. Not collected yet.' }),
  f('contact', 'postcode', 'Postcode', 'string', { maxLength: 5, description: 'Five digits. Always text, never a number: leading zeros matter.' }),
  f('contact', 'city', 'City', 'string', { tracked: false, maxLength: 100, description: 'Reserved. Not collected yet.' }),
  f('contact', 'state', 'State', 'string', { maxLength: 60 }),
  f('course', 'school', 'School', 'string', { maxLength: 100 }),
  f('course', 'licenceClass', 'Licence class', 'enum', { allowed: ['D', 'DA', 'B2', 'BFULL'], maxLength: 8 }),
  f('course', 'packageCode', 'Package code', 'string', { maxLength: 128 }),
  f('course', 'packageVersion', 'Package version', 'string', { maxLength: 128 }),
  f('course', 'enrolmentDate', 'Enrolment date', 'date', { maxLength: 10 }),
  f('course', 'currentStage', 'Current stage', 'enum', { allowed: ['registered', 'kpp01_theory', 'kpp01_computer', 'ldl', 'kpp02', 'kpp03', 'qti', 'jpj', 'pdl', 'retake'], maxLength: 20 }),
  f('milestones', 'kpp01ClassDate', 'KPP01 class date', 'date', { maxLength: 10 }),
  f('milestones', 'computerTestDate', 'Computer test date', 'date', { maxLength: 10 }),
  f('milestones', 'computerTestResult', 'Computer test result', 'enum', { allowed: ['passed', 'failed'], maxLength: 8 }),
  f('milestones', 'ldlNumber', 'LDL number', 'string', { maxLength: 30 }),
  f('milestones', 'ldlIssuedOn', 'LDL issue date', 'date', { maxLength: 10 }),
  f('milestones', 'ldlExpiresOn', 'LDL expiry date', 'date', { maxLength: 10 }),
  f('milestones', 'kpp02Hours', 'KPP02 hours logged', 'decimal', { maxLength: 8 }),
  f('milestones', 'kpp03Hours', 'KPP03 hours logged', 'decimal', { maxLength: 8 }),
  f('milestones', 'qtiDate', 'Pre-test / QTI date', 'date', { tracked: false, maxLength: 10, description: 'Reserved. Not recorded separately yet.' }),
  f('milestones', 'jpjTestDate', 'JPJ test date', 'date', { maxLength: 10 }),
  f('milestones', 'jpjTestResult', 'JPJ test result', 'enum', { allowed: ['passed', 'failed'], maxLength: 8 }),
  f('milestones', 'pdlDate', 'PDL date', 'date', { tracked: false, maxLength: 10, description: 'Reserved. Completion is recorded, the licence date is not yet.' }),
  f('money', 'amountDueSen', 'Total due (sen)', 'integer', { maxLength: 12, description: 'Summary only, integer sen, SST included.' }),
  f('money', 'amountPaidSen', 'Total paid (sen)', 'integer', { maxLength: 12, description: 'Summary only, integer sen, net of reversals.' }),
  f('other', 'assignedInstructor', 'Assigned instructor', 'string', { tracked: false, maxLength: 100, description: 'Reserved. Not recorded yet.' }),
  f('other', 'officeNotes', 'Office notes', 'string', { tracked: false, maxLength: 500, description: 'Reserved. Free text is deliberately not exported.' }),
];
export const STANDARD_KEYS = STANDARD_FIELDS.map(x => x.key);
export const fieldByKey = key => STANDARD_FIELDS.find(x => x.key === key) || null;
// Columns older mappings used. They keep working and mean the same thing.
export const LEGACY_FIELD_ALIASES = { enrolmentId: 'learnerRef', address: 'address1', stage: 'currentStage' };
export const canonicalField = key => LEGACY_FIELD_ALIASES[key] || key;
// A profile column may also use the joined address (line 1 and 2 as one cell).
export const PSEUDO_FIELDS = ['addressJoined', 'blank']; // `blank` is an always-empty column, for vendor columns DriveJe has no data for
export const isKnownField = key => STANDARD_KEYS.includes(canonicalField(key)) || PSEUDO_FIELDS.includes(key);
export const isSensitiveField = key => key === 'addressJoined' || Boolean(fieldByKey(canonicalField(key))?.sensitive);

const iso = v => { const d = v?.toDate?.() || (v ? new Date(v) : null); return d && Number.isFinite(+d) ? new Date(+d + 8 * 3600000).toISOString().slice(0, 10) : ''; };
const hours = minutes => Number.isFinite(minutes) && minutes > 0 ? String(Math.round(minutes / 60 * 100) / 100) : '';
// Builds one standard record. Anything DriveJe does not record yet is an empty string, never a guess.
export function buildStandardRecord({ id, enrolment = {}, values = {}, schoolName = '', paidSen = 0 }) {
  const stages = Array.isArray(enrolment.snapshot?.stages) ? enrolment.snapshot.stages : [];
  const tests = enrolment.tests || {};
  const record = {
    learnerRef: id, fullName: values.fullName || enrolment.learner?.fullName || '', documentType: values.documentType || '', documentNumber: values.documentNumber || '', dateOfBirth: values.dateOfBirth || '', gender: '', nationality: '',
    phone: (values.phone || '').replace(/[ -]/g, ''), email: '', address1: values.address || '', address2: '', postcode: values.postcode || '', city: '', state: values.state || '',
    school: schoolName, licenceClass: enrolment.licenceClass || enrolment.snapshot?.licenceClass || '', packageCode: enrolment.snapshot?.packageId || '', packageVersion: enrolment.snapshot?.packageVersionId || '', enrolmentDate: iso(enrolment.createdAt), currentStage: enrolment.currentStage || 'registered',
    kpp01ClassDate: iso(enrolment.intakeStart), computerTestDate: tests.kpp01_computer?.occurredOn || '', computerTestResult: tests.kpp01_computer?.result || '', ldlNumber: enrolment.ldl?.number || '', ldlIssuedOn: enrolment.ldl?.issuedOn || '', ldlExpiresOn: enrolment.ldl?.expiresOn || '',
    kpp02Hours: hours(enrolment.hours?.kpp02), kpp03Hours: hours(enrolment.hours?.kpp03), qtiDate: '', jpjTestDate: tests.jpj?.occurredOn || '', jpjTestResult: tests.jpj?.result || '', pdlDate: '',
    amountDueSen: stages.length ? String(stages.reduce((n, s) => n + (Number.isSafeInteger(s.amountSen) ? s.amountSen : 0), 0)) : '', amountPaidSen: stages.length ? String(paidSen) : '', assignedInstructor: '', officeNotes: '',
  };
  record.addressJoined = [record.address1, record.address2].filter(Boolean).join(', ');
  for (const [legacy, key] of Object.entries(LEGACY_FIELD_ALIASES)) record[legacy] = record[key];
  return record;
}
export function standardJsonSchema() {
  const typeOf = x => x.type === 'integer' ? { type: 'string', pattern: '^\\d+$' } : x.type === 'decimal' ? { type: 'string', pattern: '^\\d+(\\.\\d+)?$' } : x.type === 'date' ? { type: 'string', pattern: '^(\\d{4}-\\d{2}-\\d{2})?$' } : x.type === 'phone' ? { type: 'string', pattern: '^(\\+[1-9]\\d{7,14})?$' } : x.type === 'enum' ? { type: 'string', enum: ['', ...x.allowed] } : { type: 'string' };
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'https://driveje.com/schemas/learner-record/v1.json', title: 'DriveJe Standard Learner Record', version: STANDARD_VERSION, type: 'object', additionalProperties: false,
    required: ['learnerRef'],
    properties: Object.fromEntries(STANDARD_FIELDS.map(x => [x.key, { ...typeOf(x), maxLength: x.maxLength, title: x.label, 'x-group': x.group, 'x-sensitive': x.sensitive, 'x-tracked': x.tracked }])),
  };
}
