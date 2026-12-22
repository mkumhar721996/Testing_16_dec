import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import { Principal, Role } from './principal';
import { Roles } from './roles.decorator';
import { TokenVerifier } from './token-verifier';

class Open {
  handler() {}
}
class AdminOnly {
  @Roles('admin')
  handler() {}
}

function context(target: new () => object, header?: string) {
  const request: { headers: Record<string, string>; principal?: Principal } = {
    headers: header ? { authorization: header } : {},
  };
  const ctx = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => target.prototype.handler,
    getClass: () => target,
  } as unknown as ExecutionContext;
  return { ctx, request };
}

function guardFor(role: Role | 'bad') {
  const verifier: TokenVerifier = {
    verify: async (token) => {
      if (role === 'bad' || token !== 'good') throw new Error('invalid');
      return { userId: 'u1', role };
    },
  };
  return new AuthGuard(new Reflector(), verifier);
}

describe('AuthGuard', () => {
  it('refuses a request without a token with 401', async () => {
    const { ctx } = context(Open);
    await expect(guardFor('patient').canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refuses an invalid token with 401', async () => {
    const { ctx } = context(Open, 'Bearer nope');
    await expect(guardFor('patient').canActivate(ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('puts the principal on the request for a valid token', async () => {
    const { ctx, request } = context(Open, 'Bearer good');
    await expect(guardFor('patient').canActivate(ctx)).resolves.toBe(true);
    expect(request.principal).toEqual({ userId: 'u1', role: 'patient' });
  });

  it('refuses a valid token with the wrong role with 403', async () => {
    const { ctx } = context(AdminOnly, 'Bearer good');
    await expect(guardFor('clinician').canActivate(ctx)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lets the required role through', async () => {
    const { ctx } = context(AdminOnly, 'Bearer good');
    await expect(guardFor('admin').canActivate(ctx)).resolves.toBe(true);
  });
});
