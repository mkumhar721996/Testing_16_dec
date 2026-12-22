import { Pool } from 'pg';
import { PgClinicalBackgroundRepository } from './pg-clinical-background.repository';
import { StaleRecordError } from './clinical-background.types';

const patientId = '11111111-1111-4111-8111-111111111111';
const actor = { id: 'clin-a', name: 'Dr Amara Okafor' };
const input = { name: 'Tonsillectomy', status: 'Past', detail: 'Age 9' };
const row = {
  id: 'e1',
  patient_id: patientId,
  category: 'history',
  name: 'Tonsillectomy',
  status: 'Past',
  detail: 'Age 9',
  updated_by_id: 'clin-a',
  updated_by_name: 'Dr Amara Okafor',
  updated_at: new Date('2026-12-22T09:00:00Z'),
};

function build(versionRows: unknown[]) {
  const calls: string[] = [];
  const client = {
    release: jest.fn(),
    query: jest.fn(async (sql: string, _params?: unknown[]) => {
      calls.push(sql.trim().split(/\s+/).slice(0, 3).join(' '));
      if (/UPDATE clinical_background_versions/.test(sql)) return { rows: versionRows };
      if (/INSERT INTO clinical_background_entries/.test(sql)) return { rows: [row] };
      return { rows: [] };
    }),
  };
  const pool = {
    connect: jest.fn(async () => client),
    query: jest.fn(async () => ({
      rows: [{ version: 4, last_updated_by_name: 'Dr Samuel Brandt', last_updated_at: new Date('2026-12-22T09:42:00Z') }],
    })),
  };
  return { repo: new PgClinicalBackgroundRepository(pool as unknown as Pool), client, pool, calls };
}

describe('PgClinicalBackgroundRepository', () => {
  it('AC8: the version check runs in the same transaction as the entry write', async () => {
    const { repo, client, calls } = build([{ version: 1 }]);
    const result = await repo.addEntry(patientId, 'history', input, 0, actor);
    expect(result.version).toBe(1);
    expect(result.entry.id).toBe('e1');
    const sql = client.query.mock.calls.map((c) => c[0] as string);
    const update = sql.findIndex((s) => /UPDATE clinical_background_versions[\s\S]*version = \$2/.test(s));
    const insert = sql.findIndex((s) => /INSERT INTO clinical_background_entries/.test(s));
    expect(sql[0]).toBe('BEGIN');
    expect(update).toBeGreaterThan(0);
    expect(insert).toBeGreaterThan(update);
    expect(sql[sql.length - 1]).toBe('COMMIT');
    expect(client.query.mock.calls[update][1]).toEqual(expect.arrayContaining([patientId, 0]));
    expect(client.release).toHaveBeenCalled();
    expect(calls).not.toContain('ROLLBACK');
  });

  it('AC8: a zero-row version update rolls back, writes nothing and throws the stale error', async () => {
    const { repo, client } = build([]);
    await expect(repo.updateEntry(patientId, 'e1', input, 3, actor)).rejects.toMatchObject({
      constructor: StaleRecordError,
      lastUpdatedByName: 'Dr Samuel Brandt',
    });
    const sql = client.query.mock.calls.map((c) => c[0] as string);
    expect(sql).toContain('ROLLBACK');
    expect(sql).not.toContain('COMMIT');
    expect(sql.some((s) => /UPDATE clinical_background_entries/.test(s))).toBe(false);
    expect(client.release).toHaveBeenCalled();
  });

  it('a failing ROLLBACK keeps the original error and destroys the connection', async () => {
    const { repo, client } = build([{ version: 1 }]);
    const original = new Error('insert failed');
    const brokenConnection = new Error('connection lost');
    client.query.mockImplementation(async (sql: string) => {
      if (/INSERT INTO clinical_background_entries/.test(sql)) throw original;
      if (sql === 'ROLLBACK') throw brokenConnection;
      return { rows: [{ version: 1 }] };
    });
    await expect(repo.addEntry(patientId, 'history', input, 0, actor)).rejects.toBe(original);
    expect(client.release).toHaveBeenCalledWith(brokenConnection);
  });

  it('delete is a soft delete', async () => {
    const { repo, client } = build([{ version: 5 }]);
    client.query.mockImplementation(async (sql: string) => {
      if (/UPDATE clinical_background_entries/.test(sql)) return { rows: [{ id: 'e1' }] };
      if (/UPDATE clinical_background_versions/.test(sql)) return { rows: [{ version: 5 }] };
      if (/SELECT version/.test(sql)) return { rows: [{ version: 4 }] };
      return { rows: [] };
    });
    expect(await repo.deleteEntry(patientId, 'e1', actor)).toBe(true);
    const sql = client.query.mock.calls.map((c) => c[0] as string);
    expect(sql.some((s) => /SET deleted_at = now\(\)/.test(s))).toBe(true);
    expect(sql.some((s) => /DELETE FROM/.test(s))).toBe(false);
  });
});
