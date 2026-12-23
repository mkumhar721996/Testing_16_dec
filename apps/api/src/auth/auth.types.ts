export type Role = 'patient' | 'clinician' | 'admin';

export type AuthUser = { id: string; name: string; role: Role };
