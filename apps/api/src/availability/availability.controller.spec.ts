import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthModule } from '../auth/auth.module';
import { AuthUser } from '../auth/auth.types';
import { TOKEN_VERIFIER, TokenVerifier } from '../auth/token-verifier';
import { AppointmentReader, APPOINTMENT_READER } from './appointment-reader';
import { AVAILABILITY_REPOSITORY } from './availability.repository';
import { AvailabilityModule } from './availability.module';
import { BookedAppointment } from './availability.types';
import { InMemoryAvailabilityRepository } from './in-memory-availability.repository';

const users: Record<string, AuthUser> = {
  'clinician-c1': { id: 'c1', name: 'Dr Priya Raman', role: 'clinician' },
  'clinician-c2': { id: 'c2', name: 'Dr Samuel Adeyemi', role: 'clinician' },
  'admin-1': { id: 'admin-1', name: 'Admin', role: 'admin' },
  'patient-1': { id: 'p1', name: 'Amara Okafor', role: 'patient' },
};

const fakeVerifier: TokenVerifier = {
  async verify(token) {
    const user = users[token];
    if (!user) throw new Error('bad token');
    return user;
  },
};

const mondayHours = { days: [{ weekday: 1, startTime: '09:00', endTime: '17:00' }] };

describe('AvailabilityController', () => {
  let app: INestApplication;
  let booked: BookedAppointment[];

  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    booked = [
      { id: 'a1', patientName: 'Amara Okafor', date: '2026-12-29', startTime: '10:00', status: 'Booked' },
    ];
    const reader: AppointmentReader = { listBooked: async (id) => (id === 'c1' ? booked : []) };
    const moduleRef = await Test.createTestingModule({ imports: [AuthModule, AvailabilityModule] })
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(fakeVerifier)
      .overrideProvider(AVAILABILITY_REPOSITORY)
      .useValue(new InMemoryAvailabilityRepository())
      .overrideProvider(APPOINTMENT_READER)
      .useValue(reader)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('shows the weekly hours the clinician set (AC1)', async () => {
    await http().put('/clinicians/c1/weekly-hours').set(as('clinician-c1')).send(mondayHours).expect(200);
    const res = await http().get('/clinicians/c1/availability').set(as('clinician-c1')).expect(200);
    expect(res.body.weeklyHours).toEqual(mondayHours.days);
  });

  it('lists an added exception (AC2)', async () => {
    await http()
      .post('/clinicians/c1/exceptions')
      .set(as('clinician-c1'))
      .send({ type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: 'Winter break' })
      .expect(201);
    const res = await http().get('/clinicians/c1/availability').set(as('clinician-c1')).expect(200);
    expect(res.body.exceptions).toEqual([
      expect.objectContaining({ type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: 'Winter break' }),
    ]);
  });

  it('removes an exception', async () => {
    const added = await http()
      .post('/clinicians/c1/exceptions')
      .set(as('clinician-c1'))
      .send({ type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01' });
    const id = added.body.availability.exceptions[0].id;
    await http().delete(`/clinicians/c1/exceptions/${id}`).set(as('clinician-c1')).expect(200);
    const res = await http().get('/clinicians/c1/availability').set(as('clinician-c1'));
    expect(res.body.exceptions).toEqual([]);
  });

  it('registers a clinician on their first write, before any row references them', async () => {
    await http().put('/clinicians/c1/weekly-hours').set(as('clinician-c1')).send(mondayHours).expect(200);
    const res = await http().get('/clinicians').set(as('admin-1')).expect(200);
    expect(res.body).toEqual([{ id: 'c1', name: 'Dr Priya Raman' }]);
  });

  it('registers a clinician on their first exception too', async () => {
    await http()
      .post('/clinicians/c2/exceptions')
      .set(as('clinician-c2'))
      .send({ type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01' })
      .expect(201);
    const res = await http().get('/clinicians').set(as('admin-1')).expect(200);
    expect(res.body).toEqual([{ id: 'c2', name: 'Dr Samuel Adeyemi' }]);
  });

  it('answers 404 when an admin writes for a clinician that does not exist', async () => {
    await http().put('/clinicians/nobody/weekly-hours').set(as('admin-1')).send(mondayHours).expect(404);
    await http()
      .post('/clinicians/nobody/exceptions')
      .set(as('admin-1'))
      .send({ type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01' })
      .expect(404);
  });

  it('lets an admin change any clinician and the clinician sees it (AC3)', async () => {
    await http().get('/clinicians/c1/availability').set(as('clinician-c1')).expect(200);
    await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('admin-1'))
      .send({ days: [{ weekday: 1, startTime: '09:00', endTime: '10:00' }] })
      .expect(200);
    const res = await http().get('/clinicians/c1/availability').set(as('clinician-c1')).expect(200);
    expect(res.body.weeklyHours[0].endTime).toBe('10:00');
  });

  it('lists clinicians for an admin only, once they have opened their availability (AC3)', async () => {
    await http().get('/clinicians/c1/availability').set(as('clinician-c1')).expect(200);
    const res = await http().get('/clinicians').set(as('admin-1')).expect(200);
    expect(res.body).toEqual([{ id: 'c1', name: 'Dr Priya Raman' }]);
    await http().get('/clinicians').set(as('clinician-c1')).expect(403);
  });

  it('refuses a clinician changing another clinician (AC4)', async () => {
    await http().put('/clinicians/c2/weekly-hours').set(as('clinician-c1')).send(mondayHours).expect(403);
    await http()
      .post('/clinicians/c2/exceptions')
      .set(as('clinician-c1'))
      .send({ type: 'leave', startDate: '2026-12-28', endDate: '2026-12-29' })
      .expect(403);
    await http().delete('/clinicians/c2/exceptions/x').set(as('clinician-c1')).expect(403);
    await http().get('/clinicians/c2/availability').set(as('clinician-c1')).expect(403);
    await http().put('/clinicians/c2/weekly-hours').set(as('patient-1')).send(mondayHours).expect(403);
    const res = await http().get('/clinicians/c2/availability').set(as('clinician-c2')).expect(200);
    expect(res.body).toEqual({ weeklyHours: [], exceptions: [] });
  });

  it('refuses a request without a valid token (AC4)', async () => {
    await http().put('/clinicians/c1/weekly-hours').send(mondayHours).expect(401);
    await http().get('/clinicians/c1/slots?date=2026-12-21').set(as('nobody')).expect(401);
  });

  it('rejects invalid bodies with 400', async () => {
    await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('clinician-c1'))
      .send({ days: [{ weekday: 1, startTime: '10:00', endTime: '09:00' }] })
      .expect(400);
    await http().post('/clinicians/c1/exceptions').set(as('clinician-c1')).send({ type: 'x' }).expect(400);
  });

  it('shows exactly two slots for 09:00 to 10:00 to a patient (AC5)', async () => {
    await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('clinician-c1'))
      .send({ days: [{ weekday: 1, startTime: '09:00', endTime: '10:00' }] });
    const res = await http().get('/clinicians/c1/slots?date=2026-12-21').set(as('patient-1')).expect(200);
    expect(res.body.slots).toEqual(['09:00', '09:30']);
    await http().get('/clinicians/c1/slots?date=bad').set(as('patient-1')).expect(400);
  });

  it('keeps a booked appointment booked and returns it to the person saving (AC6, AC7)', async () => {
    const copy = structuredClone(booked);
    await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('clinician-c1'))
      .send({ days: [{ weekday: 2, startTime: '09:00', endTime: '17:00' }] })
      .expect(200);
    const res = await http()
      .post('/clinicians/c1/exceptions')
      .set(as('clinician-c1'))
      .send({ type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: '' })
      .expect(201);
    expect(res.body.affectedAppointments).toEqual(copy);
    expect(booked).toEqual(copy);

    const reduced = await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('admin-1'))
      .send({ days: [{ weekday: 2, startTime: '09:00', endTime: '10:00' }] })
      .expect(200);
    expect(reduced.body.affectedAppointments).toEqual([]); // already under leave before the change
    expect(booked).toEqual(copy);
  });

  it('lists the appointment a reduction removes (AC7)', async () => {
    await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('clinician-c1'))
      .send({ days: [{ weekday: 2, startTime: '09:00', endTime: '17:00' }] });
    const res = await http()
      .put('/clinicians/c1/weekly-hours')
      .set(as('clinician-c1'))
      .send({ days: [{ weekday: 2, startTime: '09:00', endTime: '10:00' }] })
      .expect(200);
    expect(res.body.affectedAppointments).toEqual([
      { id: 'a1', patientName: 'Amara Okafor', date: '2026-12-29', startTime: '10:00', status: 'Booked' },
    ]);
  });

  it('shows no slot in removed hours or on leave (AC8)', async () => {
    const put = (days: unknown[]) => http().put('/clinicians/c1/weekly-hours').set(as('clinician-c1')).send({ days });
    const slots = async (date: string) =>
      (await http().get(`/clinicians/c1/slots?date=${date}`).set(as('patient-1'))).body.slots;

    await put([
      { weekday: 3, startTime: '09:00', endTime: '17:00' },
      { weekday: 4, startTime: '09:00', endTime: '17:00' },
    ]);
    expect((await slots('2026-12-24')).length).toBeGreaterThan(0);
    await put([{ weekday: 3, startTime: '09:00', endTime: '17:00' }]);
    expect(await slots('2026-12-24')).toEqual([]);

    await put([{ weekday: 3, startTime: '09:00', endTime: '10:00' }]);
    expect(await slots('2026-12-23')).not.toContain('10:00');

    await http()
      .post('/clinicians/c1/exceptions')
      .set(as('clinician-c1'))
      .send({ type: 'leave', startDate: '2026-12-30', endDate: '2026-12-30' });
    expect(await slots('2026-12-30')).toEqual([]);
  });
});
