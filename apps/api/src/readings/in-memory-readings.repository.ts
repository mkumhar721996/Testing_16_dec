import { randomUUID } from 'crypto';
import { NewReading, Reading, ReadingPatch, ReadingType } from './reading.types';
import { ReadingsRepository } from './readings.repository';

/** Test double for the PostgreSQL repository. */
export class InMemoryReadingsRepository implements ReadingsRepository {
  private readonly rows = new Map<string, Reading>();

  async list(patientId: string, since: Date, type?: ReadingType): Promise<Reading[]> {
    return [...this.rows.values()]
      .filter(
        (r) =>
          r.patientId === patientId && r.measuredAt.getTime() >= since.getTime() && (!type || r.type === type),
      )
      .sort((a, b) => b.measuredAt.getTime() - a.measuredAt.getTime());
  }

  async findById(id: string): Promise<Reading | null> {
    return this.rows.get(id) ?? null;
  }

  async insert(r: NewReading): Promise<Reading> {
    const now = new Date();
    const row: Reading = { ...r, id: randomUUID(), createdAt: now, updatedAt: now };
    this.rows.set(row.id, row);
    return row;
  }

  async update(id: string, patch: ReadingPatch): Promise<Reading> {
    const current = this.rows.get(id);
    if (!current) throw new Error(`Reading ${id} not found`);
    const row: Reading = { ...current, ...patch, updatedAt: new Date() };
    this.rows.set(id, row);
    return row;
  }

  async remove(id: string): Promise<void> {
    this.rows.delete(id);
  }
}
