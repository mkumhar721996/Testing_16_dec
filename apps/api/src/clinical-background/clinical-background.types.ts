export type Category = 'history' | 'allergies' | 'conditions';

export const CATEGORY_STATUSES: Record<Category, readonly string[]> = {
  history: ['Past', 'Ongoing'],
  allergies: ['Mild', 'Moderate', 'Severe'],
  conditions: ['Active', 'Managed', 'Resolved'],
};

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

export interface EntryInput {
  name: string;
  status: string;
  detail: string;
}

export interface Actor {
  id: string;
  name: string;
}

export interface VersionInfo {
  version: number;
  lastUpdatedByName: string | null;
  lastUpdatedAt: string | null;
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

export interface WriteResult {
  entry: Entry;
  version: number;
}

export class StaleRecordError extends Error {
  constructor(
    readonly lastUpdatedByName: string | null,
    readonly lastUpdatedAt: string | null,
    readonly patientId = '',
  ) {
    super('The record changed after it was loaded');
  }
}
