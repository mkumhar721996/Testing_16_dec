export type ReadingType = 'weight' | 'blood_pressure' | 'glucose' | 'activity';
export type ReadingSource = 'web' | 'mobile';

export interface Reading {
  id: string;
  type: ReadingType;
  /** Systolic for blood pressure. */
  value: number;
  /** Diastolic for blood pressure. */
  valueSecondary: number | null;
  unit: string;
  measuredAt: string;
  note: string | null;
  source: ReadingSource;
}

export interface FieldError {
  field: string;
  code: 'missing' | 'invalid';
  message: string;
}

/** What the drawer sends; the API validates it. */
export interface ReadingDraft {
  type: ReadingType;
  value?: string;
  systolic?: string;
  diastolic?: string;
  unit?: string;
  measuredAt?: string;
  note: string;
}

export const TYPE_LABELS: Record<ReadingType, string> = {
  weight: 'Weight',
  blood_pressure: 'Blood pressure',
  glucose: 'Glucose',
  activity: 'Activity',
};

export const UNITS: Record<Exclude<ReadingType, 'blood_pressure'>, string[]> = {
  weight: ['kg', 'lb'],
  glucose: ['mg/dL', 'mmol/L'],
  activity: ['minutes', 'steps'],
};
