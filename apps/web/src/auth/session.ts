export type Role = 'doctor' | 'patient' | 'admin';

/** What the Identity epic's sign-in supplies; until it lands, tests inject it. */
export interface Session {
  role: Role;
  getAccessToken: () => Promise<string>;
}
