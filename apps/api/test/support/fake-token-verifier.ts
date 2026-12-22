import { UnauthorizedException } from '@nestjs/common';
import { Principal } from '../../src/auth/principal';
import { TokenVerifier } from '../../src/auth/token-verifier';

const PRINCIPALS: Record<string, Principal> = {
  'patient-priya': { sub: 'auth0|priya', role: 'patient', name: 'Priya Raman' },
  'patient-daniel': { sub: 'auth0|daniel', role: 'patient', name: 'Daniel Whitfield' },
  'clinician-okafor': { sub: 'auth0|okafor', role: 'clinician', name: 'Dr Amara Okafor' },
  'clinician-delaney': { sub: 'auth0|cdelaney', role: 'clinician', name: 'Dr Sam Delaney' },
  'admin-root': { sub: 'auth0|admin', role: 'admin', name: 'Admin Root' },
};

export class FakeTokenVerifier extends TokenVerifier {
  async verify(token: string): Promise<Principal> {
    const principal = PRINCIPALS[token];
    if (!principal) throw new UnauthorizedException();
    return principal;
  }
}
