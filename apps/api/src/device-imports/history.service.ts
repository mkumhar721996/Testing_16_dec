import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, Clock, READING_STORE, ReadingStore } from './device-imports.ports';
import { IMPORTED_READING_RETENTION_YEARS, ImportedReading } from './device-imports.types';

@Injectable()
export class HistoryService {
  constructor(
    @Inject(READING_STORE) private readonly readings: ReadingStore,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async listImported(patientId: string): Promise<ImportedReading[]> {
    const cutoff = new Date(this.clock.now());
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - IMPORTED_READING_RETENTION_YEARS);
    const all = await this.readings.listByPatient(patientId);
    return all
      .filter((r) => r.measuredAt.getTime() > cutoff.getTime())
      .sort((a, b) => b.measuredAt.getTime() - a.measuredAt.getTime());
  }
}
