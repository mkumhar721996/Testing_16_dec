import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './public.decorator';
import { TokenVerifier } from './token-verifier';

class Handlers {
  @Public()
  open() {}
  closed() {}
}

function context(handler: () => void, request: object): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => Handlers,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const verifier: TokenVerifier = {
    verify: async (token) => {
      if (token !== 'good') throw new Error('bad token');
      return { subject: 'auth0|x', roles: ['patient'] };
    },
  };
  const guard = new JwtAuthGuard(new Reflector(), verifier);
  const closed = Handlers.prototype.closed;

  it('refuses a request without a token', async () => {
    await expect(guard.canActivate(context(closed, { headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses an invalid token', async () => {
    const request = { headers: { authorization: 'Bearer bad' } };
    await expect(guard.canActivate(context(closed, request))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('sets the principal for a valid token', async () => {
    const request: { headers: Record<string, string>; principal?: unknown } = {
      headers: { authorization: 'Bearer good' },
    };
    expect(await guard.canActivate(context(closed, request))).toBe(true);
    expect(request.principal).toEqual({ subject: 'auth0|x', roles: ['patient'] });
  });

  it('skips @Public() handlers', async () => {
    expect(await guard.canActivate(context(Handlers.prototype.open, { headers: {} }))).toBe(true);
  });
});
