import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';
import { PrescriptionsRepository } from './prescriptions.repository';

// Needs a real PostgreSQL database: set TEST_DATABASE_URL to run it.
const url = process.env.TEST_DATABASE_URL;
const describeWithDb = url ? describe : describe.skip;

describeWithDb('PrescriptionsRepository', () => {
  let pool: Pool;
  let repo: PrescriptionsRepository;

  beforeAll(async () => {
    pool = new Pool({ connectionString: url });
    await pool.query(readFileSync(join(__dirname, '../../migrations/0001_prescriptions.sql'), 'utf8'));
    repo = new PrescriptionsRepository(pool);
  });

  afterAll(async () => {
    await pool.query("delete from prescriptions where patient_id = 'repo-test'");
    await pool.end();
  });

  it('inserts and lists by patient newest first', async () => {
    const base = { patientId: 'repo-test', dose: '5 mg', frequency: 'Once daily', instructions: null, prescriberId: 'd1', prescriberName: 'Dr. A' };
    const first = await repo.insert({ ...base, medication: 'First' });
    const second = await repo.insert({ ...base, medication: 'Second' });
    const list = await repo.listByPatient('repo-test');
    expect(list.map((p) => p.medication)).toEqual(['Second', 'First']);
    expect((await repo.findById(first.id))?.medication).toBe('First');
    expect(second.status).toBe('active');
  });
});
