import { Pool } from 'pg';
import { DocumentMeta, DocumentRecord, DocumentRepository, NewDocument } from './document.repository';

const META_COLUMNS =
  'id, patient_id, kind, name, ext, mime, size_bytes, uploaded_by, uploaded_by_role, added_at, removed_at, removed_by';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* eslint-disable @typescript-eslint/no-explicit-any */
function toMeta(row: any): DocumentMeta {
  return {
    id: row.id,
    patientId: row.patient_id,
    kind: row.kind,
    name: row.name,
    ext: row.ext,
    mime: row.mime,
    sizeBytes: row.size_bytes,
    uploadedBy: row.uploaded_by,
    uploadedByRole: row.uploaded_by_role,
    addedAt: row.added_at,
    removedAt: row.removed_at,
    removedBy: row.removed_by,
  };
}

export class PgDocumentRepository implements DocumentRepository {
  constructor(private readonly pool: Pool) {}

  async insert(doc: NewDocument): Promise<DocumentMeta> {
    const { rows } = await this.pool.query(
      `INSERT INTO patient_documents
         (patient_id, kind, name, ext, mime, size_bytes, content, uploaded_by, uploaded_by_role, added_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, now()))
       RETURNING ${META_COLUMNS}`,
      [
        doc.patientId,
        doc.kind,
        doc.name,
        doc.ext,
        doc.mime,
        doc.sizeBytes,
        doc.content,
        doc.uploadedBy,
        doc.uploadedByRole,
        doc.addedAt ?? null,
      ],
    );
    return toMeta(rows[0]);
  }

  async listByPatient(patientId: string, addedAfter: Date): Promise<DocumentMeta[]> {
    const { rows } = await this.pool.query(
      `SELECT ${META_COLUMNS} FROM patient_documents
       WHERE patient_id = $1 AND removed_at IS NULL AND added_at > $2
       ORDER BY added_at DESC`,
      [patientId, addedAfter],
    );
    return rows.map(toMeta);
  }

  async findById(id: string): Promise<DocumentRecord | undefined> {
    if (!UUID.test(id)) {
      return undefined;
    }
    const { rows } = await this.pool.query(`SELECT ${META_COLUMNS}, content FROM patient_documents WHERE id = $1`, [id]);
    return rows[0] ? { ...toMeta(rows[0]), content: rows[0].content } : undefined;
  }

  async markRemoved(id: string, by: string, at: Date): Promise<void> {
    await this.pool.query('UPDATE patient_documents SET removed_at = $2, removed_by = $3 WHERE id = $1', [id, at, by]);
  }

  async purgeOlderThan(cutoff: Date): Promise<number> {
    const result = await this.pool.query('DELETE FROM patient_documents WHERE added_at <= $1', [cutoff]);
    return result.rowCount ?? 0;
  }
}
