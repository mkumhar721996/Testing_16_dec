import { BadRequestException } from '@nestjs/common';
import { Allergy, Condition, HistoryEntry, NewPatient, RecordChanges } from './record.types';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isIsoDate = (v: unknown): v is string =>
  isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

const SEVERITIES = ['mild', 'moderate', 'severe'];
const STATUSES = ['active', 'resolved'];

const isList = <T>(v: unknown, ok: (item: Record<string, unknown>) => boolean): v is T[] =>
  Array.isArray(v) && v.every((item) => isObject(item) && ok(item));

const CHANGE_VALIDATORS: Record<keyof RecordChanges, (v: unknown) => boolean> = {
  phone: isText,
  email: isText,
  address: isText,
  allergies: (v) =>
    isList<Allergy>(v, (a) => isText(a.name) && isText(a.reaction) && SEVERITIES.includes(a.severity as string)),
  conditions: (v) =>
    isList<Condition>(v, (c) => isText(c.name) && isText(c.since) && STATUSES.includes(c.status as string)),
  history: (v) => isList<HistoryEntry>(v, (h) => isText(h.title) && isText(h.when)),
};

export function parseNewPatient(body: unknown): NewPatient {
  if (!isObject(body)) throw new BadRequestException('Body must be an object.');
  const { firstName, lastName, dateOfBirth, phone, email, address } = body;
  if (!isText(firstName) || !firstName.trim()) throw new BadRequestException('First name is required.');
  if (!isText(lastName) || !lastName.trim()) throw new BadRequestException('Last name is required.');
  if (!isIsoDate(dateOfBirth)) throw new BadRequestException('Date of birth must be a date as YYYY-MM-DD.');
  for (const optional of [phone, email, address]) {
    if (optional !== undefined && !isText(optional)) {
      throw new BadRequestException('Phone, email and address must be text.');
    }
  }
  return { firstName, lastName, dateOfBirth, phone, email, address } as NewPatient;
}

export function parseSaveBody(body: unknown): { version: number; changes: RecordChanges } {
  if (!isObject(body)) throw new BadRequestException('Body must be an object.');
  const { version, changes } = body;
  if (!Number.isInteger(version) || (version as number) < 1) {
    throw new BadRequestException('Version must be a whole number from 1.');
  }
  if (!isObject(changes) || Object.keys(changes).length === 0) {
    throw new BadRequestException('Changes must name at least one field.');
  }
  for (const [key, value] of Object.entries(changes)) {
    const valid = (CHANGE_VALIDATORS as Record<string, (v: unknown) => boolean>)[key];
    if (!valid) throw new BadRequestException(`Field ${key} cannot be changed.`);
    if (!valid(value)) throw new BadRequestException(`Field ${key} has the wrong shape.`);
  }
  return { version: version as number, changes: changes as RecordChanges };
}
