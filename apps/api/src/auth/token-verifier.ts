import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, JWTVerifyGetKey } from 'jose';
import { Principal } from './principal';

export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

export interface TokenVerifier {
  /** Resolves the principal for a valid Auth0 access token; rejects otherwise. */
  verify(token: string): Promise<Principal>;
}

/** Verifies Auth0 access tokens. Reads AUTH0_* only on first use and fails closed when unset. */
@Injectable()
export class Auth0TokenVerifier implements TokenVerifier {
  private jwks?: JWTVerifyGetKey;

  async verify(token: string): Promise<Principal> {
    const issuer = process.env.AUTH0_ISSUER;
    const audience = process.env.AUTH0_AUDIENCE;
    const rolesClaim = process.env.AUTH0_ROLES_CLAIM;
    if (!issuer || !audience || !rolesClaim) {
      throw new Error('AUTH0_ISSUER, AUTH0_AUDIENCE and AUTH0_ROLES_CLAIM must be set');
    }
    this.jwks ??= createRemoteJWKSet(new URL(`${issuer.replace(/\/?$/, '/')}.well-known/jwks.json`));
    const { payload } = await jwtVerify(token, this.jwks, { issuer, audience });
    if (!payload.sub) throw new Error('token has no subject');
    const roles = payload[rolesClaim];
    return {
      subject: payload.sub,
      roles: Array.isArray(roles) ? roles.filter((r): r is string => typeof r === 'string') : [],
    };
  }
}
