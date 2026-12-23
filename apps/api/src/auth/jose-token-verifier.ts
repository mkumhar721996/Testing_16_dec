import { createRemoteJWKSet, jwtVerify, JWTVerifyGetKey } from 'jose';
import { AuthUser, Role } from './auth.types';
import { TokenVerifier } from './token-verifier';

/** Most privileged first: a token carrying several roles gets the highest. */
const ROLES: Role[] = ['admin', 'clinician', 'patient'];

/** Validates Auth0 access tokens: signature (JWKS), issuer and audience; role from a namespaced claim. */
export class JoseTokenVerifier implements TokenVerifier {
  private jwks?: JWTVerifyGetKey;

  async verify(token: string): Promise<AuthUser> {
    const issuer = process.env.AUTH0_ISSUER_URL;
    const audience = process.env.AUTH0_AUDIENCE;
    if (!issuer || !audience) throw new Error('Auth0 is not configured');

    this.jwks ??= createRemoteJWKSet(new URL('.well-known/jwks.json', issuer.endsWith('/') ? issuer : `${issuer}/`));
    const { payload } = await jwtVerify(token, this.jwks, { issuer, audience });

    const claim = process.env.AUTH0_ROLES_CLAIM ?? 'roles';
    const claimed = payload[claim];
    const roles = Array.isArray(claimed) ? claimed : [];
    const role = ROLES.find((r) => roles.includes(r));
    if (!role || !payload.sub) throw new Error('Token has no known role');

    const name = typeof payload.name === 'string' ? payload.name : payload.sub;
    return { id: payload.sub, name, role };
  }
}
