import { BadRequestException } from '@nestjs/common';
import { EDITABLE_FIELDS, EditableField, PatientChanges, PatientDetails } from './patient.types';

export const SEX_CHOICES = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

const REQUIRED: EditableField[] = ['firstName', 'lastName', 'dateOfBirth'];
const MAX_LENGTH = 200;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkField(field: EditableField, value: string): string | null {
  if (REQUIRED.includes(field) && value === '') {
    return field === 'dateOfBirth' ? 'Enter a date of birth.' : `Enter a ${labelOf(field)}.`;
  }
  if (value.length > MAX_LENGTH) return `Use ${MAX_LENGTH} characters or fewer.`;
  if (field === 'dateOfBirth' && !isPastIsoDate(value)) {
    return 'Enter a date of birth like 1986-03-14.';
  }
  if (field === 'email' && value !== '' && !EMAIL.test(value)) {
    return 'Enter an email like name@example.com.';
  }
  if (field === 'sex' && value !== '' && !SEX_CHOICES.includes(value)) {
    return 'Choose one of the listed options.';
  }
  return null;
}

const labelOf = (field: EditableField): string =>
  field.replace(/([A-Z])/g, ' $1').toLowerCase();

function isPastIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(value) &&
    date.getTime() <= Date.now()
  );
}

function fail(errors: Record<string, string>): never {
  throw new BadRequestException({ errors });
}

/** Reads the whitelisted editable fields from a body, trimming strings; anything else is ignored. */
function readFields(body: Record<string, unknown>, errors: Record<string, string>): PatientChanges {
  const values: PatientChanges = {};
  for (const field of EDITABLE_FIELDS) {
    const raw = body[field];
    if (raw === undefined) continue;
    if (typeof raw !== 'string') {
      errors[field] = 'Enter text.';
      continue;
    }
    const value = raw.trim();
    const problem = checkField(field, value);
    if (problem) errors[field] = problem;
    else values[field] = value;
  }
  return values;
}

export function validateCreate(input: unknown): PatientDetails {
  const body = (input ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const values = readFields(body, errors);
  for (const field of REQUIRED) {
    if (body[field] === undefined) errors[field] = checkField(field, '') ?? '';
  }
  if (Object.keys(errors).length > 0) fail(errors);
  const empty = Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, ''])) as PatientDetails;
  return { ...empty, ...values };
}

export function validateUpdate(input: unknown): { version: number; changes: PatientChanges } {
  const body = (input ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const changes = readFields(body, errors);
  const version = body.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    errors.version = 'Reload the record and try again.';
  }
  if (Object.keys(errors).length > 0) fail(errors);
  return { version: version as number, changes };
}
