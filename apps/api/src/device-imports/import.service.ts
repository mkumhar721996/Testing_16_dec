import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CLOCK, CONNECTION_STORE, Clock, ConnectionStore, READING_STORE, ReadingStore } from './device-imports.ports';
import { ImportResult, ImportedReading, RawReading, READING_UNITS } from './device-imports.types';

type ValidReading = Pick<ImportedReading, 'externalId' | 'measurement' | 'value' | 'unit' | 'measuredAt'>;

@Injectable()
export class ImportService {
  constructor(
    @Inject(CONNECTION_STORE) private readonly connections: ConnectionStore,
    @Inject(READING_STORE) private readonly readings: ReadingStore,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async importReading(patientId: string, connectionId: string, raw: RawReading): Promise<ImportResult> {
    const connection = await this.connections.findById(connectionId);
    if (!connection || connection.patientId !== patientId) {
      throw new NotFoundException('Device connection not found');
    }
    const valid = this.validate(raw);
    if (!valid) return { status: 'failed' };

    const existing = await this.readings.listByPatient(patientId);
    const duplicate = existing.some(
      (r) =>
        (r.connectionId === connectionId && r.externalId === valid.externalId) ||
        (r.measurement === valid.measurement &&
          r.value === valid.value &&
          r.unit === valid.unit &&
          r.measuredAt.getTime() === valid.measuredAt.getTime()),
    );
    if (duplicate) return { status: 'duplicate' };

    await this.readings.save({ id: randomUUID(), patientId, connectionId, ...valid, importedAt: this.clock.now() });
    return { status: 'imported' };
  }

  private validate(raw: RawReading): ValidReading | undefined {
    const { externalId, measurement, value, unit, measuredAt } = raw;
    if (typeof externalId !== 'string' || externalId === '') return undefined;
    if (typeof measurement !== 'string' || measurement === '') return undefined;
    if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
    if (typeof unit !== 'string' || !(READING_UNITS as readonly string[]).includes(unit)) return undefined;
    if (typeof measuredAt !== 'string' && !(measuredAt instanceof Date)) return undefined;
    const date = new Date(measuredAt);
    if (Number.isNaN(date.getTime()) || date.getTime() > this.clock.now().getTime()) return undefined;
    return { externalId, measurement, value, unit, measuredAt: date };
  }
}
