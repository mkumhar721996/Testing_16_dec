export type Role = 'doctor' | 'patient' | 'admin';

export const ROLES: readonly Role[] = ['doctor', 'patient', 'admin'];

export interface Principal {
  id: string;
  role: Role;
  name?: string;
}
