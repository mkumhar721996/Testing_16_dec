export type Role = 'patient' | 'clinician' | 'admin';

export interface Principal {
  userId: string;
  role: Role;
  patientId?: string;
}
