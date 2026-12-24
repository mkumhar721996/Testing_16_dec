import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { CLOCK, PROVIDER_GATEWAY } from '../src/device-imports/device-imports.ports';

describe('Device imports (e2e)', () => {
  let app: INestApplication;
  const gateway = { exchangeGrant: jest.fn() };
  const clock = { now: () => new Date('2026-06-15T12:00:00Z') };
  const reading = {
    externalId: 'ext-1',
    measurement: 'glucose',
    value: 5.4,
    unit: 'mmol/L',
    measuredAt: '2026-06-14T08:00:00Z',
  };
  const as = (patient: string) => ({ 'x-test-patient': patient });

  beforeEach(async () => {
    gateway.exchangeGrant.mockReset();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PROVIDER_GATEWAY)
      .useValue(gateway)
      .overrideProvider(CLOCK)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    // Stands in for the Auth0 guard, which sets the authenticated user on the request.
    app.use((req: { user?: { id: string }; headers: Record<string, string> }, _res: unknown, next: () => void) => {
      const id = req.headers['x-test-patient'];
      if (id) req.user = { id };
      next();
    });
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const connect = async (patient: string, kind = 'glucose_meter') => {
    gateway.exchangeGrant.mockResolvedValue({ kind, readGranted: true });
    const res = await request(app.getHttpServer())
      .post('/device-connections')
      .set(as(patient))
      .send({ provider: 'acme', grant: 'g' })
      .expect(201);
    return res.body.id as string;
  };

  it('AC3: a granted device is listed as connected', async () => {
    await connect('p1');
    const res = await request(app.getHttpServer()).get('/device-connections').set(as('p1')).expect(200);
    expect(res.body.map((c: { kind: string }) => c.kind)).toEqual(['glucose_meter']);
  });

  it('AC4: another kind of device is rejected and not listed', async () => {
    gateway.exchangeGrant.mockResolvedValue({ kind: 'blood_pressure_cuff', readGranted: true });
    await request(app.getHttpServer())
      .post('/device-connections')
      .set(as('p1'))
      .send({ provider: 'acme', grant: 'g' })
      .expect(400);
    const res = await request(app.getHttpServer()).get('/device-connections').set(as('p1')).expect(200);
    expect(res.body).toEqual([]);
  });

  it('AC1: an imported reading appears in history', async () => {
    const id = await connect('p1', 'fitness_tracker');
    const res = await request(app.getHttpServer())
      .post(`/device-connections/${id}/readings`)
      .set(as('p1'))
      .send(reading)
      .expect(201);
    expect(res.body).toEqual({ status: 'imported' });
    const history = await request(app.getHttpServer()).get('/imported-readings').set(as('p1')).expect(200);
    expect(history.body).toHaveLength(1);
  });

  it('AC2: a patient without a device sees no imported readings', async () => {
    const id = await connect('p1');
    await request(app.getHttpServer()).post(`/device-connections/${id}/readings`).set(as('p1')).send(reading);
    const history = await request(app.getHttpServer()).get('/imported-readings').set(as('p2')).expect(200);
    expect(history.body).toEqual([]);
  });

  it('AC5: a duplicate reading yields one history entry', async () => {
    const id = await connect('p1');
    const post = () =>
      request(app.getHttpServer()).post(`/device-connections/${id}/readings`).set(as('p1')).send(reading);
    await post();
    expect((await post()).body).toEqual({ status: 'duplicate' });
    const history = await request(app.getHttpServer()).get('/imported-readings').set(as('p1'));
    expect(history.body).toHaveLength(1);
  });

  it('AC6: a reading that cannot be imported is not shown', async () => {
    const id = await connect('p1');
    const res = await request(app.getHttpServer())
      .post(`/device-connections/${id}/readings`)
      .set(as('p1'))
      .send({ ...reading, value: 'abc' })
      .expect(201);
    expect(res.body).toEqual({ status: 'failed' });
    const history = await request(app.getHttpServer()).get('/imported-readings').set(as('p1'));
    expect(history.body).toEqual([]);
  });

  it('AC7: a reading under 30 years old is shown, an older one is not', async () => {
    const id = await connect('p1');
    const post = (body: object) =>
      request(app.getHttpServer()).post(`/device-connections/${id}/readings`).set(as('p1')).send(body);
    await post({ ...reading, externalId: 'recent', measuredAt: '1996-06-16T12:00:00Z' });
    await post({ ...reading, externalId: 'old', value: 7, measuredAt: '1996-06-14T12:00:00Z' });
    const history = await request(app.getHttpServer()).get('/imported-readings').set(as('p1'));
    expect(history.body.map((r: { externalId: string }) => r.externalId)).toEqual(['recent']);
  });

  it('refuses a request without a signed-in patient', async () => {
    await request(app.getHttpServer()).get('/imported-readings').expect(401);
  });
});
