export type Category = 'history' | 'allergies' | 'conditions';

export interface Entry {
  id: string;
  patientId: string;
  category: Category;
  name: string;
  status: string;
  detail: string;
  updatedById: string;
  updatedByName: string;
  updatedAt: string;
}

export interface Permissions {
  canEdit: boolean;
  canExport: boolean;
  canDelete: boolean;
}

export interface ClinicalBackgroundRecord {
  patientDisplayName: string | null;
  version: number;
  entries: Entry[];
  permissions: Permissions;
}

export interface EntryWrite {
  category?: Category;
  name: string;
  status: string;
  detail: string;
  expectedVersion: number;
}

export interface StaleRecordBody {
  code: 'STALE_RECORD';
  lastUpdatedByName: string | null;
  lastUpdatedAt: string | null;
}

export const SECTIONS: { id: Category; title: string; option: string; statusLabel: string; statuses: string[] }[] = [
  { id: 'history', title: 'Medical history', option: 'Medical history', statusLabel: 'Status', statuses: ['Past', 'Ongoing'] },
  { id: 'allergies', title: 'Allergies', option: 'Allergy', statusLabel: 'Severity', statuses: ['Mild', 'Moderate', 'Severe'] },
  { id: 'conditions', title: 'Conditions', option: 'Condition', statusLabel: 'Status', statuses: ['Active', 'Managed', 'Resolved'] },
];
