import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Principal, Role } from './principal';

export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');

export interface TokenVerifier {
  /** Resolves the principal for a valid token; rejects for an invalid one. */
  verify(token: string): Promise<Principal>;
}

const ROLES: Role[] = ['patient', 'clinician', 'admin'];

/** Verifies Auth0 RS256 access tokens against the tenant JWKS (ADR-0007). */
@Injectable()
export class Auth0TokenVerifier implements TokenVerifier {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;

  async verify(token: string): Promise<Principal> {
    const issuerBase = process.env.AUTH0_ISSUER_BASE_URL;
    const audience = process.env.AUTH0_AUDIENCE;
    if (!issuerBase || !audience) throw new Error('Auth0 is not configured');
    const issuer = issuerBase.endsWith('/') ? issuerBase : `${issuerBase}/`;
    this.jwks ??= createRemoteJWKSet(new URL('.well-known/jwks.json', issuer));
    const { payload } = await jwtVerify(token, this.jwks, {
      issuer,
      audience,
      algorithms: ['RS256'],
    });
    const roleClaim = process.env.AUTH0_ROLE_CLAIM ?? 'https://patient-portal/role';
    const patientClaim = process.env.AUTH0_PATIENT_CLAIM ?? 'https://patient-portal/patient_id';
    const raw = payload[roleClaim];
    const role = (Array.isArray(raw) ? raw : [raw]).find((r): r is Role =>
      ROLES.includes(r as Role),
    );
    if (!role || !payload.sub) throw new Error('Token has no known role');
    const patientId = payload[patientClaim];
    return {
      userId: payload.sub,
      role,
      ...(typeof patientId === 'string' ? { patientId } : {}),
    };
  }
}
