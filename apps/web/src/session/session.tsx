import { createContext, useContext, type ReactNode } from 'react';

/**
 * Seam for the signed-in user. Auth0 sign-in is delivered by the identity work;
 * until then the app has no provider, and useSession() fails loudly.
 */
export interface Session {
  getAccessToken(): Promise<string>;
  subject: string;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ value, children }: { value: Session; children: ReactNode }) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside a SessionProvider');
  return session;
}
