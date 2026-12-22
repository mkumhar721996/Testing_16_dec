export const EDITABLE_FIELDS = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'sex',
  'language',
  'phone',
  'email',
  'address',
  'emergencyContact',
] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];

export type PatientDetails = Record<EditableField, string>;

export interface Patient extends PatientDetails {
  id: string;
  auth0Sub: string | null;
  reviewFlag: boolean;
  version: number;
  updatedAt: string;
  updatedByName: string | null;
  createdAt: string;
}

export interface NewPatient extends PatientDetails {
  auth0Sub: string | null;
  reviewFlag: boolean;
}

export type PatientChanges = Partial<PatientDetails>;
