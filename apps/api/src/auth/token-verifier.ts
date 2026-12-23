import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Principal, ROLES, Role } from './principal';

/** Turns an Auth0 access token into a principal; throws when the token is not valid. */
export abstract class TokenVerifier {
  abstract verify(token: string): Promise<Principal>;
}

@Injectable()
export class JoseTokenVerifier extends TokenVerifier {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;

  async verify(token: string): Promise<Principal> {
    const issuer = process.env.AUTH0_ISSUER;
    const audience = process.env.AUTH0_AUDIENCE;
    const roleClaim = process.env.AUTH0_ROLE_CLAIM;
    if (!issuer || !audience || !roleClaim) throw new Error('Auth0 settings are missing');
    this.jwks ??= createRemoteJWKSet(new URL('.well-known/jwks.json', issuer.endsWith('/') ? issuer : `${issuer}/`));
    const { payload } = await jwtVerify(token, this.jwks, { issuer, audience });
    const claim = payload[roleClaim];
    const role = (Array.isArray(claim) ? claim[0] : claim) as Role;
    if (!payload.sub || !ROLES.includes(role)) throw new Error('Token has no known role');
    return { id: payload.sub, role, name: typeof payload.name === 'string' ? payload.name : undefined };
  }
}
