import { NewPatient, RecordChanges, StoredRecord } from './record.types';

export const PATIENT_RECORD_REPOSITORY = Symbol('PATIENT_RECORD_REPOSITORY');

export interface PatientRecordRepository {
  create(input: NewPatient, possibleDuplicateOf: string | null, savedBy: string): Promise<StoredRecord>;
  findById(id: string): Promise<StoredRecord | null>;
  /** Records with the same trimmed, case-insensitive names and the same date of birth. */
  findMatches(first: string, last: string, dob: string, excludeId?: string): Promise<StoredRecord[]>;
  /** Applies the change only when stored version === expectedVersion; returns null on mismatch. */
  updateIfVersion(
    id: string,
    expectedVersion: number,
    changes: RecordChanges,
    savedBy: string,
  ): Promise<StoredRecord | null>;
}
