import type { Patient } from '../types/patient';

/** The API answered 403: the signed-in user may not do this. */
export class RefusedError extends Error {
  constructor() {
    super('Refused');
    this.name = 'RefusedError';
  }
}

/** The API answered 409: the record was saved by someone else since it was loaded. */
export class RecordChangedError extends Error {
  constructor(
    readonly current: Patient,
    readonly changedBy: string | null,
    readonly changedAt: string,
  ) {
    super('Record changed');
    this.name = 'RecordChangedError';
  }
}

/** The API answered 400 with a message per field. */
export class ValidationError extends Error {
  constructor(readonly errors: Record<string, string>) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}
