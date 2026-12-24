import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { AuthUser, TokenVerifier } from '../src/auth/token-verifier';
import { corsOptions } from '../src/cors';
import { READINGS_REPOSITORY } from '../src/readings/readings.repository';
import { InMemoryReadingsRepository } from '../src/readings/in-memory-readings.repository';

class FakeTokenVerifier extends TokenVerifier {
  private readonly users: Record<string, AuthUser> = {
    'token-a': { sub: 'patient-a', role: 'patient' },
    'token-b': { sub: 'patient-b', role: 'patient' },
    'token-clinician': { sub: 'clinician-1', role: 'clinician' },
    'token-admin': { sub: 'admin-1', role: 'admin' },
  };
  async verify(token: string): Promise<AuthUser> {
    const user = this.users[token];
    if (!user) throw new Error('invalid token');
    return user;
  }
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const weight = { type: 'weight', value: 72.4, unit: 'kg', measuredAt: '2026-12-01T08:00:00Z', source: 'web' };

describe('Readings (e2e)', () => {
  let app: INestApplication;
  const origin = 'http://localhost:5173';

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(TokenVerifier)
      .useClass(FakeTokenVerifier)
      .overrideProvider(READINGS_REPOSITORY)
      .useValue(new InMemoryReadingsRepository())
      .compile();
    app = moduleRef.createNestApplication();
    app.enableCors(corsOptions({ WEB_ORIGIN: `${origin},http://other.test` }));
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('saves a reading and lists it in the history (AC1-AC4)', async () => {
    const created = await request(server()).post('/readings').set(bearer('token-a')).send({ ...weight, note: 'Fasting' });
    expect(created.status).toBe(201);
    await request(server()).post('/readings').set(bearer('token-a')).send({ ...weight, value: 73 }).expect(201);

    const list = await request(server()).get('/readings').set(bearer('token-a')).expect(200);
    expect(list.body).toHaveLength(2);
    expect(list.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ value: 72.4, unit: 'kg', measuredAt: '2026-12-01T08:00:00.000Z', note: 'Fasting' }),
        expect.objectContaining({ value: 73, note: null }),
      ]),
    );
  });

  it('names the missing or invalid field (AC13-AC15)', async () => {
    const { value: _value, ...noValue } = weight;
    const missingValue = await request(server()).post('/readings').set(bearer('token-a')).send(noValue);
    expect(missingValue.status).toBe(400);
    expect(missingValue.body.errors[0]).toMatchObject({ field: 'value', code: 'missing' });

    const { unit: _unit, ...noUnit } = weight;
    const missingUnit = await request(server()).post('/readings').set(bearer('token-a')).send(noUnit);
    expect(missingUnit.body.errors[0]).toMatchObject({ field: 'unit', code: 'missing' });

    const future = await request(server())
      .post('/readings')
      .set(bearer('token-a'))
      .send({ ...weight, measuredAt: new Date(Date.now() + 3600_000).toISOString() });
    expect(future.status).toBe(400);
    expect(future.body.errors[0]).toMatchObject({ field: 'measuredAt', code: 'invalid' });
  });

  it.each(['token-clinician', 'token-admin'])('refuses staff %s on every readings route (AC5)', async (token) => {
    const created = await request(server()).post('/readings').set(bearer('token-a')).send(weight);
    await request(server()).post('/readings').set(bearer(token)).send(weight).expect(403);
    await request(server()).patch(`/readings/${created.body.id}`).set(bearer(token)).send({ value: 1 }).expect(403);
    await request(server()).delete(`/readings/${created.body.id}`).set(bearer(token)).expect(403);
    await request(server()).get('/readings').set(bearer(token)).expect(403);
  });

  it('lets the owner edit and delete (AC6, AC8)', async () => {
    const created = await request(server()).post('/readings').set(bearer('token-a')).send(weight);
    const edited = await request(server())
      .patch(`/readings/${created.body.id}`)
      .set(bearer('token-a'))
      .send({ value: 73 })
      .expect(200);
    expect(edited.body.value).toBe(73);
    await request(server()).delete(`/readings/${created.body.id}`).set(bearer('token-a')).expect(204);
    const list = await request(server()).get('/readings').set(bearer('token-a')).expect(200);
    expect(list.body).toEqual([]);
  });

  it('refuses another patient editing or deleting a reading (AC7)', async () => {
    const created = await request(server()).post('/readings').set(bearer('token-a')).send(weight);
    await request(server()).patch(`/readings/${created.body.id}`).set(bearer('token-b')).send({ value: 1 }).expect(403);
    await request(server()).delete(`/readings/${created.body.id}`).set(bearer('token-b')).expect(403);
    const list = await request(server()).get('/readings').set(bearer('token-a')).expect(200);
    expect(list.body[0].value).toBe(72.4);
    const other = await request(server()).get('/readings').set(bearer('token-b')).expect(200);
    expect(other.body).toEqual([]);
  });

  it('answers 401 without a valid token', async () => {
    await request(server()).get('/readings').expect(401);
    await request(server()).get('/readings').set(bearer('nope')).expect(401);
  });

  it('shows web and mobile readings in one history (AC17)', async () => {
    await request(server()).post('/readings').set(bearer('token-a')).send({ ...weight, source: 'web' }).expect(201);
    await request(server()).post('/readings').set(bearer('token-a')).send({ ...weight, source: 'mobile' }).expect(201);
    const list = await request(server()).get('/readings').set(bearer('token-a')).expect(200);
    expect(list.body.map((r: { source: string }) => r.source).sort()).toEqual(['mobile', 'web']);
  });

  it('keeps /health open', async () => {
    await request(server()).get('/health').expect(200);
  });

  it('allows the browser preflight from the web origin only (AC9, AC10)', async () => {
    const ok = await request(server())
      .options('/readings')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(ok.headers['access-control-allow-origin']).toBe(origin);
    expect(ok.headers['access-control-allow-headers']).toContain('Authorization');

    const denied = await request(server())
      .options('/readings')
      .set('Origin', 'http://evil.test')
      .set('Access-Control-Request-Method', 'POST');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});
