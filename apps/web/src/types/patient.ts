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
export type PatientChanges = Partial<PatientDetails>;

export interface Patient extends PatientDetails {
  id: string;
  reviewFlag: boolean;
  version: number;
  updatedAt: string;
  updatedByName: string | null;
  createdAt: string;
}

export const FIELD_LABELS: Record<EditableField, string> = {
  firstName: 'First name',
  lastName: 'Last name',
  dateOfBirth: 'Date of birth',
  sex: 'Sex',
  language: 'Language',
  phone: 'Phone',
  email: 'Email',
  address: 'Address',
  emergencyContact: 'Emergency contact',
};

export const SEX_CHOICES = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

export const emptyDetails = (): PatientDetails =>
  Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, ''])) as PatientDetails;

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Shows an ISO date (YYYY-MM-DD) as "14 Mar 1986". */
export function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? iso : DATE_FORMAT.format(date);
}

export function displayValue(field: EditableField, value: string): string {
  return field === 'dateOfBirth' ? formatDate(value) : value;
}

/** Only the fields whose value differs from the saved patient. */
export function changedFields(saved: PatientDetails, draft: PatientDetails): PatientChanges {
  const changes: PatientChanges = {};
  for (const field of EDITABLE_FIELDS) {
    if (draft[field] !== saved[field]) changes[field] = draft[field];
  }
  return changes;
}

export const fullName = (p: Pick<Patient, 'firstName' | 'lastName'>): string =>
  `${p.firstName} ${p.lastName}`;
