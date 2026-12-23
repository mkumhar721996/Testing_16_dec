export interface Patient {
  id: string;
  name: string;
  mrn: string;
  dateOfBirth: string;
  authSubject: string | null;
}

/** A note with its current (highest) version; earlier versions are read separately. */
export interface StoredNote {
  id: string;
  patientId: string;
  authorId: string;
  authorName: string;
  recordedAt: Date;
  text: string;
  diagnoses: string[];
  version: number;
  /** When the current version was saved, or null for a note never edited. */
  editedAt: Date | null;
}

export interface StoredVersion {
  version: number;
  text: string;
  diagnoses: string[];
  savedAt: Date;
}

export interface NoteContent {
  text: string;
  diagnoses: string[];
}

export interface NewNote extends NoteContent {
  patientId: string;
  authorId: string;
  authorName: string;
}

export abstract class CareRecordRepository {
  abstract findPatient(id: string): Promise<Patient | null>;
  abstract listNotes(patientId: string): Promise<StoredNote[]>;
  abstract findNote(noteId: string): Promise<StoredNote | null>;
  abstract createNote(note: NewNote): Promise<StoredNote>;
  /** Appends a version; earlier versions are never changed. */
  abstract addVersion(noteId: string, content: NoteContent): Promise<StoredNote>;
  /** Every version except the current one, newest first. */
  abstract listEarlierVersions(noteId: string): Promise<StoredVersion[]>;
}
