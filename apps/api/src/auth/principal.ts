export type Role = 'patient' | 'clinician' | 'admin';

export interface Principal {
  sub: string;
  role: Role;
  name: string;
}
