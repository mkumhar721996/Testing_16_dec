import { randomUUID } from 'crypto';
import { Pool } from 'pg';
import { AvailabilityRepository } from './availability.repository';
import { Availability, AvailabilityException, Clinician, NewException, WeeklyDay } from './availability.types';

export class PgAvailabilityRepository implements AvailabilityRepository {
  constructor(private readonly pool: Pool) {}

  async getClinician(id: string): Promise<Clinician | null> {
    const { rows } = await this.pool.query<Clinician>('SELECT id, name FROM clinicians WHERE id = $1', [id]);
    return rows[0] ?? null;
  }

  async upsertClinician({ id, name }: Clinician): Promise<void> {
    await this.pool.query(
      'INSERT INTO clinicians (id, name) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name',
      [id, name],
    );
  }

  async listClinicians(): Promise<Clinician[]> {
    const { rows } = await this.pool.query<Clinician>('SELECT id, name FROM clinicians ORDER BY name');
    return rows;
  }

  async getAvailability(clinicianId: string): Promise<Availability> {
    const weekly = await this.pool.query<WeeklyDay>(
      `SELECT weekday::int AS weekday,
              to_char(start_time, 'HH24:MI') AS "startTime",
              to_char(end_time, 'HH24:MI') AS "endTime"
         FROM weekly_working_hours WHERE clinician_id = $1 ORDER BY weekday`,
      [clinicianId],
    );
    const exceptions = await this.pool.query<AvailabilityException>(
      `SELECT id, type,
              to_char(start_date, 'YYYY-MM-DD') AS "startDate",
              to_char(end_date, 'YYYY-MM-DD') AS "endDate",
              note
         FROM availability_exceptions WHERE clinician_id = $1 ORDER BY start_date, id`,
      [clinicianId],
    );
    return { weeklyHours: weekly.rows, exceptions: exceptions.rows };
  }

  async replaceWeeklyHours(clinicianId: string, days: WeeklyDay[]): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM weekly_working_hours WHERE clinician_id = $1', [clinicianId]);
      for (const d of days) {
        await client.query(
          'INSERT INTO weekly_working_hours (clinician_id, weekday, start_time, end_time) VALUES ($1, $2, $3, $4)',
          [clinicianId, d.weekday, d.startTime, d.endTime],
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async addException(clinicianId: string, input: NewException): Promise<AvailabilityException> {
    const id = randomUUID();
    await this.pool.query(
      `INSERT INTO availability_exceptions (id, clinician_id, type, start_date, end_date, note)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, clinicianId, input.type, input.startDate, input.endDate, input.note],
    );
    return { id, ...input };
  }

  async removeException(clinicianId: string, exceptionId: string): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM availability_exceptions WHERE id = $1 AND clinician_id = $2', [
      exceptionId,
      clinicianId,
    ]);
    return (result.rowCount ?? 0) > 0;
  }
}
