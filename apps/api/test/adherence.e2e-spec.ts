import { CanActivate, ExecutionContext, INestApplication, Injectable } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Medication } from '../src/adherence/adherence.types';
import { Clock, MedicationListPort } from '../src/adherence/ports';
import { AppModule } from '../src/app.module';
import { corsOptions } from '../src/cors';

const today = '2026-12-24';
const yesterday = '2026-12-23';

const metformin: Medication = {
  id: 'm1',
  name: 'Metformin',
  strength: '500 mg',
  times: ['08:00', '19:00'],
  prescribedOn: '2024-03-12',
};

/** Stands in for the Auth0 guard: puts a verified subject on the request. */
@Injectable()
class FakeAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const sub = req.headers['x-test-sub'];
    if (sub) req.auth = { sub };
    return true;
  }
}

describe('Adherence API (e2e)', () => {
  let app: INestApplication;
  let now = new Date('2026-12-24T10:00:00Z');

  beforeEach(async () => {
    now = new Date('2026-12-24T10:00:00Z');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      providers: [{ provide: APP_GUARD, useClass: FakeAuthGuard }],
    })
      .overrideProvider(MedicationListPort)
      .useValue({ listForPatient: async (id: string) => (id === 'p0' ? [] : [metformin]) })
      .overrideProvider(Clock)
      .useValue({ now: () => now })
      .compile();
    app = moduleRef.createNestApplication();
    app.enableCors(corsOptions());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const as = (sub: string) => ({ 'x-test-sub': sub });

  it('exposes no write route for medications (AC4)', async () => {
    const server = app.getHttpServer();
    await request(server).post('/medications').set(as('p1')).send({}).expect(404);
    await request(server).put('/medications/m1').set(as('p1')).send({}).expect(404);
    await request(server).patch('/medications/m1').set(as('p1')).send({}).expect(404);
    await request(server).delete('/medications/m1').set(as('p1')).expect(404);
  });

  it('lists the medications read-only', async () => {
    const res = await request(app.getHttpServer()).get('/medications').set(as('p1')).expect(200);
    expect(res.body).toEqual([metformin]);
  });

  it('refuses a request without a verified subject', async () => {
    await request(app.getHttpServer()).get('/doses').expect(401);
  });

  it('returns no doses for an empty list (AC5)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/doses?date=${today}`)
      .set(as('p0'))
      .expect(200);
    expect(res.body).toEqual([]);
  });

  it('defaults the dose date to today', async () => {
    const res = await request(app.getHttpServer()).get('/doses').set(as('p1')).expect(200);
    expect(res.body.map((d: { scheduledDate: string }) => d.scheduledDate)).toEqual([today, today]);
  });

  it('rejects a malformed date', async () => {
    await request(app.getHttpServer()).get('/doses?date=tomorrow').set(as('p1')).expect(400);
  });

  it('marks a dose and keeps the sibling unmarked (AC1, AC3)', async () => {
    const server = app.getHttpServer();
    await request(server)
      .put(`/doses/m1:${today}:08:00/mark`)
      .set(as('p1'))
      .send({ mark: 'taken' })
      .expect(200);
    const res = await request(server).get(`/doses?date=${today}`).set(as('p1')).expect(200);
    expect(res.body.map((d: { mark: string | null }) => d.mark)).toEqual(['taken', null]);
  });

  it('rejects a mark other than taken or missed', async () => {
    const server = app.getHttpServer();
    await request(server)
      .put(`/doses/m1:${today}:08:00/mark`)
      .set(as('p1'))
      .send({ mark: 'maybe' })
      .expect(400);
    await request(server).put(`/doses/m1:${today}:08:00/mark`).set(as('p1')).send({}).expect(400);
  });

  it('answers 404 for a dose not scheduled for the patient', async () => {
    await request(app.getHttpServer())
      .put(`/doses/m1:${today}:08:00/mark`)
      .set(as('p0'))
      .send({ mark: 'taken' })
      .expect(404);
  });

  it('answers 409 DOSE_DAY_PASSED for a past day (AC10)', async () => {
    const server = app.getHttpServer();
    const res = await request(server)
      .put(`/doses/m1:${yesterday}:08:00/mark`)
      .set(as('p1'))
      .send({ mark: 'taken' })
      .expect(409);
    expect(res.body.code).toBe('DOSE_DAY_PASSED');
    const doses = await request(server).get(`/doses?date=${yesterday}`).set(as('p1')).expect(200);
    expect(doses.body[0].mark).toBeNull();
  });

  it('allows a dose today at 23:59 and rejects it at 00:00 (AC10)', async () => {
    const server = app.getHttpServer();
    now = new Date('2026-12-24T23:59:00Z');
    await request(server)
      .put(`/doses/m1:${today}:08:00/mark`)
      .set(as('p1'))
      .send({ mark: 'taken' })
      .expect(200);
    now = new Date('2026-12-25T00:00:00Z');
    await request(server)
      .put(`/doses/m1:${today}:08:00/mark`)
      .set(as('p1'))
      .send({ mark: 'missed' })
      .expect(409);
  });

  it('takes the patient from the token, never the query (AC6)', async () => {
    const server = app.getHttpServer();
    await request(server)
      .put(`/doses/m1:${today}:08:00/mark`)
      .set(as('p1'))
      .send({ mark: 'taken', patientId: 'p2' })
      .expect(200);
    await request(server)
      .put(`/doses/m1:${today}:19:00/mark`)
      .set(as('p2'))
      .send({ mark: 'missed' })
      .expect(200);
    const res = await request(server)
      .get('/adherence/history?patientId=p2')
      .set(as('p1'))
      .expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ scheduledTime: '08:00', mark: 'taken' });
  });

  it('allows the configured web origin through CORS and no other', async () => {
    const server = app.getHttpServer();
    const ok = await request(server)
      .options('/doses')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const bad = await request(server)
      .options('/doses')
      .set('Origin', 'http://evil.example')
      .set('Access-Control-Request-Method', 'GET');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });
});
