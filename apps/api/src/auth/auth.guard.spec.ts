import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { AuthUser } from './record-access.policy';
import { TokenVerifier } from './token-verifier';

const user: AuthUser = { sub: 'clin-a', name: 'Dr Amara Okafor', roles: ['clinician'] };

class FakeVerifier extends TokenVerifier {
  async verify(token: string): Promise<AuthUser> {
    if (token !== 'good') throw new Error('bad token');
    return user;
  }
}

function context(headers: Record<string, string>, isPublic = false) {
  const request: { headers: Record<string, string>; user?: AuthUser } = { headers };
  const ctx = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => (isPublic ? 'public' : 'private'),
    getClass: () => 'cls',
  } as unknown as ExecutionContext;
  return { ctx, request };
}

describe('AuthGuard', () => {
  const reflector = {
    getAllAndOverride: (_key: string, targets: unknown[]) => targets[0] === 'public',
  } as unknown as Reflector;
  const guard = new AuthGuard(new FakeVerifier(), reflector);

  it('refuses a request without a token', async () => {
    await expect(guard.canActivate(context({}).ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a token the verifier rejects', async () => {
    await expect(guard.canActivate(context({ authorization: 'Bearer nope' }).ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('puts the verified user on the request', async () => {
    const { ctx, request } = context({ authorization: 'Bearer good' });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(request.user).toEqual(user);
  });

  it('lets a public route through without a token', async () => {
    await expect(guard.canActivate(context({}, true).ctx)).resolves.toBe(true);
  });
});
