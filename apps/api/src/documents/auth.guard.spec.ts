import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

const contextWith = (user?: unknown) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ user }) }) }) as unknown as ExecutionContext;

describe('AuthGuard', () => {
  const guard = new AuthGuard();

  it('answers 401 when there is no user on the request', () => {
    expect(() => guard.canActivate(contextWith())).toThrow(UnauthorizedException);
  });

  it('lets a request with a user through', () => {
    expect(guard.canActivate(contextWith({ id: 'c1', roles: [] }))).toBe(true);
  });
});
