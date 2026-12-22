import { Actor, Category, Entry, EntryInput, VersionInfo, WriteResult } from './clinical-background.types';

export const CLINICAL_BACKGROUND_REPOSITORY = Symbol('CLINICAL_BACKGROUND_REPOSITORY');

/** Writes are atomic with the version check and throw StaleRecordError on a mismatch. */
export interface ClinicalBackgroundRepository {
  getVersion(patientId: string): Promise<VersionInfo>;
  listEntries(patientId: string): Promise<Entry[]>;
  findEntry(patientId: string, entryId: string): Promise<Entry | null>;
  addEntry(
    patientId: string,
    category: Category,
    input: EntryInput,
    expectedVersion: number,
    actor: Actor,
  ): Promise<WriteResult>;
  updateEntry(
    patientId: string,
    entryId: string,
    input: EntryInput,
    expectedVersion: number,
    actor: Actor,
  ): Promise<WriteResult | null>;
  /** Soft delete: the row stays for the change history. Returns false when no live entry matches. */
  deleteEntry(patientId: string, entryId: string, actor: Actor): Promise<boolean>;
}

export const PATIENT_DIRECTORY = Symbol('PATIENT_DIRECTORY');

export interface PatientDirectory {
  getDisplayName(patientId: string): Promise<string | null>;
}
