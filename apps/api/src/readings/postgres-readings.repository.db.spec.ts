import { Pool } from 'pg';
import { PostgresReadingsRepository } from './postgres-readings.repository';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { migrate } = require('../../scripts/migrate.js') as { migrate: (url: string) => Promise<void> };

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
if (!url) console.warn('TEST_DATABASE_URL is not set: skipping PostgresReadingsRepository (database)');

suite('PostgresReadingsRepository (database)', () => {
  let pool: Pool;
  let repo: PostgresReadingsRepository;

  beforeAll(async () => {
    await migrate(url as string);
    await migrate(url as string); // idempotent
    pool = new Pool({ connectionString: url });
    repo = new PostgresReadingsRepository(pool);
  });

  afterAll(async () => {
    await pool.query("delete from readings where patient_id = 'db-test'");
    await pool.end();
  });

  const base = {
    patientId: 'db-test',
    type: 'weight' as const,
    value: 72.4,
    valueSecondary: null,
    unit: 'kg',
    note: null,
    source: 'web' as const,
  };

  it('inserts, updates, deletes and hides rows older than 30 years', async () => {
    const saved = await repo.insert({ ...base, measuredAt: new Date('2026-12-01T08:00:00Z') });
    await repo.insert({ ...base, measuredAt: new Date(Date.now() - 31 * 365 * 24 * 3600 * 1000) });
    const since = new Date(Date.now() - 30 * 365 * 24 * 3600 * 1000);

    expect(await repo.list('db-test', since)).toHaveLength(1);

    const updated = await repo.update(saved.id, { value: 73 });
    expect(updated.value).toBe(73);

    await repo.remove(saved.id);
    expect(await repo.findById(saved.id)).toBeNull();
    expect(await repo.list('db-test', since)).toHaveLength(0);
  });
});
