import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { RECORD_ACCESS_POLICY, RecordAccessPolicy } from './record-access.policy';
import { PRINCIPAL_RESOLVER, PrincipalResolver } from './principal.guard';
import { Principal, RecordSection } from './record.types';
import { RecordsModule } from './records.module';

const principals: Record<string, Principal> = {
  clinician: { userId: 'dr-brandt', role: 'clinician' },
  other: { userId: 'dr-patel', role: 'clinician' },
  nobody: { userId: 'nobody', role: 'staff' },
};

class FakeResolver implements PrincipalResolver {
  resolve(req: { headers: Record<string, string | string[] | undefined> }) {
    const name = req.headers['x-test-principal'] as string | undefined;
    if (name?.startsWith('patient:')) {
      return { userId: 'p', role: 'patient', patientId: name.slice(8) } as Principal;
    }
    return name ? (principals[name] ?? null) : null;
  }
}

class FakePolicy implements RecordAccessPolicy {
  canView(p: Principal, patientId: string) {
    return p.role === 'patient' ? p.patientId === patientId : p.userId !== 'nobody';
  }
  canEdit(p: Principal, patientId: string, section: RecordSection) {
    return this.canView(p, patientId) && (p.role !== 'patient' || section === 'profile');
  }
}

async function build(overrides = true) {
  let builder = Test.createTestingModule({ imports: [RecordsModule] });
  if (overrides) {
    builder = builder
      .overrideProvider(PRINCIPAL_RESOLVER)
      .useValue(new FakeResolver())
      .overrideProvider(RECORD_ACCESS_POLICY)
      .useValue(new FakePolicy());
  }
  const app = (await builder.compile()).createNestApplication();
  await app.init();
  return app;
}

describe('RecordsController (supertest)', () => {
  let app: INestApplication;
  afterEach(() => app.close());

  async function createPatient(body: object = { firstName: 'Marta', lastName: 'Okafor', dateOfBirth: '1984-03-17' }) {
    const res = await request(app.getHttpServer())
      .post('/patients')
      .set('x-test-principal', 'clinician')
      .send(body)
      .expect(201);
    return res.body.id as string;
  }

  describe('GET record', () => {
    it('returns 200 for a permitted clinician (AC5)', async () => {
      app = await build();
      const id = await createPatient();
      const res = await request(app.getHttpServer())
        .get(`/patients/${id}/record`)
        .set('x-test-principal', 'clinician')
        .expect(200);
      expect(Object.keys(res.body.sections).sort()).toEqual([
        'allergies',
        'care',
        'conditions',
        'documents',
        'history',
        'profile',
      ]);
    });

    it('returns 403 with no record content for an unpermitted user (AC6)', async () => {
      app = await build();
      const id = await createPatient();
      const res = await request(app.getHttpServer())
        .get(`/patients/${id}/record`)
        .set('x-test-principal', 'nobody')
        .expect(403);
      expect(JSON.stringify(res.body)).not.toContain('Okafor');
    });

    it('returns 404 for an unknown patient the user may view', async () => {
      app = await build();
      await request(app.getHttpServer())
        .get('/patients/missing/record')
        .set('x-test-principal', 'clinician')
        .expect(404);
    });

    it('refuses every request with the default resolver (AC6)', async () => {
      app = await build(false);
      await request(app.getHttpServer()).get('/patients/x/record').expect(401);
      await request(app.getHttpServer()).post('/patients').send({}).expect(401);
    });

    it('shows a flagged duplicate to staff only (AC17, AC20)', async () => {
      app = await build();
      const first = await createPatient();
      const dup = await createPatient();
      const staff = await request(app.getHttpServer())
        .get(`/patients/${dup}/record`)
        .set('x-test-principal', 'clinician')
        .expect(200);
      expect(staff.body.reviewFlag).toEqual({ possibleDuplicateOf: first });
      const own = await request(app.getHttpServer())
        .get(`/patients/${dup}/record`)
        .set('x-test-principal', `patient:${dup}`)
        .expect(200);
      expect(own.body.reviewFlag).toBeUndefined();
      const plain = await request(app.getHttpServer())
        .get(`/patients/${first}/record`)
        .set('x-test-principal', 'clinician')
        .expect(200);
      expect(plain.body.reviewFlag).toBeUndefined();
    });
  });

  describe('PATCH record', () => {
    it('saves and returns the updated record (AC12)', async () => {
      app = await build();
      const id = await createPatient();
      const res = await request(app.getHttpServer())
        .patch(`/patients/${id}/record`)
        .set('x-test-principal', `patient:${id}`)
        .send({ version: 1, changes: { phone: '+1 415 555 0199' } })
        .expect(200);
      expect(res.body.version).toBe(2);
      expect(res.body.sections.profile.phone).toBe('+1 415 555 0199');
    });

    it('refuses a patient changing allergies with 403 (AC12)', async () => {
      app = await build();
      const id = await createPatient();
      await request(app.getHttpServer())
        .patch(`/patients/${id}/record`)
        .set('x-test-principal', `patient:${id}`)
        .send({ version: 1, changes: { allergies: [{ name: 'Latex', reaction: 'Rash', severity: 'mild' }] } })
        .expect(403);
    });

    it('refuses the second save with 409 and asks for a reload (AC18, AC19)', async () => {
      app = await build();
      const id = await createPatient();
      const url = `/patients/${id}/record`;
      await request(app.getHttpServer())
        .patch(url)
        .set('x-test-principal', 'clinician')
        .send({ version: 1, changes: { phone: 'a' } })
        .expect(200);
      const res = await request(app.getHttpServer())
        .patch(url)
        .set('x-test-principal', 'other')
        .send({ version: 1, changes: { phone: 'b' } })
        .expect(409);
      expect(res.body.code).toBe('RECORD_VERSION_CONFLICT');
      expect(res.body.message).toContain('Reload the record');
    });

    it('returns 404 when saving an unknown patient the user may view', async () => {
      app = await build();
      await request(app.getHttpServer())
        .patch('/patients/missing/record')
        .set('x-test-principal', 'clinician')
        .send({ version: 1, changes: { phone: 'a' } })
        .expect(404);
    });

    it('returns 403 with no content for an unpermitted save', async () => {
      app = await build();
      const id = await createPatient();
      const res = await request(app.getHttpServer())
        .patch(`/patients/${id}/record`)
        .set('x-test-principal', 'nobody')
        .send({ version: 1, changes: { phone: 'a' } })
        .expect(403);
      expect(JSON.stringify(res.body)).not.toContain('Okafor');
    });

    it('saves conditions and history as a clinician', async () => {
      app = await build();
      const id = await createPatient();
      const res = await request(app.getHttpServer())
        .patch(`/patients/${id}/record`)
        .set('x-test-principal', 'clinician')
        .send({
          version: 1,
          changes: {
            conditions: [{ name: 'Asthma', since: '1996', status: 'resolved' }],
            history: [{ title: 'Appendectomy', when: '2008' }],
          },
        })
        .expect(200);
      expect(res.body.sections.conditions[0].name).toBe('Asthma');
      expect(res.body.sections.history[0].title).toBe('Appendectomy');
    });

    it('rejects malformed bodies with 400', async () => {
      app = await build();
      const id = await createPatient();
      const patch = (body: object) =>
        request(app.getHttpServer())
          .patch(`/patients/${id}/record`)
          .set('x-test-principal', 'clinician')
          .send(body);
      await patch({ changes: { phone: 'a' } }).expect(400);
      await patch({ version: 1, changes: { bogus: 'a' } }).expect(400);
      await patch({ version: 1, changes: { phone: 5 } }).expect(400);
    });
  });

  describe('POST patients', () => {
    it('validates the body', async () => {
      app = await build();
      await request(app.getHttpServer())
        .post('/patients')
        .set('x-test-principal', 'clinician')
        .send({ firstName: 'Marta' })
        .expect(400);
    });
  });
});
