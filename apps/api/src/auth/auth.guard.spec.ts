import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { createSign, generateKeyPairSync } from 'node:crypto';
import { AuthGuard, AuthConfig } from './auth.guard';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };

const config: AuthConfig = {
  issuer: 'https://tenant.example/',
  audience: 'common-api',
  jwksUri: 'https://tenant.example/.well-known/jwks.json',
  claimNamespace: 'https://careapp.example/',
};

const b64 = (value: object | Buffer) => Buffer.from(value instanceof Buffer ? value : JSON.stringify(value)).toString('base64url');

function token(claims: object, header: object = { alg: 'RS256', kid: 'k1' }, key = privateKey): string {
  const signingInput = `${b64(header)}.${b64(claims)}`;
  const signature = createSign('RSA-SHA256').update(signingInput).sign(key);
  return `${signingInput}.${b64(signature)}`;
}

const valid = () => ({
  iss: config.issuer,
  aud: config.audience,
  sub: 'auth0|u1',
  exp: Math.floor(Date.now() / 1000) + 600,
  [`${config.claimNamespace}name`]: 'Dr. Nair',
  [`${config.claimNamespace}roles`]: ['doctor'],
});

function context(authorization?: string): { ctx: ExecutionContext; req: { headers: object; user?: unknown } } {
  const req = { headers: authorization ? { authorization } : {} } as { headers: object; user?: unknown };
  return { ctx: { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext, req };
}

describe('AuthGuard', () => {
  const fetchKeys = jest.fn(async () => [jwk]);
  const guard = new AuthGuard(config, fetchKeys);

  it('sets request.user from a valid signed token', async () => {
    const { ctx, req } = context(`Bearer ${token(valid())}`);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.user).toEqual({ sub: 'auth0|u1', name: 'Dr. Nair', roles: ['doctor'], patientId: undefined });
  });

  it('keeps only known role strings from the token', async () => {
    const claims = { ...valid(), [`${config.claimNamespace}roles`]: ['doctor', 'superuser', 7, null, {}] };
    const { ctx, req } = context(`Bearer ${token(claims)}`);
    await guard.canActivate(ctx);
    expect((req.user as { roles: string[] }).roles).toEqual(['doctor']);
  });

  it.each([
    ['no header', undefined],
    ['not a bearer token', 'Basic abc'],
    ['garbage', 'Bearer not.a.jwt'],
    ['expired', `Bearer ${token({ ...valid(), exp: 1 })}`],
    ['wrong issuer', `Bearer ${token({ ...valid(), iss: 'https://evil.example/' })}`],
    ['wrong audience', `Bearer ${token({ ...valid(), aud: 'other' })}`],
    ['unsigned (alg none)', `Bearer ${b64({ alg: 'none' })}.${b64(valid())}.`],
    ['HS256 downgrade', `Bearer ${token(valid(), { alg: 'HS256', kid: 'k1' })}`],
    ['unknown key id', `Bearer ${token(valid(), { alg: 'RS256', kid: 'zzz' })}`],
    [
      'signed by another key',
      `Bearer ${token(valid(), undefined, generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey)}`,
    ],
  ])('rejects %s', async (_name, header) => {
    const { ctx, req } = context(header);
    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
    expect(req.user).toBeUndefined();
  });

  it('fails closed when auth is not configured', async () => {
    const unconfigured = new AuthGuard(undefined, fetchKeys);
    await expect(unconfigured.canActivate(context(`Bearer ${token(valid())}`).ctx)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects when the key set cannot be fetched', async () => {
    const down = new AuthGuard(config, async () => {
      throw new Error('network');
    });
    await expect(down.canActivate(context(`Bearer ${token(valid())}`).ctx)).rejects.toThrow(UnauthorizedException);
  });
});
