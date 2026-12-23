import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';
import { PgCareRecordRepository } from './pg-care-record.repository';

// Runs only against a real database: set TEST_DATABASE_URL to enable it.
const url = process.env.TEST_DATABASE_URL;
const describeDb = url ? describe : describe.skip;

describeDb('PgCareRecordRepository', () => {
  let pool: Pool;
  let repo: PgCareRecordRepository;

  beforeAll(async () => {
    pool = new Pool({ connectionString: url });
    await pool.query(readFileSync(join(__dirname, '../../migrations/0001_care_record.sql'), 'utf8'));
    repo = new PgCareRecordRepository(pool);
  });

  afterAll(async () => {
    await pool.end();
  });

  it('appends versions and leaves old rows unchanged', async () => {
    const patient = (
      await pool.query(
        `insert into patients (name, mrn, date_of_birth) values ('T', $1, '1990-01-01') returning id`,
        [`mrn-${Date.now()}`],
      )
    ).rows[0];
    const created = await repo.createNote({ patientId: patient.id, authorId: 'dr', authorName: 'Dr', text: 'original', diagnoses: ['A'] });
    await repo.addVersion(created.id, { text: 'changed', diagnoses: [] });
    const rows = (await pool.query('select version, text from visit_note_versions where note_id = $1 order by version', [created.id])).rows;
    expect(rows).toEqual([
      { version: 1, text: 'original' },
      { version: 2, text: 'changed' },
    ]);
    const note = await repo.findNote(created.id);
    expect(note).toMatchObject({ text: 'changed', version: 2 });
    expect((await repo.listEarlierVersions(created.id)).map((v) => v.text)).toEqual(['original']);
  });
});
