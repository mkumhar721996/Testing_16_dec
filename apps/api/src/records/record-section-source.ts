import { CareEntry, DocumentEntry } from './record.types';

export const DOCUMENTS_SOURCE = Symbol('DOCUMENTS_SOURCE');
export const CARE_SOURCE = Symbol('CARE_SOURCE');

/** Reads one section from this product's own data only; no outside feeds. */
export interface RecordSectionSource<T> {
  list(patientId: string): Promise<T[]>;
}

/** Empty until the documents story and Clinical Care & Medications deliver their stores. */
export class EmptySectionSource<T> implements RecordSectionSource<T> {
  async list(): Promise<T[]> {
    return [];
  }
}

export type DocumentsSource = RecordSectionSource<DocumentEntry>;
export type CareSource = RecordSectionSource<CareEntry>;
