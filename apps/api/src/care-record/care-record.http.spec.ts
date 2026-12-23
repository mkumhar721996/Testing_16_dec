import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { Principal } from '../auth/principal';
import { TokenVerifier } from '../auth/token-verifier';
import { CareRecordModule } from './care-record.module';
import { CareRecordRepository } from './care-record.repository';
import { InMemoryCareRecordRepository } from './in-memory-care-record.repository';

class FakeVerifier extends TokenVerifier {
  async verify(token: string): Promise<Principal> {
    const [role, id, name] = token.split(':');
    if (!['doctor', 'patient', 'admin'].includes(role) || !id) throw new Error('bad token');
    return { id, role: role as Principal['role'], name };
  }
}

describe('CareRecord API', () => {
  let app: INestApplication;
  let repo: InMemoryCareRecordRepository;
  let p1: string;
  let p2: string;

  const as = (token: string) => {
    const auth = { Authorization: `Bearer ${token}` };
    const http = () => app.getHttpServer();
    return {
      get: (url: string) => request(http()).get(url).set(auth),
      post: (url: string) => request(http()).post(url).set(auth),
      put: (url: string) => request(http()).put(url).set(auth),
    };
  };
  const doctorA = 'doctor:dr-a:Dr. A';
  const doctorB = 'doctor:dr-b:Dr. B';
  const patient1 = 'patient:sub-1';
  const patient2 = 'patient:sub-2';
  const admin = 'admin:adm-1';

  beforeEach(async () => {
    repo = new InMemoryCareRecordRepository();
    p1 = repo.addPatient({ name: 'Maria Okafor', mrn: '004821', dateOfBirth: '1988-03-14', authSubject: 'sub-1' }).id;
    p2 = repo.addPatient({ name: 'Other Person', mrn: '000002', dateOfBirth: '1990-01-01', authSubject: 'sub-2' }).id;
    const moduleRef = await Test.createTestingModule({ imports: [CareRecordModule] })
      .overrideProvider(CareRecordRepository)
      .useValue(repo)
      .overrideProvider(TokenVerifier)
      .useValue(new FakeVerifier())
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const note = async (token: string, patientId: string, body: object) =>
    (await as(token).post(`/patients/${patientId}/visit-notes`).send(body).expect(201)).body;

  it('refuses a missing or invalid token with 401', async () => {
    await request(app.getHttpServer()).get(`/patients/${p1}/care-record`).expect(401);
    await as('garbage').get(`/patients/${p1}/care-record`).expect(401);
  });

  it('AC1: a doctor saves a note with diagnoses and it appears in the record', async () => {
    await as(doctorA).post(`/patients/${p1}/visit-notes`).send({ text: 'Cough', diagnoses: ['Bronchitis'] }).expect(201);
    const res = await as(doctorA).get(`/patients/${p1}/care-record`).expect(200);
    expect(res.body.patient).toMatchObject({ name: 'Maria Okafor', mrn: '004821' });
    expect(res.body.notes[0]).toMatchObject({ text: 'Cough', diagnoses: ['Bronchitis'], canEdit: true });
  });

  it('AC3: a patient sees their own notes', async () => {
    await note(doctorA, p1, { text: 'Cough' });
    await note(doctorB, p1, { text: 'Check', diagnoses: ['Asthma'] });
    const res = await as(patient1).get(`/patients/${p1}/care-record`).expect(200);
    expect(res.body.notes).toHaveLength(2);
    expect(res.body.notes.every((n: { canEdit: boolean }) => !n.canEdit)).toBe(true);
  });

  it('AC5: a patient cannot save a note for any patient or edit one', async () => {
    const created = await note(doctorA, p1, { text: 'Cough' });
    await as(patient1).post(`/patients/${p1}/visit-notes`).send({ text: 'x' }).expect(403);
    await as(patient1).post(`/patients/${p2}/visit-notes`).send({ text: 'x' }).expect(403);
    await as(patient1).put(`/visit-notes/${created.id}`).send({ text: 'x' }).expect(403);
    expect(repo.countNotes()).toBe(1);
  });

  it('AC6: a patient cannot read, or see anything from, another patient record', async () => {
    await note(doctorA, p2, { text: 'Secret other text', diagnoses: ['Other dx'] });
    await note(doctorA, p1, { text: 'Mine' });
    await as(patient1).get(`/patients/${p2}/care-record`).expect(403);
    const res = await as(patient1).get(`/patients/${p1}/care-record`).expect(200);
    expect(JSON.stringify(res.body)).not.toContain('Secret other text');
    expect(JSON.stringify(res.body)).not.toContain('Other dx');
    await as(patient1).get(`/patients/${p2}`).expect(403);
    await as(patient1).get(`/patients/${p1}`).expect(200);
  });

  it('AC8: an admin gets no notes or diagnoses, only the patient header', async () => {
    await note(doctorA, p1, { text: 'Cough', diagnoses: ['Bronchitis'] });
    const res = await as(admin).get(`/patients/${p1}/care-record`).expect(403);
    expect(res.text).not.toContain('Cough');
    const header = await as(admin).get(`/patients/${p1}`).expect(200);
    expect(header.body).toEqual({ id: p1, name: 'Maria Okafor', mrn: '004821', dateOfBirth: '1988-03-14' });
    await as(admin).post(`/patients/${p1}/visit-notes`).send({ text: 'x' }).expect(403);
  });

  it('AC9: a note without diagnoses is saved', async () => {
    const created = await note(doctorA, p1, { text: 'Routine check' });
    expect(created.diagnoses).toEqual([]);
  });

  it('AC10: diagnoses without a note are refused and nothing is stored', async () => {
    const res = await as(doctorA).post(`/patients/${p1}/visit-notes`).send({ text: '   ', diagnoses: ['Asthma'] }).expect(400);
    expect(res.body.message).toBe('Visit note is required');
    expect(repo.countNotes()).toBe(0);
  });

  it('trims diagnoses and drops blanks', async () => {
    const created = await note(doctorA, p1, { text: ' Cough ', diagnoses: [' Asthma ', '  ', 'Flu'] });
    expect(created).toMatchObject({ text: 'Cough', diagnoses: ['Asthma', 'Flu'] });
  });

  it('AC11: the recording doctor edits a note and the patient sees the new text', async () => {
    const created = await note(doctorA, p1, { text: 'original' });
    const edited = await as(doctorA).put(`/visit-notes/${created.id}`).send({ text: 'changed', diagnoses: ['Flu'] }).expect(200);
    expect(edited.body.text).toBe('changed');
    const res = await as(patient1).get(`/patients/${p1}/care-record`).expect(200);
    expect(res.body.notes).toHaveLength(1);
    expect(res.body.notes[0]).toMatchObject({ text: 'changed', diagnoses: ['Flu'] });
    expect(res.body.notes[0].editedAt).not.toBeNull();
  });

  it('AC12: another doctor cannot edit the note', async () => {
    const created = await note(doctorA, p1, { text: 'original' });
    await as(doctorB).put(`/visit-notes/${created.id}`).send({ text: 'changed' }).expect(403);
    const res = await as(doctorA).get(`/patients/${p1}/care-record`).expect(200);
    expect(res.body.notes[0].text).toBe('original');
    const other = await as(doctorB).get(`/patients/${p1}/care-record`).expect(200);
    expect(other.body.notes[0].canEdit).toBe(false);
  });

  it('AC13: only the recording doctor reads the earlier versions', async () => {
    const created = await note(doctorA, p1, { text: 'original', diagnoses: ['Cold'] });
    expect(created.hasHistory).toBe(false);
    await as(doctorA).put(`/visit-notes/${created.id}`).send({ text: 'changed' }).expect(200);
    const h = await as(doctorA).get(`/visit-notes/${created.id}/history`).expect(200);
    expect(h.body.versions).toHaveLength(1);
    expect(h.body.versions[0]).toMatchObject({ version: 1, text: 'original', diagnoses: ['Cold'] });
    await as(doctorB).get(`/visit-notes/${created.id}/history`).expect(403);
    await as(patient1).get(`/visit-notes/${created.id}/history`).expect(403);
    await as(admin).get(`/visit-notes/${created.id}/history`).expect(403);
    const own = await as(doctorA).get(`/patients/${p1}/care-record`).expect(200);
    expect(own.body.notes[0].hasHistory).toBe(true);
    const other = await as(doctorB).get(`/patients/${p1}/care-record`).expect(200);
    expect(other.body.notes[0].hasHistory).toBe(false);
  });

  it('AC14: the patient never sees an earlier version', async () => {
    const created = await note(doctorA, p1, { text: 'original' });
    await as(doctorA).put(`/visit-notes/${created.id}`).send({ text: 'changed' }).expect(200);
    const res = await as(patient1).get(`/patients/${p1}/care-record`).expect(200);
    expect(JSON.stringify(res.body)).not.toContain('original');
    expect(res.body.notes[0]).not.toHaveProperty('versions');
    expect(res.body.notes[0].hasHistory).toBe(false);
  });
});
