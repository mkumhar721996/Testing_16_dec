import { Pool } from 'pg';
import { PostgresReadingsRepository } from './postgres-readings.repository';

const row = {
  id: 'r1',
  patient_id: 'A',
  type: 'weight',
  value: '72.4',
  value_secondary: null,
  unit: 'kg',
  measured_at: new Date('2026-12-23T07:40:00Z'),
  note: null,
  source: 'web',
  created_at: new Date('2026-12-23T08:00:00Z'),
  updated_at: new Date('2026-12-23T08:00:00Z'),
};

function setup(rows: unknown[] = [row]) {
  const query = jest.fn().mockResolvedValue({ rows });
  return { query, repo: new PostgresReadingsRepository({ query } as unknown as Pool) };
}

describe('PostgresReadingsRepository', () => {
  it('lists by patient and retention cutoff, mapping rows to readings', async () => {
    const { query, repo } = setup();
    const since = new Date('1996-12-24T00:00:00Z');
    const list = await repo.list('A', since);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain('patient_id = $1');
    expect(sql).toContain('measured_at >= $2');
    expect(sql).toContain('order by measured_at desc');
    expect(params).toEqual(['A', since]);
    expect(list[0]).toMatchObject({ id: 'r1', patientId: 'A', value: 72.4, valueSecondary: null, unit: 'kg' });
  });

  it('adds a type filter when given', async () => {
    const { query, repo } = setup([]);
    await repo.list('A', new Date(), 'glucose');
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain('type = $3');
    expect(params[2]).toBe('glucose');
  });

  it('inserts a reading', async () => {
    const { query, repo } = setup();
    const measuredAt = new Date('2026-12-23T07:40:00Z');
    await repo.insert({
      patientId: 'A',
      type: 'weight',
      value: 72.4,
      valueSecondary: null,
      unit: 'kg',
      measuredAt,
      note: null,
      source: 'web',
    });
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain('insert into readings');
    expect(params).toEqual(['A', 'weight', 72.4, null, 'kg', measuredAt, null, 'web']);
  });

  it('updates only the given fields, keyed by id', async () => {
    const { query, repo } = setup();
    await repo.update('r1', { value: 73, note: null });
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain('update readings set');
    expect(sql).toContain('value = $1');
    expect(sql).toContain('note = $2');
    expect(sql).toContain('where id = $3');
    expect(params).toEqual([73, null, 'r1']);
  });

  it('finds and removes by id', async () => {
    const { query, repo } = setup();
    expect(await repo.findById('r1')).toMatchObject({ id: 'r1' });
    expect(query.mock.calls[0][1]).toEqual(['r1']);
    await repo.remove('r1');
    expect(query.mock.calls[1][0]).toContain('delete from readings where id = $1');
    expect(query.mock.calls[1][1]).toEqual(['r1']);
  });

  it('returns null when no row matches', async () => {
    const { repo } = setup([]);
    expect(await repo.findById('missing')).toBeNull();
  });
});
