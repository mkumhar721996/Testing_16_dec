import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { PatientRecordRepository } from './patient-record.repository';
import { NewPatient, RecordChanges, StoredRecord } from './record.types';

const COLUMNS = `id, first_name, last_name, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
  phone, email, address, history, allergies, conditions, version, possible_duplicate_of,
  last_saved_at, last_saved_by`;

/** Column and cast for each changeable field; the only names that ever reach the SET clause. */
const CHANGE_COLUMNS: Record<keyof RecordChanges, { column: string; json: boolean }> = {
  phone: { column: 'phone', json: false },
  email: { column: 'email', json: false },
  address: { column: 'address', json: false },
  allergies: { column: 'allergies', json: true },
  conditions: { column: 'conditions', json: true },
  history: { column: 'history', json: true },
};

interface Row {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  phone: string;
  email: string;
  address: string;
  history: StoredRecord['history'];
  allergies: StoredRecord['allergies'];
  conditions: StoredRecord['conditions'];
  version: number;
  possible_duplicate_of: string | null;
  last_saved_at: Date;
  last_saved_by: string;
}

const toStored = (r: Row): StoredRecord => ({
  id: r.id,
  firstName: r.first_name,
  lastName: r.last_name,
  dateOfBirth: r.date_of_birth,
  phone: r.phone,
  email: r.email,
  address: r.address,
  history: r.history,
  allergies: r.allergies,
  conditions: r.conditions,
  version: r.version,
  possibleDuplicateOf: r.possible_duplicate_of,
  lastSavedAt: r.last_saved_at.toISOString(),
  lastSavedBy: r.last_saved_by,
});

export class PgPatientRecordRepository implements PatientRecordRepository {
  constructor(private readonly pool: Pool) {}

  async create(input: NewPatient, possibleDuplicateOf: string | null, savedBy: string): Promise<StoredRecord> {
    const { rows } = await this.pool.query<Row>(
      `INSERT INTO patient_record
         (id, first_name, last_name, date_of_birth, phone, email, address, possible_duplicate_of, last_saved_at, last_saved_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now(), $9)
       RETURNING ${COLUMNS}`,
      [
        randomUUID(),
        input.firstName.trim(),
        input.lastName.trim(),
        input.dateOfBirth,
        input.phone ?? '',
        input.email ?? '',
        input.address ?? '',
        possibleDuplicateOf,
        savedBy,
      ],
    );
    return toStored(rows[0]);
  }

  async findById(id: string): Promise<StoredRecord | null> {
    if (!isUuid(id)) return null;
    const { rows } = await this.pool.query<Row>(`SELECT ${COLUMNS} FROM patient_record WHERE id = $1`, [id]);
    return rows[0] ? toStored(rows[0]) : null;
  }

  async findMatches(first: string, last: string, dob: string, excludeId?: string): Promise<StoredRecord[]> {
    const { rows } = await this.pool.query<Row>(
      `SELECT ${COLUMNS} FROM patient_record
       WHERE lower(first_name) = lower($1) AND lower(last_name) = lower($2) AND date_of_birth = $3
         AND ($4::uuid IS NULL OR id <> $4::uuid)
       ORDER BY last_saved_at, id`,
      [first.trim(), last.trim(), dob, excludeId ?? null],
    );
    return rows.map(toStored);
  }

  /** One conditional UPDATE: the version check and the write cannot be separated by another save. */
  async updateIfVersion(
    id: string,
    expectedVersion: number,
    changes: RecordChanges,
    savedBy: string,
  ): Promise<StoredRecord | null> {
    if (!isUuid(id)) return null;
    const params: unknown[] = [id, expectedVersion, savedBy];
    const sets = (Object.keys(changes) as (keyof RecordChanges)[]).map((key) => {
      const { column, json } = CHANGE_COLUMNS[key];
      params.push(json ? JSON.stringify(changes[key]) : changes[key]);
      return `${column} = $${params.length}${json ? '::jsonb' : ''}`;
    });
    const { rows } = await this.pool.query<Row>(
      `UPDATE patient_record
       SET ${[...sets, 'version = version + 1', 'last_saved_at = now()', 'last_saved_by = $3'].join(', ')}
       WHERE id = $1 AND version = $2
       RETURNING ${COLUMNS}`,
      params,
    );
    return rows[0] ? toStored(rows[0]) : null;
  }
}

const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
