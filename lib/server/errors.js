export class TransitionError extends Error {
  constructor(code, status = 400, fields) {
    super(code);
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}
export function requireValue(condition, code, status = 400) {
  if (!condition) throw new TransitionError(code, status);
}
