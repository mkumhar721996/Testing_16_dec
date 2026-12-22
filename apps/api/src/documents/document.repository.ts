import { DocumentExt, DocumentKind } from './document-policy';

export interface DocumentMeta {
  id: string;
  patientId: string;
  kind: DocumentKind;
  name: string;
  ext: DocumentExt;
  mime: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedByRole: string;
  addedAt: Date;
  removedAt: Date | null;
  removedBy: string | null;
}

export interface DocumentRecord extends DocumentMeta {
  /** Ciphertext. */
  content: Buffer;
}

export type NewDocument = Omit<DocumentRecord, 'id' | 'removedAt' | 'removedBy' | 'addedAt'> & { addedAt?: Date };

export interface DocumentRepository {
  insert(doc: NewDocument): Promise<DocumentMeta>;
  /** Not removed and added after `addedAfter`, newest first. */
  listByPatient(patientId: string, addedAfter: Date): Promise<DocumentMeta[]>;
  findById(id: string): Promise<DocumentRecord | undefined>;
  markRemoved(id: string, by: string, at: Date): Promise<void>;
  /** Hard-deletes every row added at or before `cutoff`, removed or not. Returns the count. */
  purgeOlderThan(cutoff: Date): Promise<number>;
}

export const DOCUMENT_REPOSITORY = Symbol('DOCUMENT_REPOSITORY');
