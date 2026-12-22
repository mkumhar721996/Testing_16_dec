export const RECORD_CONTENT = Symbol('RECORD_CONTENT');

export interface RecordDocument {
  name: string;
  mimeType: string;
  bytes: Buffer;
}

export interface RecordContent {
  profile: Record<string, unknown>;
  medicalHistory: unknown[];
  allergies: unknown[];
  conditions: unknown[];
  documents: RecordDocument[];
}

/**
 * The record content this story reads, supplied by the record stories (031-034).
 * There is deliberately no clinical delete: erasure only hides personal data in the record view.
 */
export interface RecordContentPort {
  load(patientId: string): Promise<RecordContent>;
  displayName(patientId: string): Promise<string>;
  erasePersonalData(patientId: string): Promise<void>;
  isPersonalDataShown(patientId: string): Promise<boolean>;
}
