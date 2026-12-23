import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TOKEN_VERIFIER } from '../auth/token-verifier';
import { bearer, FakeTokenVerifier, seededRecord } from '../testing/fixtures';
import { InMemoryRecordContent } from './in-memory-record-content';
import { PrivacyRequestsModule } from './privacy-requests.module';
import { RECORD_CONTENT } from './record-content.port';

describe('PrivacyRequestsController', () => {
  let app: INestApplication;
  let content: InMemoryRecordContent;
  let load: jest.SpyInstance;
  const patient = bearer('patient', 'u1', 'p1');
  const admin = bearer('admin', 'a1');
  const clinician = bearer('clinician', 'c1');

  beforeEach(async () => {
    content = new InMemoryRecordContent();
    content.seed('p1', seededRecord());
    load = jest.spyOn(content, 'load');
    const moduleRef = await Test.createTestingModule({ imports: [PrivacyRequestsModule] })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(new FakeTokenVerifier())
      .overrideProvider(RECORD_CONTENT)
      .useValue(content)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  const submit = (type: 'copy' | 'erasure', body: object = {}) =>
    request(app.getHttpServer())
      .post('/privacy-requests')
      .set('Authorization', patient)
      .send({ type, ...body });

  it('accepts a copy request from a signed-in patient (AC1, AC5)', async () => {
    const res = await submit('copy', { patientId: 'p2' }).expect(201);
    expect(res.body).toMatchObject({
      type: 'copy',
      status: 'open',
      reference: expect.stringMatching(/^REQ-\d+$/),
    });
    const mine = await request(app.getHttpServer())
      .get('/privacy-requests/mine')
      .set('Authorization', patient)
      .expect(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].patientId).toBe('p1');
  });

  it('accepts an erasure request from a signed-in patient (AC2)', async () => {
    const res = await submit('erasure').expect(201);
    expect(res.body.type).toBe('erasure');
  });

  it('refuses an unknown request type', async () => {
    await submit('delete' as 'copy').expect(400);
  });

  it('refuses a missing or invalid token with 401', async () => {
    await request(app.getHttpServer()).post('/privacy-requests').send({ type: 'copy' }).expect(401);
    await request(app.getHttpServer())
      .post('/privacy-requests')
      .set('Authorization', 'Bearer nonsense')
      .send({ type: 'copy' })
      .expect(401);
  });

  it('lists the queue for an admin only (AC6)', async () => {
    const created = (await submit('copy').expect(201)).body;
    const res = await request(app.getHttpServer())
      .get('/privacy-requests')
      .set('Authorization', admin)
      .expect(200);
    expect(res.body).toEqual([
      expect.objectContaining({ reference: created.reference, patientName: 'Marcus Delaney' }),
    ]);
    for (const other of [patient, clinician]) {
      await request(app.getHttpServer())
        .get('/privacy-requests')
        .set('Authorization', other)
        .expect(403);
    }
  });

  it('serves the PDF and JSON of a fulfilled copy request from one load (AC8, AC9)', async () => {
    const { id } = (await createdRow('copy')) as { id: string };
    await request(app.getHttpServer())
      .post(`/privacy-requests/${id}/fulfil`)
      .set('Authorization', admin)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/privacy-requests/${id}/copy.pdf`)
      .set('Authorization', admin)
      .expect(200)
      .expect('Content-Type', /application\/pdf/);
    const json = await request(app.getHttpServer())
      .get(`/privacy-requests/${id}/copy.json`)
      .set('Authorization', admin)
      .expect(200)
      .expect('Content-Type', /application\/json/);
    expect(JSON.parse(json.text).profile).toBeDefined();
    expect(load.mock.calls.length).toBe(1); // one load builds the bundle and the counts; never one per download
  });

  it('extends once, then refuses with 409 (AC12, AC13)', async () => {
    const { id, dueAt } = (await createdRow('copy')) as { id: string; dueAt: string };
    const first = await request(app.getHttpServer())
      .post(`/privacy-requests/${id}/extend`)
      .set('Authorization', admin)
      .expect(200);
    expect(first.body.extendedOnce).toBe(true);
    const second = await request(app.getHttpServer())
      .post(`/privacy-requests/${id}/extend`)
      .set('Authorization', admin)
      .expect(409);
    expect(second.body).toMatchObject({ code: 'ALREADY_EXTENDED', dueAt: first.body.dueAt });
    expect(first.body.dueAt).not.toBe(dueAt);
    const mine = await request(app.getHttpServer())
      .get('/privacy-requests/mine')
      .set('Authorization', patient);
    expect(mine.body[0].notices).toHaveLength(1);
  });

  it('refuses extension by a non-admin with 403', async () => {
    const { id } = (await createdRow('copy')) as { id: string };
    for (const other of [patient, clinician]) {
      await request(app.getHttpServer())
        .post(`/privacy-requests/${id}/extend`)
        .set('Authorization', other)
        .expect(403);
    }
  });

  async function createdRow(type: 'copy' | 'erasure') {
    await submit(type).expect(201);
    const queue = await request(app.getHttpServer())
      .get('/privacy-requests')
      .set('Authorization', admin);
    return queue.body[queue.body.length - 1];
  }
});
