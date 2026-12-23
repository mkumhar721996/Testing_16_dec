import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { TokenVerifier } from './token-verifier';

class StubVerifier extends TokenVerifier {
  async verify(token: string) {
    if (token !== 'good') throw new Error('bad');
    return { id: 'u1', role: 'doctor' as const };
  }
}

const contextFor = (request: object) =>
  ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext;

describe('AuthGuard', () => {
  const guard = new AuthGuard(new StubVerifier());

  it('refuses a request without a token', async () => {
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses a bad token', async () => {
    const request = { headers: { authorization: 'Bearer nope' } };
    await expect(guard.canActivate(contextFor(request))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('sets the principal for a valid token', async () => {
    const request: { headers: object; principal?: unknown } = { headers: { authorization: 'Bearer good' } };
    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.principal).toEqual({ id: 'u1', role: 'doctor' });
  });
});
