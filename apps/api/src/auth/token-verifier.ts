import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { AuthUser } from './record-access.policy';

/** Validates an Auth0 access token and returns the signed-in user. Replaced by a fake in tests. */
export abstract class TokenVerifier {
  abstract verify(token: string): Promise<AuthUser>;
}

@Injectable()
export class JoseTokenVerifier extends TokenVerifier {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;

  async verify(token: string): Promise<AuthUser> {
    const issuerBase = process.env.AUTH0_ISSUER_BASE_URL;
    const audience = process.env.AUTH0_AUDIENCE;
    if (!issuerBase || !audience) throw new Error('AUTH0_ISSUER_BASE_URL and AUTH0_AUDIENCE are not set');
    const issuer = issuerBase.endsWith('/') ? issuerBase : `${issuerBase}/`;
    this.jwks ??= createRemoteJWKSet(new URL('.well-known/jwks.json', issuer));
    const { payload } = await jwtVerify(token, this.jwks, { issuer, audience });
    const roles = payload[process.env.AUTH0_ROLES_CLAIM ?? 'https://app/roles'];
    const patientId = payload[process.env.AUTH0_PATIENT_CLAIM ?? 'https://app/patient_id'];
    if (!payload.sub) throw new Error('Token has no subject');
    return {
      sub: payload.sub,
      name: typeof payload.name === 'string' ? payload.name : payload.sub,
      roles: Array.isArray(roles) ? roles.filter((r): r is string => typeof r === 'string') : [],
      patientId: typeof patientId === 'string' ? patientId : undefined,
    };
  }
}
