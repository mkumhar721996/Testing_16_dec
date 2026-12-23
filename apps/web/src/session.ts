import { Session } from './availability/availabilityClient';

type Env = Record<string, string | boolean | undefined>;

/**
 * Interim session taken from build-time settings until the Auth0 sign-in story provides a real one.
 * Vite inlines VITE_* values into the public bundle, so this only works in dev or the `e2e` build mode;
 * a production build never yields a session. Returns undefined when no user is configured.
 */
export function sessionFromEnv(env: Env = import.meta.env): Session | undefined {
  if (!env.DEV && env.MODE !== 'e2e') return undefined;
  const { VITE_USER_ID: userId, VITE_USER_NAME: name, VITE_USER_ROLE: role, VITE_ACCESS_TOKEN: token } = env as Record<
    string,
    string | undefined
  >;
  if (!userId || !token || (role !== 'patient' && role !== 'clinician' && role !== 'admin')) return undefined;
  return { userId, name: name ?? userId, role, getAccessToken: async () => token };
}
