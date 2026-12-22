import { randomUUID } from 'node:crypto';
import { DocumentMeta, DocumentRecord, DocumentRepository, NewDocument } from '../document.repository';

export class InMemoryDocumentRepository implements DocumentRepository {
  private rows = new Map<string, DocumentRecord>();

  async insert(doc: NewDocument): Promise<DocumentMeta> {
    const row: DocumentRecord = {
      ...doc,
      id: randomUUID(),
      addedAt: doc.addedAt ?? new Date(),
      removedAt: null,
      removedBy: null,
    };
    this.rows.set(row.id, row);
    return this.meta(row);
  }

  async listByPatient(patientId: string, addedAfter: Date): Promise<DocumentMeta[]> {
    return [...this.rows.values()]
      .filter((r) => r.patientId === patientId && r.removedAt === null && r.addedAt > addedAfter)
      .sort((a, b) => b.addedAt.getTime() - a.addedAt.getTime())
      .map((r) => this.meta(r));
  }

  async findById(id: string): Promise<DocumentRecord | undefined> {
    return this.rows.get(id);
  }

  async markRemoved(id: string, by: string, at: Date): Promise<void> {
    const row = this.rows.get(id);
    if (row) {
      row.removedAt = at;
      row.removedBy = by;
    }
  }

  async purgeOlderThan(cutoff: Date): Promise<number> {
    let count = 0;
    for (const [id, row] of this.rows) {
      if (row.addedAt <= cutoff) {
        this.rows.delete(id);
        count += 1;
      }
    }
    return count;
  }

  private meta({ content: _content, ...meta }: DocumentRecord): DocumentMeta {
    return meta;
  }
}
