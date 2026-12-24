import { Pool } from 'pg';
import { NewReading, Reading, ReadingPatch, ReadingType } from './reading.types';
import { ReadingsRepository } from './readings.repository';

const COLUMNS = `id, patient_id, type, value, value_secondary, unit, measured_at, note, source, created_at, updated_at`;

const PATCH_COLUMNS: Record<keyof ReadingPatch, string> = {
  value: 'value',
  valueSecondary: 'value_secondary',
  unit: 'unit',
  measuredAt: 'measured_at',
  note: 'note',
};

interface ReadingRow {
  id: string;
  patient_id: string;
  type: ReadingType;
  value: string | number;
  value_secondary: string | number | null;
  unit: string;
  measured_at: Date;
  note: string | null;
  source: Reading['source'];
  created_at: Date;
  updated_at: Date;
}

const toReading = (r: ReadingRow): Reading => ({
  id: r.id,
  patientId: r.patient_id,
  type: r.type,
  value: Number(r.value),
  valueSecondary: r.value_secondary === null ? null : Number(r.value_secondary),
  unit: r.unit,
  measuredAt: r.measured_at,
  note: r.note,
  source: r.source,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export class PostgresReadingsRepository implements ReadingsRepository {
  constructor(private readonly pool: Pick<Pool, 'query'>) {}

  async list(patientId: string, since: Date, type?: ReadingType): Promise<Reading[]> {
    const params: unknown[] = [patientId, since];
    let filter = '';
    if (type) {
      params.push(type);
      filter = ' and type = $3';
    }
    const { rows } = await this.pool.query<ReadingRow>(
      `select ${COLUMNS} from readings where patient_id = $1 and measured_at >= $2${filter} order by measured_at desc`,
      params,
    );
    return rows.map(toReading);
  }

  async findById(id: string): Promise<Reading | null> {
    const { rows } = await this.pool.query<ReadingRow>(`select ${COLUMNS} from readings where id = $1`, [id]);
    return rows[0] ? toReading(rows[0]) : null;
  }

  async insert(r: NewReading): Promise<Reading> {
    const { rows } = await this.pool.query<ReadingRow>(
      `insert into readings (patient_id, type, value, value_secondary, unit, measured_at, note, source)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${COLUMNS}`,
      [r.patientId, r.type, r.value, r.valueSecondary, r.unit, r.measuredAt, r.note, r.source],
    );
    return toReading(rows[0]);
  }

  async update(id: string, patch: ReadingPatch): Promise<Reading> {
    const keys = (Object.keys(patch) as (keyof ReadingPatch)[]).filter((k) => patch[k] !== undefined);
    const assignments = keys.map((k, i) => `${PATCH_COLUMNS[k]} = $${i + 1}`);
    const params = [...keys.map((k) => patch[k]), id];
    const { rows } = await this.pool.query<ReadingRow>(
      `update readings set ${[...assignments, 'updated_at = now()'].join(', ')} where id = $${params.length} returning ${COLUMNS}`,
      params,
    );
    return toReading(rows[0]);
  }

  async remove(id: string): Promise<void> {
    await this.pool.query('delete from readings where id = $1', [id]);
  }
}
