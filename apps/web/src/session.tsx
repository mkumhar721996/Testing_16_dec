import { createContext, ReactNode, useContext, useMemo } from 'react';

export type Role = 'patient' | 'clinician' | 'admin';

export interface Session {
  accessToken: string | null;
  role: Role;
}

const SessionContext = createContext<Session>({ accessToken: null, role: 'patient' });

export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  return useContext(SessionContext);
}

function roleFromToken(token: string, claim: string | undefined): Role {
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

/** Dev-only stand-in until Auth0 sign-in lands: the access token comes from VITE_ACCESS_TOKEN. */
export function EnvSessionProvider({ children }: { children: ReactNode }) {
  const token = import.meta.env.VITE_ACCESS_TOKEN as string | undefined;
  const claim = import.meta.env.VITE_ROLES_CLAIM as string | undefined;
  const session = useMemo<Session>(
    () => ({ accessToken: token || null, role: token ? roleFromToken(token, claim) : 'patient' }),
    [token, claim],
  );
  return <SessionProvider session={session}>{children}</SessionProvider>;
}
