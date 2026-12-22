import { Pool } from 'pg';
import { InMemoryPatientRecordRepository } from './in-memory-patient-record.repository';
import { PatientRecordRepository } from './patient-record.repository';
import { PgPatientRecordRepository } from './pg-patient-record.repository';

const dbUrl = process.env.DATABASE_URL;
let pool: Pool | undefined;

const implementations: [string, () => PatientRecordRepository][] = [
  ['in-memory', () => new InMemoryPatientRecordRepository()],
];
// The Postgres run needs a migrated database: `pnpm run migrate`, then `DATABASE_URL=... pnpm run test`.
if (dbUrl) {
  implementations.push(['postgres', () => new PgPatientRecordRepository((pool ??= new Pool({ connectionString: dbUrl })))]);
}

afterAll(() => pool?.end());

describe.each(implementations)('PatientRecordRepository contract (%s)', (_name, make) => {
  const marta = { firstName: 'Marta', lastName: 'Okafor', dateOfBirth: '1984-03-17' };

  it('finds matches ignoring case and surrounding spaces (AC16)', async () => {
    const repo = make();
    const first = await repo.create(marta, null, 'staff');
    const second = await repo.create({ ...marta, firstName: ' marta ' }, first.id, 'staff');
    const ids = (await repo.findMatches('MARTA', 'okafor ', '1984-03-17')).map((r) => r.id);
    expect(ids).toEqual(expect.arrayContaining([first.id, second.id]));
    expect((await repo.findMatches('Marta', 'Okafor', '1984-03-17', first.id)).map((r) => r.id)).not.toContain(
      first.id,
    );
    expect(second.possibleDuplicateOf).toBe(first.id);
  });

  it('applies a save only when the version matches', async () => {
    const repo = make();
    const { id } = await repo.create(marta, null, 'staff');
    const saved = await repo.updateIfVersion(id, 1, { phone: 'a' }, 'dr-a');
    expect(saved).toMatchObject({ version: 2, phone: 'a', lastSavedBy: 'dr-a' });
    expect(await repo.updateIfVersion(id, 1, { phone: 'b' }, 'dr-b')).toBeNull();
    expect((await repo.findById(id))?.phone).toBe('a');
  });

  it('lets exactly one of two concurrent saves succeed (AC18)', async () => {
    const repo = make();
    const { id } = await repo.create(marta, null, 'staff');
    const results = await Promise.all([
      repo.updateIfVersion(id, 1, { phone: 'a' }, 'dr-a'),
      repo.updateIfVersion(id, 1, { phone: 'b' }, 'dr-b'),
    ]);
    expect(results.filter((r) => r !== null)).toHaveLength(1);
    expect((await repo.findById(id))?.version).toBe(2);
  });

  it('stores lists as saved', async () => {
    const repo = make();
    const { id } = await repo.create(marta, null, 'staff');
    const allergies = [{ name: 'Latex', reaction: 'Rash', severity: 'moderate' as const }];
    expect((await repo.updateIfVersion(id, 1, { allergies }, 'dr-a'))?.allergies).toEqual(allergies);
  });
});
