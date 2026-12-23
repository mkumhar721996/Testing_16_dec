import { Database } from '../db/database.service';
import { InMemoryMedicationRepository } from './in-memory-medication.repository';
import { MedicationRepository } from './medication.repository';
import { PgMedicationRepository } from './pg-medication.repository';
import { sampleData } from './fixtures';

const P1 = '11111111-1111-4111-8111-111111111111';

interface Fixture {
  repo: MedicationRepository;
  patientId: string;
  cleanup?: () => Promise<void>;
}

function contract(name: string, make: () => Promise<Fixture>) {
  describe(`MedicationRepository contract: ${name}`, () => {
    it('returns only current medications ordered by name', async () => {
      const { repo, patientId, cleanup } = await make();
      try {
        const meds = await repo.findCurrentByPatient(patientId);
        expect(meds.map((m) => m.name)).toEqual(['Metformin']);
      } finally {
        await cleanup?.();
      }
    });
  });
}

contract('in memory', async () => ({ repo: new InMemoryMedicationRepository(sampleData()), patientId: 'p1' }));

if (process.env.DATABASE_URL) {
  contract('postgres', async () => {
    const db = new Database();
    await db.query('delete from medications where patient_id = $1', [P1]);
    await db.query('delete from patients where id = $1', [P1]);
    await db.query(
      "insert into patients (id, auth0_subject, full_name, mrn) values ($1, 'auth0|contract', 'Contract', 'MRN 1')",
      [P1],
    );
    await db.query(
      `insert into medications (id, patient_id, name, dose, frequency, status) values
       (gen_random_uuid(), $1, 'Metformin', '500 mg', 'Twice a day', 'current'),
       (gen_random_uuid(), $1, 'Amoxicillin', '500 mg', 'Three times a day', 'discontinued')`,
      [P1],
    );
    return {
      repo: new PgMedicationRepository(db),
      patientId: P1,
      cleanup: async () => {
        await db.query('delete from medications where patient_id = $1', [P1]);
        await db.query('delete from patients where id = $1', [P1]);
        await db.onModuleDestroy();
      },
    };
  });
} else {
  describe('MedicationRepository contract: postgres', () => {
    it.todo('not run: DATABASE_URL is not set, so PgMedicationRepository was not exercised against Postgres');
  });
}
