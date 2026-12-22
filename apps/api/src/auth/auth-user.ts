export type Role = 'patient' | 'clinician' | 'admin';

export interface AuthUser {
  sub: string;
  roles: Role[];
  mfa: boolean;
}
