export type Measurement = string;

export interface TargetRange {
  patientId: string;
  measurement: Measurement;
  min: number;
  max: number;
}

export interface Reading {
  patientId: string;
  measurement: Measurement;
  value: number;
}

export interface Alert {
  patientId: string;
  measurement: Measurement;
  value: number;
  range: TargetRange;
}

export interface PatientAssignments {
  isAssigned(clinicianId: string, patientId: string): Promise<boolean>;
  clinicianIdsFor(patientId: string): Promise<string[]>;
}

export interface TargetRangeStore {
  save(range: TargetRange): Promise<void>;
  find(patientId: string, measurement: Measurement): Promise<TargetRange | undefined>;
}

export interface AlertSender {
  send(clinicianId: string, alert: Alert): Promise<void>;
}

export const PATIENT_ASSIGNMENTS = Symbol('PATIENT_ASSIGNMENTS');
export const TARGET_RANGE_STORE = Symbol('TARGET_RANGE_STORE');
export const ALERT_SENDER = Symbol('ALERT_SENDER');
