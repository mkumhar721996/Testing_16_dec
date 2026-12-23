import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

class Handler {
  @Roles('doctor')
  write(): void {}
}

function context(user: unknown): ExecutionContext {
  return {
    getHandler: () => Handler.prototype.write,
    getClass: () => Handler,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows a doctor', () => {
    expect(guard.canActivate(context({ roles: ['doctor'] }))).toBe(true);
  });

  it('rejects a patient', () => {
    expect(() => guard.canActivate(context({ roles: ['patient'] }))).toThrow(ForbiddenException);
  });

  it('rejects an admin', () => {
    expect(() => guard.canActivate(context({ roles: ['admin'] }))).toThrow(ForbiddenException);
  });

  it('rejects a request without a signed-in user', () => {
    expect(() => guard.canActivate(context(undefined))).toThrow(UnauthorizedException);
  });
});
