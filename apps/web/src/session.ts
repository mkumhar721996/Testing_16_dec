import { Session } from './availability/availabilityClient';

/**
 * Interim session taken from build-time settings until the Auth0 sign-in story provides a real one.
 * Returns undefined when no user is configured.
 */
export function sessionFromEnv(env: Record<string, string | undefined> = import.meta.env): Session | undefined {
  const { VITE_USER_ID: userId, VITE_USER_NAME: name, VITE_USER_ROLE: role, VITE_ACCESS_TOKEN: token } = env;
  if (!userId || !token || (role !== 'patient' && role !== 'clinician' && role !== 'admin')) return undefined;
  return { userId, name: name ?? userId, role, getAccessToken: async () => token };
}
