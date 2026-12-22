import { Pool } from 'pg';
import { PgDocumentRepository } from './pg-document.repository';

describe('PgDocumentRepository', () => {
  const query = jest.fn();
  const repo = new PgDocumentRepository({ query } as unknown as Pool);

  beforeEach(() => query.mockReset());

  it('lists only retained, non-removed documents, newest first', async () => {
    query.mockResolvedValue({ rows: [] });
    const cutoff = new Date('2023-12-22T00:00:00Z');
    await repo.listByPatient('p1', cutoff);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/removed_at IS NULL AND added_at > \$2/);
    expect(sql).toMatch(/ORDER BY added_at DESC/);
    expect(sql).not.toMatch(/content/);
    expect(params).toEqual(['p1', cutoff]);
  });

  it('maps rows to documents', async () => {
    const addedAt = new Date('2026-11-18T00:00:00Z');
    query.mockResolvedValue({
      rows: [
        {
          id: 'd1',
          patient_id: 'p1',
          kind: 'Scan',
          name: 'Chest X-ray',
          ext: 'PDF',
          mime: 'application/pdf',
          size_bytes: 10,
          uploaded_by: 'c1',
          uploaded_by_role: 'clinician',
          added_at: addedAt,
          removed_at: null,
          removed_by: null,
        },
      ],
    });
    const [doc] = await repo.listByPatient('p1', new Date(0));
    expect(doc).toMatchObject({ id: 'd1', patientId: 'p1', sizeBytes: 10, uploadedByRole: 'clinician', addedAt });
  });

  it('purges rows added at or before the cutoff', async () => {
    query.mockResolvedValue({ rowCount: 2 });
    const cutoff = new Date('2023-12-22T00:00:00Z');
    await expect(repo.purgeOlderThan(cutoff)).resolves.toBe(2);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/DELETE FROM patient_documents WHERE added_at <= \$1/);
    expect(params).toEqual([cutoff]);
  });

  it('soft-removes with who and when', async () => {
    query.mockResolvedValue({ rowCount: 1 });
    const at = new Date('2026-12-22T00:00:00Z');
    await repo.markRemoved('d1', 'c1', at);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/UPDATE patient_documents SET removed_at = \$2, removed_by = \$3 WHERE id = \$1/);
    expect(params).toEqual(['d1', at, 'c1']);
  });

  it('returns undefined for an unknown or malformed id', async () => {
    query.mockResolvedValue({ rows: [] });
    await expect(repo.findById('00000000-0000-0000-0000-000000000000')).resolves.toBeUndefined();
    await expect(repo.findById('not-a-uuid')).resolves.toBeUndefined();
    expect(query).toHaveBeenCalledTimes(1);
  });
});
