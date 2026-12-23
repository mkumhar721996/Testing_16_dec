export interface PatientView {
  id: string;
  name: string;
  mrn: string;
  dateOfBirth: string;
}

export interface NoteView {
  id: string;
  recordedAt: string;
  author: { id: string; name: string };
  text: string;
  diagnoses: string[];
  editedAt: string | null;
  canEdit: boolean;
  hasHistory: boolean;
}

export interface NoteContent {
  text: string;
  diagnoses: string[];
}

export interface NoteVersion extends NoteContent {
  version: number;
  savedAt: string;
}
