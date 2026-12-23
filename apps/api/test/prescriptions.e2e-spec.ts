import { ExecutionContext, INestApplication } from '@nestjs/common';
import { AuthGuard } from '../src/auth/auth.guard';
import { Test } from '@nestjs/testing';
import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { DATABASE_POOL } from '../src/database/database.module';
import { ALLERGY_READER } from '../src/prescriptions/allergy-reader';
import { PrescriptionsModule } from '../src/prescriptions/prescriptions.module';
import { PrescriptionsRepository } from '../src/prescriptions/prescriptions.repository';
import { InteractionRules, Prescription } from '../src/prescriptions/types';

const rules: InteractionRules = {
  drugInteractions: [{ drugA: 'Warfarin', drugB: 'Ibuprofen', description: 'raises the risk of bleeding.' }],
  allergenCrossReactions: [
    { allergen: 'Penicillin', drug: 'Amoxicillin', description: 'Amoxicillin is a penicillin-type antibiotic.' },
  ],
};

const doctor = { sub: 'd1', name: 'Dr. Tomas Weber', roles: ['doctor'] };
const as = (user: unknown) => JSON.stringify(user);
const valid = { medication: 'Atorvastatin', dose: '20 mg tablet', frequency: 'Once daily' };

describe('Prescriptions API (e2e)', () => {
  let app: INestApplication;
  let stored: Prescription[];
  const repo = {
    insert: jest.fn(async (p: Omit<Prescription, 'id' | 'startedAt' | 'status'>) => {
      const row: Prescription = { ...p, id: `rx${stored.length + 1}`, startedAt: new Date().toISOString(), status: 'active' };
      stored.unshift(row);
      return row;
    }),
    listByPatient: jest.fn(async (patientId: string) => stored.filter((p) => p.patientId === patientId)),
    loadRules: jest.fn(async () => rules),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [PrescriptionsModule] })
      .overrideProvider(DATABASE_POOL)
      .useValue({})
      .overrideProvider(PrescriptionsRepository)
      .useValue(repo)
      .overrideProvider(ALLERGY_READER)
      .useValue({ listForPatient: async () => [{ name: 'Penicillin (rash)' }] })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: (ctx: ExecutionContext) => Boolean(ctx.switchToHttp().getRequest().user) })
      .compile();
    app = moduleRef.createNestApplication();
    // Stands in for token validation (AuthGuard has its own unit tests); it sets the user from a header.
    app.use((req: Request & { user?: unknown }, _res: Response, next: NextFunction) => {
      const header = req.headers['x-test-user'];
      if (typeof header === 'string') req.user = JSON.parse(header);
      next();
    });
    await app.init();
  });

  beforeEach(() => {
    stored = [{ id: 'w', patientId: 'p1', medication: 'Warfarin', dose: '5 mg tablet', frequency: 'Once daily', instructions: null, prescriberId: 'd0', prescriberName: 'Dr. X', startedAt: new Date().toISOString(), status: 'active' }];
    repo.insert.mockClear();
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (user: unknown, body: unknown, patient = 'p1') =>
    request(app.getHttpServer()).post(`/patients/${patient}/prescriptions`).set('x-test-user', as(user)).send(body as object);

  it('saves a prescription and lists it for the doctor and for the patient (AC1, AC4, AC5)', async () => {
    const res = await post(doctor, valid);
    expect(res.status).toBe(201);
    const list = await request(app.getHttpServer()).get('/patients/p1/prescriptions').set('x-test-user', as(doctor));
    expect(list.body.map((p: Prescription) => p.medication)).toContain('Atorvastatin');
    const own = await request(app.getHttpServer())
      .get('/patients/p1/prescriptions')
      .set('x-test-user', as({ sub: 'u', name: 'M', roles: ['patient'], patientId: 'p1' }));
    expect(own.status).toBe(200);
    expect(own.body.map((p: Prescription) => p.medication)).toContain('Atorvastatin');
    const other = await request(app.getHttpServer())
      .get('/patients/p1/prescriptions')
      .set('x-test-user', as({ sub: 'u2', name: 'N', roles: ['patient'], patientId: 'p2' }));
    expect(other.status).toBe(403);
  });

  it('answers 409 for a medication interaction and saves nothing, then 201 once acknowledged (AC2, AC9)', async () => {
    const body = { ...valid, medication: 'Ibuprofen' };
    const first = await post(doctor, body);
    expect(first.status).toBe(409);
    expect(first.body).toEqual({
      code: 'interaction_found',
      interactions: [expect.objectContaining({ kind: 'medication', with: 'Warfarin' })],
    });
    expect(repo.insert).not.toHaveBeenCalled();
    const second = await post(doctor, { ...body, acknowledgedInteractions: true });
    expect(second.status).toBe(201);
    expect(repo.insert).toHaveBeenCalledTimes(1);
  });

  it('answers 409 for an allergy match (AC3)', async () => {
    const res = await post(doctor, { ...valid, medication: 'Amoxicillin' });
    expect(res.status).toBe(409);
    expect(res.body.interactions).toEqual([expect.objectContaining({ kind: 'allergy', with: 'Penicillin (rash)' })]);
  });

  it('refuses a patient and an admin (AC6)', async () => {
    const patient = await post({ sub: 'u', name: 'M', roles: ['patient'], patientId: 'p1' }, valid);
    expect(patient.status).toBe(403);
    const admin = await post({ sub: 'a', name: 'A', roles: ['admin'] }, valid);
    expect(admin.status).toBe(403);
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it('answers 400 for a missing medication', async () => {
    const res = await post(doctor, { ...valid, medication: ' ' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Medication is required');
  });

  it('has no refill, renewal or pharmacy endpoint (AC8)', async () => {
    const res = await request(app.getHttpServer())
      .post('/patients/p1/prescriptions/x/refill')
      .set('x-test-user', as(doctor));
    expect(res.status).toBe(404);
  });
});
