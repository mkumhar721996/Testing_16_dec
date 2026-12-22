import { Pool, PoolClient } from 'pg';
import { ClinicalBackgroundRepository } from './clinical-background.repository';
import {
  Actor,
  Category,
  Entry,
  EntryInput,
  StaleRecordError,
  VersionInfo,
  WriteResult,
} from './clinical-background.types';

interface EntryRow {
  id: string;
  patient_id: string;
  category: Category;
  name: string;
  status: string;
  detail: string;
  updated_by_id: string;
  updated_by_name: string;
  updated_at: Date;
}

const ENTRY_COLUMNS =
  'id, patient_id, category, name, status, detail, updated_by_id, updated_by_name, updated_at';

const toEntry = (row: EntryRow): Entry => ({
  id: row.id,
  patientId: row.patient_id,
  category: row.category,
  name: row.name,
  status: row.status,
  detail: row.detail,
  updatedById: row.updated_by_id,
  updatedByName: row.updated_by_name,
  updatedAt: row.updated_at.toISOString(),
});

export class PgClinicalBackgroundRepository implements ClinicalBackgroundRepository {
  constructor(private readonly pool: Pool) {}

  async getVersion(patientId: string): Promise<VersionInfo> {
    const { rows } = await this.pool.query<{
      version: number;
      last_updated_by_name: string | null;
      last_updated_at: Date | null;
    }>(
      'SELECT version, last_updated_by_name, last_updated_at FROM clinical_background_versions WHERE patient_id = $1',
      [patientId],
    );
    const row = rows[0];
    if (!row) return { version: 0, lastUpdatedByName: null, lastUpdatedAt: null };
    return {
      version: row.version,
      lastUpdatedByName: row.last_updated_by_name,
      lastUpdatedAt: row.last_updated_at ? row.last_updated_at.toISOString() : null,
    };
  }

  async listEntries(patientId: string): Promise<Entry[]> {
    const { rows } = await this.pool.query<EntryRow>(
      `SELECT ${ENTRY_COLUMNS} FROM clinical_background_entries
       WHERE patient_id = $1 AND deleted_at IS NULL ORDER BY created_at, id`,
      [patientId],
    );
    return rows.map(toEntry);
  }

  async findEntry(patientId: string, entryId: string): Promise<Entry | null> {
    const { rows } = await this.pool.query<EntryRow>(
      `SELECT ${ENTRY_COLUMNS} FROM clinical_background_entries
       WHERE patient_id = $1 AND id = $2 AND deleted_at IS NULL`,
      [patientId, entryId],
    );
    return rows[0] ? toEntry(rows[0]) : null;
  }

  addEntry(
    patientId: string,
    category: Category,
    input: EntryInput,
    expectedVersion: number,
    actor: Actor,
  ): Promise<WriteResult> {
    return this.inTransaction(async (client) => {
      const version = await this.checkAndBump(client, patientId, expectedVersion, actor);
      const { rows } = await client.query<EntryRow>(
        `INSERT INTO clinical_background_entries
           (id, patient_id, category, name, status, detail, updated_by_id, updated_by_name, updated_at, created_at)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, now(), now())
         RETURNING ${ENTRY_COLUMNS}`,
        [patientId, category, input.name, input.status, input.detail, actor.id, actor.name],
      );
      return { entry: toEntry(rows[0]), version };
    });
  }

  updateEntry(
    patientId: string,
    entryId: string,
    input: EntryInput,
    expectedVersion: number,
    actor: Actor,
  ): Promise<WriteResult | null> {
    return this.inTransaction(async (client) => {
      const version = await this.checkAndBump(client, patientId, expectedVersion, actor);
      const { rows } = await client.query<EntryRow>(
        `UPDATE clinical_background_entries
         SET name = $3, status = $4, detail = $5, updated_by_id = $6, updated_by_name = $7, updated_at = now()
         WHERE patient_id = $1 AND id = $2 AND deleted_at IS NULL
         RETURNING ${ENTRY_COLUMNS}`,
        [patientId, entryId, input.name, input.status, input.detail, actor.id, actor.name],
      );
      if (!rows[0]) return null;
      return { entry: toEntry(rows[0]), version };
    });
  }

  deleteEntry(patientId: string, entryId: string, actor: Actor): Promise<boolean> {
    return this.inTransaction(async (client) => {
      const { rows } = await client.query<{ id: string }>(
        `UPDATE clinical_background_entries
         SET deleted_at = now(), updated_by_id = $3, updated_by_name = $4, updated_at = now()
         WHERE patient_id = $1 AND id = $2 AND deleted_at IS NULL
         RETURNING id`,
        [patientId, entryId, actor.id, actor.name],
      );
      if (!rows[0]) return false;
      await this.seedVersion(client, patientId);
      await client.query(
        `UPDATE clinical_background_versions
         SET version = version + 1, last_updated_by_name = $2, last_updated_at = now()
         WHERE patient_id = $1`,
        [patientId, actor.name],
      );
      return true;
    });
  }

  /** Runs `work` in one transaction; a null result or an error rolls it back. */
  private async inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    let broken: Error | undefined;
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query(result === null || result === false ? 'ROLLBACK' : 'COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        // A failed ROLLBACK must not mask the original error; destroy the connection instead of reusing it.
        broken = rollbackError instanceof Error ? rollbackError : new Error(String(rollbackError));
      }
      if (error instanceof StaleRecordError) {
        const current = await this.getVersion(error.patientId);
        throw new StaleRecordError(current.lastUpdatedByName, current.lastUpdatedAt, error.patientId);
      }
      throw error;
    } finally {
      client.release(broken);
    }
  }

  private seedVersion(client: PoolClient, patientId: string) {
    return client.query(
      'INSERT INTO clinical_background_versions (patient_id, version) VALUES ($1, 0) ON CONFLICT (patient_id) DO NOTHING',
      [patientId],
    );
  }

  /** Atomic compare-and-set: zero rows updated means someone saved after this record was loaded. */
  private async checkAndBump(
    client: PoolClient,
    patientId: string,
    expectedVersion: number,
    actor: Actor,
  ): Promise<number> {
    await this.seedVersion(client, patientId);
    const { rows } = await client.query<{ version: number }>(
      `UPDATE clinical_background_versions
       SET version = version + 1, last_updated_by_name = $3, last_updated_at = now()
       WHERE patient_id = $1 AND version = $2
       RETURNING version`,
      [patientId, expectedVersion, actor.name],
    );
    if (!rows[0]) throw new StaleRecordError(null, null, patientId);
    return rows[0].version;
  }
}
