export const NOTIFICATION = Symbol('NOTIFICATION');

export interface PatientNotice {
  kind: 'extended';
  reference: string;
  newDueAt: Date;
}

export interface NotificationPort {
  notifyPatient(patientId: string, notice: PatientNotice): Promise<void>;
}
