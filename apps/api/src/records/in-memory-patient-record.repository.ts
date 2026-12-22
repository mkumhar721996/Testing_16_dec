import { randomUUID } from 'node:crypto';
import { PatientRecordRepository } from './patient-record.repository';
import { NewPatient, RecordChanges, StoredRecord } from './record.types';

const norm = (s: string) => s.trim().toLowerCase();

export class InMemoryPatientRecordRepository implements PatientRecordRepository {
  private readonly rows = new Map<string, StoredRecord>();

  async create(input: NewPatient, possibleDuplicateOf: string | null, savedBy: string): Promise<StoredRecord> {
    const row: StoredRecord = {
      id: randomUUID(),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      dateOfBirth: input.dateOfBirth,
      phone: input.phone ?? '',
      email: input.email ?? '',
      address: input.address ?? '',
      history: [],
      allergies: [],
      conditions: [],
      version: 1,
      possibleDuplicateOf,
      lastSavedAt: new Date().toISOString(),
      lastSavedBy: savedBy,
    };
    this.rows.set(row.id, row);
    return structuredClone(row);
  }

  async findById(id: string): Promise<StoredRecord | null> {
    const row = this.rows.get(id);
    return row ? structuredClone(row) : null;
  }

  async findMatches(first: string, last: string, dob: string, excludeId?: string): Promise<StoredRecord[]> {
    return [...this.rows.values()]
      .filter(
        (r) =>
          r.id !== excludeId &&
          r.dateOfBirth === dob &&
          norm(r.firstName) === norm(first) &&
          norm(r.lastName) === norm(last),
      )
      .map((r) => structuredClone(r));
  }

  async updateIfVersion(
    id: string,
    expectedVersion: number,
    changes: RecordChanges,
    savedBy: string,
  ): Promise<StoredRecord | null> {
    const row = this.rows.get(id);
    if (!row || row.version !== expectedVersion) return null;
    Object.assign(row, structuredClone(changes), {
      version: row.version + 1,
      lastSavedAt: new Date().toISOString(),
      lastSavedBy: savedBy,
    });
    return structuredClone(row);
  }
}
