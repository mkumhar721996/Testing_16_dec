import { Pool } from 'pg';
import { migrate } from '../database/migrate';
import { runRepositoryContract } from './availability.repository.contract';
import { PgAvailabilityRepository } from './pg-availability.repository';

const url = process.env.TEST_DATABASE_URL;
const describeDb = url ? describe : describe.skip;

runRepositoryContract(
  'PgAvailabilityRepository',
  async () => {
    const pool = new Pool({ connectionString: url });
    await migrate(pool);
    return {
      repo: new PgAvailabilityRepository(pool),
      cleanup: async () => {
        await pool.query('TRUNCATE clinicians CASCADE');
        await pool.end();
      },
    };
  },
  describeDb,
);

describeDb('migration runner', () => {
  it('applies migrations twice without error', async () => {
    const pool = new Pool({ connectionString: url });
    try {
      await migrate(pool);
      expect(await migrate(pool)).toEqual([]);
    } finally {
      await pool.end();
    }
  });
});
