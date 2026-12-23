import { SetMetadata } from '@nestjs/common';

export type Role = 'doctor' | 'patient' | 'admin';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Set on `request.user` by the Auth0 token-validation guard (Identity epic). */
export interface AuthUser {
  sub: string;
  name: string;
  roles: Role[];
  patientId?: string;
}
