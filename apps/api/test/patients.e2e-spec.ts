import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PatientRepository } from '../src/patients/patient.repository';
import { Patient } from '../src/patients/patient.types';
import { auth, createTestApp } from './support/test-app';

describe('Patients (e2e)', () => {
  let app: INestApplication;
  let repo: PatientRepository;
  let daniel: Patient;
  let marcus: Patient;
  let server: ReturnType<INestApplication['getHttpServer']>;

  beforeEach(async () => {
    ({ app, repo, daniel, marcus } = await createTestApp());
    server = app.getHttpServer();
  });

  afterEach(async () => {
    await app.close();
  });

  it('requires a sign-in', async () => {
    await request(server).get('/patients/me').expect(401);
    await request(server).get('/patients/me').set('Authorization', 'Bearer nobody').expect(401);
  });

  it('GET /patients/me shows own demographics and contact details', async () => {
    const res = await request(server).get('/patients/me').set(auth('patient-priya')).expect(200);
    expect(res.body).toMatchObject({
      firstName: 'Priya',
      lastName: 'Raman',
      dateOfBirth: '1986-03-14',
      phone: '07700 900123',
      email: 'priya.raman@example.com',
    });
  });

  it('patient edits own demographics', async () => {
    await request(server)
      .patch('/patients/me')
      .set(auth('patient-priya'))
      .send({ version: 1, language: 'French' })
      .expect(200);
    const res = await request(server).get('/patients/me').set(auth('patient-priya')).expect(200);
    expect(res.body.language).toBe('French');
  });

  it('patient edits own contact details', async () => {
    await request(server)
      .patch('/patients/me')
      .set(auth('patient-priya'))
      .send({ version: 1, phone: '07700 900999' })
      .expect(200);
    const res = await request(server).get('/patients/me').set(auth('patient-priya')).expect(200);
    expect(res.body.phone).toBe('07700 900999');
  });

  it('cannot set review flag, version or id through an edit', async () => {
    const res = await request(server)
      .patch('/patients/me')
      .set(auth('patient-priya'))
      .send({ version: 1, reviewFlag: true, id: 'x', language: 'French' })
      .expect(200);
    expect(res.body.reviewFlag).toBe(false);
    expect(res.body.id).not.toBe('x');
    expect(res.body.version).toBe(2);
  });

  it('patient cannot edit another patient', async () => {
    const before = daniel.phone;
    await request(server)
      .patch(`/patients/${daniel.id}`)
      .set(auth('patient-priya'))
      .send({ version: 1, phone: '1' })
      .expect(403);
    expect((await repo.findById(daniel.id))!.phone).toBe(before);
    await request(server).get(`/patients/${daniel.id}`).set(auth('patient-priya')).expect(403);
  });

  it('patient can open their own record by id', async () => {
    const own = (await repo.findBySub('auth0|priya'))!;
    await request(server).get(`/patients/${own.id}`).set(auth('patient-priya')).expect(200);
  });

  it('clinician edits demographics and contact details', async () => {
    await request(server)
      .patch(`/patients/${marcus.id}`)
      .set(auth('clinician-okafor'))
      .send({ version: 1, sex: 'Female' })
      .expect(200);
    await request(server)
      .patch(`/patients/${marcus.id}`)
      .set(auth('clinician-okafor'))
      .send({ version: 2, email: 'new@example.com' })
      .expect(200);
    const res = await request(server)
      .get(`/patients/${marcus.id}`)
      .set(auth('clinician-okafor'))
      .expect(200);
    expect(res.body).toMatchObject({ sex: 'Female', email: 'new@example.com' });
  });

  it('rejects an invalid edit with per-field messages', async () => {
    const res = await request(server)
      .patch(`/patients/${marcus.id}`)
      .set(auth('clinician-okafor'))
      .send({ version: 1, email: 'm.delaney@' })
      .expect(400);
    expect(res.body.errors.email).toBe('Enter an email like name@example.com.');
  });

  describe('POST /patients', () => {
    const fullNewPatient = {
      firstName: 'Lena',
      lastName: 'Park',
      dateOfBirth: '1995-06-30',
      sex: 'Female',
      language: 'Korean',
      phone: '07700 900321',
      email: 'lena.park@example.com',
      address: '3 High Street, York YO1 7HH',
      emergencyContact: 'Jin Park, 07700 900322',
    };

    it('staff create a patient record', async () => {
      const created = await request(server)
        .post('/patients')
        .set(auth('clinician-okafor'))
        .send(fullNewPatient)
        .expect(201);
      const res = await request(server)
        .get(`/patients/${created.body.id}`)
        .set(auth('clinician-okafor'))
        .expect(200);
      expect(res.body).toMatchObject(fullNewPatient);
    });

    it('a patient cannot create a record', async () => {
      await request(server)
        .post('/patients')
        .set(auth('patient-priya'))
        .send(fullNewPatient)
        .expect(403);
    });

    it('refuses an invalid email', async () => {
      const res = await request(server)
        .post('/patients')
        .set(auth('clinician-okafor'))
        .send({ ...fullNewPatient, email: 'lena@' })
        .expect(400);
      expect(res.body.errors.email).toBe('Enter an email like name@example.com.');
    });

    it('flags a matching record for review', async () => {
      const res = await request(server)
        .post('/patients')
        .set(auth('clinician-okafor'))
        .send({
          ...fullNewPatient,
          firstName: ' marcus ',
          lastName: 'DELANEY',
          dateOfBirth: '1971-11-02',
        })
        .expect(201);
      expect(res.body.reviewFlag).toBe(true);
    });

    it('does not flag a different date of birth or last name', async () => {
      const dob = await request(server)
        .post('/patients')
        .set(auth('clinician-okafor'))
        .send({
          ...fullNewPatient,
          firstName: 'Marcus',
          lastName: 'Delaney',
          dateOfBirth: '1971-11-03',
        })
        .expect(201);
      expect(dob.body.reviewFlag).toBe(false);
      const last = await request(server)
        .post('/patients')
        .set(auth('clinician-okafor'))
        .send({
          ...fullNewPatient,
          firstName: 'Marcus',
          lastName: 'Delany',
          dateOfBirth: '1971-11-02',
        })
        .expect(201);
      expect(last.body.reviewFlag).toBe(false);
    });
  });

  it('no import route', async () => {
    await request(server).post('/patients/import').set(auth('clinician-okafor')).expect(404);
    await request(server).post('/patients/import-csv').set(auth('clinician-okafor')).expect(404);
  });

  describe('export and delete', () => {
    it.each(['patient-priya', 'clinician-okafor'])('non-admin %s is refused', async (token) => {
      await request(server).post(`/patients/${marcus.id}/export`).set(auth(token)).expect(403);
      await request(server).delete(`/patients/${marcus.id}`).set(auth(token)).expect(403);
      expect(await repo.findById(marcus.id)).not.toBeNull();
    });

    it('unauthenticated calls get 401', async () => {
      await request(server).post(`/patients/${marcus.id}/export`).expect(401);
      await request(server).delete(`/patients/${marcus.id}`).expect(401);
    });

    it('an admin is not refused (not implemented yet)', async () => {
      await request(server)
        .post(`/patients/${marcus.id}/export`)
        .set(auth('admin-root'))
        .expect(501);
      await request(server).delete(`/patients/${marcus.id}`).set(auth('admin-root')).expect(501);
      expect(await repo.findById(marcus.id)).not.toBeNull();
    });
  });

  describe('concurrent clinician saves', () => {
    it('warns the second clinician and keeps refusing until reload', async () => {
      await request(server)
        .patch(`/patients/${marcus.id}`)
        .set(auth('clinician-okafor'))
        .send({ version: 1, phone: '07700 900456' })
        .expect(200);
      const res = await request(server)
        .patch(`/patients/${marcus.id}`)
        .set(auth('clinician-delaney'))
        .send({ version: 1, phone: '07700 900789' })
        .expect(409);
      expect(res.body).toMatchObject({
        code: 'RECORD_CHANGED',
        current: { phone: '07700 900456', version: 2 },
        changedBy: 'Dr Amara Okafor',
      });
      expect(res.body.changedAt).toEqual(expect.any(String));

      await request(server)
        .patch(`/patients/${marcus.id}`)
        .set(auth('clinician-delaney'))
        .send({ version: 1, phone: '07700 900789' })
        .expect(409);
      expect((await repo.findById(marcus.id))!.phone).toBe('07700 900456');

      await request(server)
        .patch(`/patients/${marcus.id}`)
        .set(auth('clinician-delaney'))
        .send({ version: 2, phone: '07700 900789' })
        .expect(200);
    });
  });
});
