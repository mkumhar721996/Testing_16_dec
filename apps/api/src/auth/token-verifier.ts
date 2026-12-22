import { UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Principal, Role } from './principal';

/** Injection token: turns a bearer token into a Principal, or throws Unauthorized. */
export abstract class TokenVerifier {
  abstract verify(token: string): Promise<Principal>;
}

const ROLE_PRIORITY: Role[] = ['admin', 'clinician', 'patient'];

export interface Auth0Settings {
  issuerBaseUrl: string;
  audience: string;
  rolesClaim: string;
}

export function readAuth0Settings(env: NodeJS.ProcessEnv = process.env): Auth0Settings {
  const issuerBaseUrl = env.AUTH0_ISSUER_BASE_URL;
  const audience = env.AUTH0_AUDIENCE;
  const rolesClaim = env.AUTH0_ROLES_CLAIM;
  if (!issuerBaseUrl || !audience || !rolesClaim) {
    throw new Error(
      'AUTH0_ISSUER_BASE_URL, AUTH0_AUDIENCE and AUTH0_ROLES_CLAIM must be set; the API refuses to start without them.',
    );
  }
  return { issuerBaseUrl, audience, rolesClaim };
}

export class Auth0TokenVerifier extends TokenVerifier {
  private readonly issuer: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly settings: Auth0Settings) {
    super();
    this.issuer = settings.issuerBaseUrl.replace(/\/+$/, '') + '/';
    this.jwks = createRemoteJWKSet(new URL('.well-known/jwks.json', this.issuer));
  }

  async verify(token: string): Promise<Principal> {
    try {
      const { payload } = await jwtVerify(token, this.jwks, {
        issuer: this.issuer,
        audience: this.settings.audience,
      });
      const claimed = payload[this.settings.rolesClaim];
      const roles = Array.isArray(claimed) ? claimed : [claimed];
      const role = ROLE_PRIORITY.find((r) => roles.includes(r));
      if (!role || !payload.sub) throw new Error('no usable role');
      const name = typeof payload.name === 'string' ? payload.name : payload.sub;
      return { sub: payload.sub, role, name };
    } catch {
      throw new UnauthorizedException();
    }
  }
}
