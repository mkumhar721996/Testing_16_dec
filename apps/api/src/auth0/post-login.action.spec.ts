import { onExecutePostLogin, PostLoginApi, PostLoginEvent, ROLES_CLAIM } from './post-login.action';

function setup(opts: { roles?: string[]; appMetadata?: Record<string, unknown>; enrolled?: boolean }) {
  const event: PostLoginEvent = {
    user: { app_metadata: opts.appMetadata ?? {}, multifactor: opts.enrolled ? ['otp'] : [] },
    authorization: { roles: opts.roles ?? [] },
  };
  const api = {
    accessToken: { setCustomClaim: jest.fn() },
    authentication: { challengeWith: jest.fn(), challengeWithAny: jest.fn() },
  } satisfies PostLoginApi;
  return { event, api };
}

describe('post-login action', () => {
  it.each(['clinician', 'admin'])('challenges a %s with an authenticator app', async (role) => {
    const { event, api } = setup({ roles: [role], enrolled: true });
    await onExecutePostLogin(event, api);
    expect(api.authentication.challengeWith).toHaveBeenCalledWith({ type: 'otp' });
  });

  it('enrols an unenrolled clinician with an authenticator app only', async () => {
    const { event, api } = setup({ roles: ['clinician'], enrolled: false });
    await onExecutePostLogin(event, api);
    expect(api.authentication.challengeWithAny).toHaveBeenCalledWith([{ type: 'otp' }]);
    expect(api.authentication.challengeWith).not.toHaveBeenCalled();
  });

  it('challenges a patient who turned two-step sign-in on', async () => {
    const { event, api } = setup({
      roles: ['patient'],
      appMetadata: { patient_mfa_enabled: true },
      enrolled: true,
    });
    await onExecutePostLogin(event, api);
    expect(api.authentication.challengeWith).toHaveBeenCalledWith({ type: 'otp' });
  });

  it('asks a patient with no flag for no second factor', async () => {
    const { event, api } = setup({ roles: ['patient'], enrolled: true });
    await onExecutePostLogin(event, api);
    expect(api.authentication.challengeWith).not.toHaveBeenCalled();
    expect(api.authentication.challengeWithAny).not.toHaveBeenCalled();
  });

  it('treats a new account with no roles as a patient in the token claim only', async () => {
    const { event, api } = setup({ roles: [] });
    await onExecutePostLogin(event, api);
    expect(api.accessToken.setCustomClaim).toHaveBeenCalledWith(ROLES_CLAIM, ['patient']);
    expect(api.authentication.challengeWith).not.toHaveBeenCalled();
  });

  it('copies the assigned roles into the token claim', async () => {
    const { event, api } = setup({ roles: ['clinician'], enrolled: true });
    await onExecutePostLogin(event, api);
    expect(api.accessToken.setCustomClaim).toHaveBeenCalledWith(ROLES_CLAIM, ['clinician']);
  });

  it('only ever uses the one-time password (authenticator app) factor', async () => {
    const calls = [
      setup({ roles: ['admin'], enrolled: false }),
      setup({ roles: ['admin'], enrolled: true }),
      setup({ roles: ['patient'], appMetadata: { patient_mfa_enabled: true }, enrolled: false }),
    ];
    for (const { event, api } of calls) {
      await onExecutePostLogin(event, api);
      const requested = [
        ...api.authentication.challengeWith.mock.calls.map(([factor]) => factor),
        ...api.authentication.challengeWithAny.mock.calls.flatMap(([factors]) => factors),
      ];
      expect(requested.length).toBeGreaterThan(0);
      expect(requested.every((factor) => factor.type === 'otp')).toBe(true);
    }
  });
});
