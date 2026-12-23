import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { Public } from './auth.decorators';
import { AuthUser } from './auth.types';
import { TokenVerifier } from './token-verifier';

class Fake implements TokenVerifier {
  async verify(token: string): Promise<AuthUser> {
    if (token !== 'good') throw new Error('bad token');
    return { id: 'c1', name: 'Dr A', role: 'clinician' };
  }
}

class Ctl {
  secured() {}
  @Public()
  open() {}
}

function ctx(handler: () => void, authorization?: string) {
  const req: { headers: Record<string, string | undefined>; user?: AuthUser } = { headers: { authorization } };
  const context = {
    getHandler: () => handler,
    getClass: () => Ctl,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { context, req };
}

describe('AuthGuard', () => {
  const guard = new AuthGuard(new Reflector(), new Fake());

  it('refuses a request without a bearer token (401)', async () => {
    await expect(guard.canActivate(ctx(Ctl.prototype.secured).context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses an invalid token (401)', async () => {
    await expect(guard.canActivate(ctx(Ctl.prototype.secured, 'Bearer nope').context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('attaches the user for a valid token', async () => {
    const { context, req } = ctx(Ctl.prototype.secured, 'Bearer good');
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(req.user).toEqual({ id: 'c1', name: 'Dr A', role: 'clinician' });
  });

  it('lets a @Public route through without a token', async () => {
    await expect(guard.canActivate(ctx(Ctl.prototype.open).context)).resolves.toBe(true);
  });
});
