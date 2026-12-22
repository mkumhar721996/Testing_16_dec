import { NewPatient, Patient, PatientChanges } from './patient.types';

/** Injection token and contract for patient storage (ADR-0012: only the API touches the database). */
export abstract class PatientRepository {
  abstract findById(id: string): Promise<Patient | null>;
  abstract findBySub(sub: string): Promise<Patient | null>;
  /** Names compared trimmed and case-insensitively, date of birth exactly (YYYY-MM-DD). */
  abstract findDuplicates(
    firstName: string,
    lastName: string,
    dateOfBirth: string,
  ): Promise<Patient[]>;
  abstract insert(patient: NewPatient): Promise<Patient>;
  /** Applies the changes only when the stored version still equals expectedVersion; null otherwise. */
  abstract updateIfVersion(
    id: string,
    expectedVersion: number,
    changes: PatientChanges,
    actorName: string,
  ): Promise<Patient | null>;
}
