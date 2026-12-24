import React, { createContext, useContext, useMemo } from 'react';
import { config } from './config';

export type Role = 'patient' | 'clinician' | 'admin';

export interface Session {
  apiBaseUrl: string;
  accessToken: string | null;
  role: Role;
}

const SessionContext = createContext<Session>({ apiBaseUrl: config.apiBaseUrl, accessToken: null, role: 'patient' });

export function SessionProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  return useContext(SessionContext);
}

// Hermes provides atob globally; the React Native typings do not declare it.
declare function atob(data: string): string;

function roleFromToken(token: string, claim: string | null): Role {
  if (!claim) return 'patient';
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const roles: unknown[] = Array.isArray(payload[claim]) ? payload[claim] : [payload[claim]];
    // Staff wins over patient; the API enforces roles, this only shows or hides controls.
    return (['admin', 'clinician', 'patient'] as const).find((r) => roles.includes(r)) ?? 'patient';
  } catch {
    return 'patient';
  }
}

/** Dev-only stand-in until Auth0 sign-in lands: token and API address come from config.ts. */
export function EnvSessionProvider({ children }: { children: React.ReactNode }) {
  const session = useMemo<Session>(
    () => ({
      apiBaseUrl: config.apiBaseUrl,
      accessToken: config.accessToken,
      role: config.accessToken ? roleFromToken(config.accessToken, config.rolesClaim) : 'patient',
    }),
    [],
  );
  return <SessionProvider session={session}>{children}</SessionProvider>;
}
