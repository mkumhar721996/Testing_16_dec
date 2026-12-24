export type Mark = 'taken' | 'missed';

/** A medication on the doctor-set list. Read-only for patients. */
export interface Medication {
  id: string;
  name: string;
  strength: string;
  /** Scheduled times of day, HH:mm. */
  times: string[];
  /** Calendar date YYYY-MM-DD. */
  prescribedOn: string;
}

export interface DoseView {
  /** `${medicationId}:${YYYY-MM-DD}:${HH:mm}` */
  id: string;
  medicationId: string;
  name: string;
  strength: string;
  scheduledDate: string;
  scheduledTime: string;
  mark: Mark | null;
  markable: boolean;
}

/** One stored mark per (patientId, doseId). */
export interface DoseMark {
  patientId: string;
  doseId: string;
  scheduledDate: string;
  scheduledTime: string;
  medicationName: string;
  strength: string;
  mark: Mark;
  markedAt: Date;
}

export interface HistoryEntry {
  doseId: string;
  scheduledDate: string;
  scheduledTime: string;
  medicationName: string;
  strength: string;
  mark: Mark;
}
