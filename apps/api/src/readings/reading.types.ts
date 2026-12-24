export const READING_TYPES = ['weight', 'blood_pressure', 'glucose', 'activity'] as const;
export type ReadingType = (typeof READING_TYPES)[number];

export const READING_SOURCES = ['web', 'mobile'] as const;
export type ReadingSource = (typeof READING_SOURCES)[number];

export type ReadingRole = 'patient' | 'clinician' | 'admin';

export interface Reading {
  id: string;
  patientId: string;
  type: ReadingType;
  /** Systolic for blood pressure. */
  value: number;
  /** Diastolic for blood pressure, otherwise null. */
  valueSecondary: number | null;
  unit: string;
  measuredAt: Date;
  note: string | null;
  source: ReadingSource;
  createdAt: Date;
  updatedAt: Date;
}

export interface NewReadingInput {
  type: ReadingType;
  value: number;
  valueSecondary: number | null;
  unit: string;
  measuredAt: Date;
  note: string | null;
  source: ReadingSource;
}

export interface NewReading extends NewReadingInput {
  patientId: string;
}

export type ReadingPatch = Partial<Omit<NewReadingInput, 'type' | 'source'>>;

export interface FieldError {
  field: string;
  code: 'missing' | 'invalid';
  message: string;
}
