import { Principal, Role } from '../auth/principal';
import { TokenVerifier } from '../auth/token-verifier';
import { RecordContent } from '../privacy-requests/record-content.port';

/** Test double for Auth0: the token is `role:userId[:patientId]`. */
export class FakeTokenVerifier implements TokenVerifier {
  async verify(token: string): Promise<Principal> {
    const [role, userId, patientId] = token.split(':');
    if (!['patient', 'clinician', 'admin'].includes(role) || !userId) throw new Error('bad token');
    return { userId, role: role as Role, ...(patientId ? { patientId } : {}) };
  }
}

export const bearer = (role: Role, userId: string, patientId?: string) =>
  `Bearer ${[role, userId, patientId].filter(Boolean).join(':')}`;

export function seededRecord(name = 'Marcus Delaney'): RecordContent {
  return {
    profile: {
      name,
      dateOfBirth: '1980-04-02',
      address: '1 High Street',
      phone: '555-0100',
      email: 'patient@example.test',
    },
    medicalHistory: [{ entry: 'a' }, { entry: 'b' }],
    allergies: [{ substance: 'penicillin' }],
    conditions: [{ name: 'asthma' }, { name: 'eczema' }],
    documents: [1, 2, 3, 4].map((n) => ({
      name: `doc-${n}.txt`,
      mimeType: 'text/plain',
      bytes: Buffer.from(`document ${n}`),
    })),
  };
}
