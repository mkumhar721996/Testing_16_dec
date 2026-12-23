import { describe, expect, it } from 'vitest';
import { sessionFromEnv } from './session';

const configured = {
  VITE_USER_ID: 'c1',
  VITE_USER_NAME: 'Dr Priya Raman',
  VITE_USER_ROLE: 'clinician',
  VITE_ACCESS_TOKEN: 'fake-token',
};

describe('sessionFromEnv', () => {
  it('builds a session in dev', async () => {
    const session = sessionFromEnv({ ...configured, DEV: true, MODE: 'development' });
    expect(session).toMatchObject({ userId: 'c1', name: 'Dr Priya Raman', role: 'clinician' });
    expect(await session?.getAccessToken()).toBe('fake-token');
  });

  it('builds a session in the e2e build mode', () => {
    expect(sessionFromEnv({ ...configured, DEV: false, MODE: 'e2e' })).toBeDefined();
  });

  it('never yields a session from a production build, even with a token baked in', () => {
    expect(sessionFromEnv({ ...configured, DEV: false, MODE: 'production' })).toBeUndefined();
  });

  it('yields nothing when the user or token is missing or the role is unknown', () => {
    expect(sessionFromEnv({ DEV: true })).toBeUndefined();
    expect(sessionFromEnv({ ...configured, DEV: true, VITE_USER_ROLE: 'root' })).toBeUndefined();
  });
});
