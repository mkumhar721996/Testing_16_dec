import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { generateKeyPair, KeyLike, SignJWT } from 'jose';
import { AuthSettings } from './auth.config';
import { AuthUser } from './auth-user';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './public.decorator';

const ROLES_CLAIM = 'https://clinic-care.example/roles';
const settings: AuthSettings = {
  domain: 'tenant.example.auth0.com',
  audience: 'https://api.clinic-care.example',
  rolesClaim: ROLES_CLAIM,
};

class PublicHandlers {
  @Public()
  open(): void {}
  closed(): void {}
}

describe('JwtAuthGuard', () => {
  let privateKey: KeyLike;
  let guard: JwtAuthGuard;

  beforeAll(async () => {
    const pair = await generateKeyPair('RS256');
    privateKey = pair.privateKey;
    const publicKey = pair.publicKey;
    guard = new JwtAuthGuard(new Reflector(), () => settings, (async () => publicKey) as never);
  });

  async function token(
    opts: { roles?: string[]; amr?: string[]; audience?: string; expiresIn?: string } = {},
  ): Promise<string> {
    const jwt = new SignJWT({
      [ROLES_CLAIM]: opts.roles ?? ['patient'],
      ...(opts.amr ? { amr: opts.amr } : {}),
    })
      .setProtectedHeader({ alg: 'RS256' })
      .setSubject('auth0|user1')
      .setIssuer(`https://${settings.domain}/`)
      .setAudience(opts.audience ?? settings.audience!)
      .setIssuedAt()
      .setExpirationTime(opts.expiresIn ?? '5m');
    return jwt.sign(privateKey);
  }

  function ctx(authorization?: string, handler: () => void = new PublicHandlers().closed) {
    const request: { headers: Record<string, string>; user?: AuthUser } = {
      headers: authorization ? { authorization } : {},
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => handler,
      getClass: () => PublicHandlers,
    } as unknown as ExecutionContext;
    return { context, request };
  }

  it('accepts a patient token without amr mfa', async () => {
    const { context, request } = ctx(`Bearer ${await token()}`);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({ sub: 'auth0|user1', roles: ['patient'], mfa: false });
  });

  it("accepts a clinician token with amr ['mfa','otp']", async () => {
    const { context, request } = ctx(
      `Bearer ${await token({ roles: ['clinician'], amr: ['mfa', 'otp'] })}`,
    );
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user?.mfa).toBe(true);
  });

  it("accepts an admin token with amr ['mfa','otp']", async () => {
    const { context } = ctx(`Bearer ${await token({ roles: ['admin'], amr: ['mfa'] })}`);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it.each(['clinician', 'admin'])('rejects a %s token without a second factor', async (role) => {
    const { context } = ctx(`Bearer ${await token({ roles: [role], amr: ['pwd'] })}`);
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a staff token with no amr claim', async () => {
    const { context } = ctx(`Bearer ${await token({ roles: ['clinician'] })}`);
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a request without a token', async () => {
    await expect(guard.canActivate(ctx().context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a malformed token', async () => {
    await expect(guard.canActivate(ctx('Bearer not-a-jwt').context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a token for another audience', async () => {
    const { context } = ctx(`Bearer ${await token({ audience: 'https://other.example' })}`);
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an expired token', async () => {
    const { context } = ctx(`Bearer ${await token({ expiresIn: '-1m' })}`);
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('refuses every request when Auth0 is not configured', async () => {
    const closed = new JwtAuthGuard(new Reflector(), () => ({ rolesClaim: ROLES_CLAIM }), (async () => {
      throw new Error('unused');
    }) as never);
    const { context } = ctx(`Bearer ${await token()}`);
    await expect(closed.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('lets a @Public() handler through without a token', async () => {
    const { context } = ctx(undefined, new PublicHandlers().open);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
