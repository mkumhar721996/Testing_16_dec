import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AuthUser, CARE_TEAM_DIRECTORY } from '../src/auth/record-access.policy';
import { TokenVerifier } from '../src/auth/token-verifier';
import { CLINICAL_BACKGROUND_REPOSITORY } from '../src/clinical-background/clinical-background.repository';
import { InMemoryClinicalBackgroundRepository } from '../src/clinical-background/in-memory-clinical-background.repository';

const patientId = '11111111-1111-4111-8111-111111111111';
const otherPatientId = '22222222-2222-4222-8222-222222222222';

const users: Record<string, AuthUser> = {
  'patient-own': { sub: 'pat', name: 'Marcus Delaney', roles: ['patient'], patientId },
  'patient-other': { sub: 'pat2', name: 'Someone', roles: ['patient'], patientId: otherPatientId },
  clinician: { sub: 'clin-a', name: 'Dr Amara Okafor', roles: ['clinician'] },
  'clinician-b': { sub: 'clin-b', name: 'Dr Samuel Brandt', roles: ['clinician'] },
  'clinician-unassigned': { sub: 'clin-x', name: 'Dr Other', roles: ['clinician'] },
  admin: { sub: 'adm', name: 'Admin', roles: ['admin'] },
};

class FakeVerifier extends TokenVerifier {
  async verify(token: string): Promise<AuthUser> {
    const user = users[token];
    if (!user) throw new Error('bad token');
    return user;
  }
}

describe('Clinical background (e2e)', () => {
  let app: INestApplication;
  const base = `/patients/${patientId}/clinical-background`;
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const add = (token: string, body: object) =>
    request(app.getHttpServer()).post(`${base}/entries`).set(as(token)).send(body);
  const read = (token: string) => request(app.getHttpServer()).get(base).set(as(token));
  const dto = (name: string, expectedVersion: number, category = 'history', status = 'Past') => ({
    category,
    name,
    status,
    detail: '',
    expectedVersion,
  });

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TokenVerifier)
      .useValue(new FakeVerifier())
      .overrideProvider(CLINICAL_BACKGROUND_REPOSITORY)
      .useValue(new InMemoryClinicalBackgroundRepository())
      .overrideProvider(CARE_TEAM_DIRECTORY)
      .useValue({
        isAssigned: async (id: string, pid: string) => pid === patientId && ['clin-a', 'clin-b'].includes(id),
      })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('AC1: a clinician adds an entry that the next read shows', async () => {
    await add('clinician', dto('Tonsillectomy', 0)).expect(201);
    const res = await read('clinician').expect(200);
    expect(res.body.entries).toHaveLength(1);
    expect(res.body.entries[0]).toMatchObject({ name: 'Tonsillectomy', category: 'history' });
    expect(res.body.version).toBe(1);
    expect(res.body.permissions).toEqual({ canEdit: true, canExport: false, canDelete: false });
  });

  it('AC1: a blank name is a 400', async () => {
    const res = await add('clinician', dto(' ', 0)).expect(400);
    expect(res.body.message).toBe('Name is required');
  });

  it('AC2: a clinician changes an entry', async () => {
    const created = await add('clinician', dto('Penicillin', 0, 'allergies', 'Severe')).expect(201);
    await request(app.getHttpServer())
      .patch(`${base}/entries/${created.body.entry.id}`)
      .set(as('clinician'))
      .send({ name: 'Penicillin', status: 'Moderate', detail: '', expectedVersion: 1 })
      .expect(200);
    const res = await read('clinician').expect(200);
    expect(res.body.entries[0].status).toBe('Moderate');
  });

  it('AC3: a patient reads their own entries; another patient is refused', async () => {
    for (const [i, name] of ['A', 'B', 'C'].entries()) await add('clinician', dto(name, i)).expect(201);
    const res = await read('patient-own').expect(200);
    expect(res.body.entries).toHaveLength(3);
    await read('patient-other').expect(403);
    await read('clinician-unassigned').expect(403);
  });

  it('AC4: a patient write is refused and the record has no edit permission', async () => {
    await add('patient-own', dto('Peanuts', 0)).expect(403);
    const res = await read('patient-own').expect(200);
    expect(res.body.permissions.canEdit).toBe(false);
    expect(res.body.entries).toHaveLength(0);
  });

  it.each(['patient-own', 'clinician'])('AC7: %s export and delete are refused and the entry survives', async (token) => {
    const created = await add('clinician', dto('Asthma', 0, 'conditions', 'Active')).expect(201);
    const id = created.body.entry.id;
    await request(app.getHttpServer()).get(`${base}/export`).set(as(token)).expect(403);
    await request(app.getHttpServer()).delete(`${base}/entries/${id}`).set(as(token)).expect(403);
    expect((await read('clinician')).body.entries).toHaveLength(1);
  });

  it('AC7: an admin exports and deletes', async () => {
    const created = await add('clinician', dto('Asthma', 0, 'conditions', 'Active')).expect(201);
    const exported = await request(app.getHttpServer()).get(`${base}/export`).set(as('admin')).expect(200);
    expect(exported.body.entries).toHaveLength(1);
    await request(app.getHttpServer())
      .delete(`${base}/entries/${created.body.entry.id}`)
      .set(as('admin'))
      .expect(204);
    expect((await read('admin')).body.entries).toHaveLength(0);
  });

  it('AC7: no or an invalid token is a 401 on every route', async () => {
    const server = app.getHttpServer();
    const routes = [
      request(server).get(base),
      request(server).post(`${base}/entries`).send({}),
      request(server).patch(`${base}/entries/x`).send({}),
      request(server).get(`${base}/export`),
      request(server).delete(`${base}/entries/x`),
    ];
    for (const route of routes) await route.expect(401);
    await request(server).get(base).set(as('forged')).expect(401);
  });

  it('GET /health stays public', () => request(app.getHttpServer()).get('/health').expect(200));

  it('AC8: the second save is refused until the record is reloaded', async () => {
    const created = await add('clinician', dto('Asthma', 0, 'conditions', 'Active')).expect(201);
    const path = `${base}/entries/${created.body.entry.id}`;
    const change = (token: string, version: number, status: string) =>
      request(app.getHttpServer())
        .patch(path)
        .set(as(token))
        .send({ name: 'Asthma', status, detail: '', expectedVersion: version });
    await change('clinician', 1, 'Managed').expect(200);
    const refused = await change('clinician-b', 1, 'Resolved').expect(409);
    expect(refused.body.code).toBe('STALE_RECORD');
    expect(refused.body.lastUpdatedByName).toBe('Dr Amara Okafor');
    const reloaded = await read('clinician-b').expect(200);
    expect(reloaded.body.version).toBe(2);
    await change('clinician-b', 2, 'Resolved').expect(200);
  });
});
