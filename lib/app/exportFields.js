import { STANDARD_FIELDS, isSensitiveField } from './exportStandard.js';
// Kept for older callers. The canonical list is DriveJe Standard Learner Record v1 (exportStandard.js).
export const EXPORT_FIELDS = STANDARD_FIELDS.map(x => [x.key, x.label]);
export const SENSITIVE_EXPORT_FIELDS = STANDARD_FIELDS.filter(x => x.sensitive).map(x => x.key).concat(['address', 'addressJoined']);
export const DEFAULT_EXPORT_COLUMNS = [['learnerRef', 'Learner reference'], ['fullName', 'Full name'], ['licenceClass', 'Licence class'], ['currentStage', 'Stage']].map(([field, header]) => ({ field, header }));
export { isSensitiveField };
