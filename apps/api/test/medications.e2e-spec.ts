import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { Principal } from '../src/auth/principal';
import { TOKEN_VERIFIER } from '../src/auth/token-verifier';
import { InMemoryMedicationRepository } from '../src/medications/in-memory-medication.repository';
import { sampleData } from '../src/medications/fixtures';
import { MedicationRepository } from '../src/medications/medication.repository';

const principals: Record<string, Principal> = {
  'patient-p1': { subject: 'auth0|patient-1', roles: ['patient'] },
  'patient-p2': { subject: 'auth0|patient-2', roles: ['patient'] },
  'caregiver-p1': { subject: 'auth0|caregiver-1', roles: ['caregiver'] },
  'caregiver-other': { subject: 'auth0|caregiver-2', roles: ['caregiver'] },
  doctor: { subject: 'auth0|doctor-1', roles: ['doctor'] },
  admin: { subject: 'auth0|admin-1', roles: ['admin'] },
};

const fakeVerifier = {
  verify: async (token: string) => {
    const principal = principals[token];
    if (!principal) throw new Error('invalid token');
    return principal;
  },
};

describe('Medications (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(fakeVerifier)
      .overrideProvider(MedicationRepository)
      .useValue(new InMemoryMedicationRepository(sampleData()))
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const list = (token: string, patientId = 'p1') =>
    request(app.getHttpServer()).get(`/patients/${patientId}/medications`).set(as(token));

  it('refuses a request without a token', async () => {
    await request(app.getHttpServer()).get('/patients/p1/medications').expect(401);
  });

  it('shows a patient their current medications with name, dose and frequency (AC1, AC6, AC7)', async () => {
    const res = await list('patient-p1');
    expect(res.status).toBe(200);
    expect(res.body.medications.map((m: { name: string }) => m.name)).toEqual(['Metformin']);
    expect(res.body.medications[0]).toMatchObject({
      name: 'Metformin',
      dose: '500 mg tablet',
      frequency: 'Twice a day with meals',
    });
    expect(res.body.patient).toEqual({ id: 'p1', name: 'Maria Okafor', mrn: 'MRN 004821', relationship: 'self' });
  });

  it('returns an empty list for a patient with none (AC8)', async () => {
    const res = await list('patient-p2', 'p2');
    expect(res.status).toBe(200);
    expect(res.body.medications).toEqual([]);
  });

  it('shows a linked caregiver the list (AC4)', async () => {
    const res = await list('caregiver-p1');
    expect(res.status).toBe(200);
    expect(res.body.medications).toHaveLength(1);
  });

  it.each(['caregiver-other', 'doctor', 'admin', 'patient-p2'])('refuses %s', async (token) => {
    expect((await list(token)).status).toBe(403);
  });

  it('lists the patients the user may view', async () => {
    const res = await request(app.getHttpServer()).get('/me/patients').set(as('caregiver-p1'));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 'p1', name: 'Maria Okafor', mrn: 'MRN 004821', relationship: 'caregiver' }]);
  });

  describe.each(['patient-p1', 'caregiver-p1'])('changes by %s (AC3, AC5)', (token) => {
    it.each(['post', 'put', 'patch', 'delete'] as const)('refuses %s', async (verb) => {
      const res = await request(app.getHttpServer())[verb]('/patients/p1/medications').set(as(token));
      expect(res.status).toBe(403);
    });

    it.each(['put', 'patch', 'delete'] as const)('refuses %s on one medication', async (verb) => {
      const res = await request(app.getHttpServer())[verb]('/patients/p1/medications/m1').set(as(token));
      expect(res.status).toBe(403);
    });

    it('leaves the list unchanged after a refused add', async () => {
      const before = (await list(token)).body;
      await request(app.getHttpServer())
        .post('/patients/p1/medications')
        .set(as(token))
        .send({ name: 'Aspirin', dose: '75 mg', frequency: 'Daily' });
      expect((await list(token)).body).toEqual(before);
    });
  });
});
