import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createPublicKey, createVerify, JsonWebKey } from 'node:crypto';
import { AuthUser, Role, ROLE_NAMES } from './roles.decorator';

export interface AuthConfig {
  issuer: string;
  audience: string;
  jwksUri: string;
  /** Namespace of the custom claims Auth0 adds to the token: `<ns>name`, `<ns>roles`, `<ns>patientId`. */
  claimNamespace: string;
}

type Jwk = JsonWebKey & { kid?: string };
export type KeyFetcher = (jwksUri: string) => Promise<Jwk[]>;

/** Reads the Auth0 settings from the environment; undefined when any is missing, so the guard fails closed. */
export function authConfigFromEnv(env: NodeJS.ProcessEnv = process.env): AuthConfig | undefined {
  const { AUTH0_ISSUER: issuer, AUTH0_AUDIENCE: audience, AUTH0_CLAIM_NAMESPACE: claimNamespace } = env;
  if (!issuer || !audience || !claimNamespace) return undefined;
  const base = issuer.endsWith('/') ? issuer : `${issuer}/`;
  return { issuer: base, audience, claimNamespace, jwksUri: `${base}.well-known/jwks.json` };
}

const fetchJwks: KeyFetcher = async (uri) => {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`JWKS request failed with ${res.status}`);
  return ((await res.json()) as { keys: Jwk[] }).keys;
};

const isRole = (value: unknown): value is Role => ROLE_NAMES.includes(value as Role);

const decode =(part: string): Record<string, unknown> => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

/** ADR-0007: validates the Auth0-issued bearer token on every request and sets `request.user`. */
@Injectable()
export class AuthGuard implements CanActivate {
  private keys?: { loadedAt: number; list: Jwk[] };

  constructor(
    private readonly config: AuthConfig | undefined = authConfigFromEnv(),
    private readonly fetchKeys: KeyFetcher = fetchJwks,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; user?: AuthUser }>();
    try {
      req.user = await this.verify(req.headers.authorization);
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }

  private async verify(authorization: string | undefined): Promise<AuthUser> {
    const config = this.config;
    if (!config) throw new Error('auth not configured');
    const [scheme, jwt] = (authorization ?? '').split(' ');
    const parts = (jwt ?? '').split('.');
    if (scheme !== 'Bearer' || parts.length !== 3) throw new Error('no bearer token');

    const header = decode(parts[0]);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('unsupported token');
    const jwk = (await this.loadKeys(config.jwksUri, header.kid)).find((k) => k.kid === header.kid);
    if (!jwk) throw new Error('unknown key');
    const valid = createVerify('RSA-SHA256')
      .update(`${parts[0]}.${parts[1]}`)
      .verify(createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
    if (!valid) throw new Error('bad signature');

    const claims = decode(parts[1]);
    const audiences = ([] as unknown[]).concat(claims.aud);
    if (
      claims.iss !== config.issuer ||
      !audiences.includes(config.audience) ||
      typeof claims.exp !== 'number' ||
      claims.exp * 1000 <= Date.now() ||
      typeof claims.sub !== 'string'
    ) {
      throw new Error('invalid claims');
    }
    const custom = (name: string) => claims[`${config.claimNamespace}${name}`];
    const patientId = custom('patientId');
    return {
      sub: claims.sub,
      name: typeof custom('name') === 'string' ? (custom('name') as string) : '',
      roles: ([] as unknown[]).concat(custom('roles') ?? []).filter(isRole),
      patientId: typeof patientId === 'string' ? patientId : undefined,
    };
  }

  /** Caches the key set for ten minutes; an unknown kid refreshes it at most once a minute (key rotation). */
  private async loadKeys(uri: string, kid: string): Promise<Jwk[]> {
    const now = Date.now();
    const cached = this.keys;
    const fresh = cached && now - cached.loadedAt < 600_000;
    const unknownKid = cached && !cached.list.some((k) => k.kid === kid) && now - cached.loadedAt > 60_000;
    if (!cached || !fresh || unknownKid) this.keys = { loadedAt: now, list: await this.fetchKeys(uri) };
    return this.keys!.list;
  }
}
