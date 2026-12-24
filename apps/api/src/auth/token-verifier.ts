import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, JWTVerifyGetKey } from 'jose';
import { ReadingRole } from '../readings/reading.types';

export type Role = ReadingRole;

export interface AuthUser {
  sub: string;
  role: Role;
}

export abstract class TokenVerifier {
  /** Resolves the signed-in user, or rejects when the token is not a valid Auth0 access token. */
  abstract verify(token: string): Promise<AuthUser>;
}

/** Highest privilege first, so a user who is also staff is never treated as a patient. */
const ROLE_PRIORITY: Role[] = ['admin', 'clinician', 'patient'];

@Injectable()
export class Auth0TokenVerifier extends TokenVerifier {
  private jwks?: JWTVerifyGetKey;

  async verify(token: string): Promise<AuthUser> {
    const issuer = process.env.AUTH0_ISSUER_BASE_URL;
    const audience = process.env.AUTH0_AUDIENCE;
    const rolesClaim = process.env.AUTH0_ROLES_CLAIM;
    if (!issuer || !audience || !rolesClaim) throw new Error('Auth0 settings are not configured');

    const base = issuer.endsWith('/') ? issuer : `${issuer}/`;
    this.jwks ??= createRemoteJWKSet(new URL('.well-known/jwks.json', base));
    const { payload } = await jwtVerify(token, this.jwks, { issuer: base, audience });

    const claim = payload[rolesClaim];
    const roles = Array.isArray(claim) ? claim : [claim];
    const role = ROLE_PRIORITY.find((r) => roles.includes(r));
    if (!payload.sub || !role) throw new Error('Token has no subject or known role');
    return { sub: payload.sub, role };
  }
}
