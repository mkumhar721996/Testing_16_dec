export type Role = 'patient' | 'clinician' | 'staff';

export interface Principal {
  userId: string;
  role: Role;
  /** The patient record a patient principal owns. */
  patientId?: string;
}

export type RecordSection = 'profile' | 'allergies' | 'conditions' | 'history' | 'documents' | 'care';

export interface Allergy {
  name: string;
  reaction: string;
  severity: 'mild' | 'moderate' | 'severe';
}

export interface Condition {
  name: string;
  since: string;
  status: 'active' | 'resolved';
}

export interface HistoryEntry {
  title: string;
  when: string;
}

export interface DocumentEntry {
  name: string;
  addedOn: string;
  addedBy: string;
}

export interface CareEntry {
  text: string;
  status?: 'current' | 'stopped';
}

export interface NewPatient {
  firstName: string;
  lastName: string;
  /** ISO date, YYYY-MM-DD. */
  dateOfBirth: string;
  phone?: string;
  email?: string;
  address?: string;
}

/** The changes a save may carry; each key belongs to one RecordSection. */
export interface RecordChanges {
  phone?: string;
  email?: string;
  address?: string;
  allergies?: Allergy[];
  conditions?: Condition[];
  history?: HistoryEntry[];
}

export interface StoredRecord {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  history: HistoryEntry[];
  allergies: Allergy[];
  conditions: Condition[];
  version: number;
  possibleDuplicateOf: string | null;
  lastSavedAt: string;
  lastSavedBy: string;
}

export interface HealthRecord {
  id: string;
  mrn: string;
  version: number;
  lastSavedAt: string;
  lastSavedBy: string;
  /** Who is looking, so clients can word the page without holding access rules. */
  viewerRole: Role;
  /** Sections this viewer may change; clients show only these in the edit form. */
  editableSections: RecordSection[];
  /** Present for clinicians and staff only, and only when flagged. */
  reviewFlag?: { possibleDuplicateOf: string };
  sections: {
    profile: {
      firstName: string;
      lastName: string;
      dateOfBirth: string;
      phone: string;
      email: string;
      address: string;
    };
    allergies: Allergy[];
    conditions: Condition[];
    history: HistoryEntry[];
    documents: DocumentEntry[];
    care: CareEntry[];
  };
}

export const SECTION_OF_CHANGE: Record<keyof RecordChanges, RecordSection> = {
  phone: 'profile',
  email: 'profile',
  address: 'profile',
  allergies: 'allergies',
  conditions: 'conditions',
  history: 'history',
};
