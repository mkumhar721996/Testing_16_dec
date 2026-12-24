import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from './clock';
import { validateReading } from './reading.validation';
import { Reading, ReadingType } from './reading.types';
import { READINGS_REPOSITORY, ReadingsRepository } from './readings.repository';

const RETENTION_YEARS = 30;
const EDITABLE_FIELDS = ['value', 'systolic', 'diastolic', 'unit', 'measuredAt', 'note'] as const;

@Injectable()
export class ReadingsService {
  constructor(
    @Inject(READINGS_REPOSITORY) private readonly repo: ReadingsRepository,
    private readonly clock: Clock,
  ) {}

  list(patientId: string, type?: ReadingType): Promise<Reading[]> {
    return this.repo.list(patientId, this.retentionCutoff(), type);
  }

  async create(patientId: string, input: unknown): Promise<Reading> {
    const result = validateReading(input, this.clock.now());
    if (!result.ok) throw new BadRequestException({ errors: result.errors });
    return this.repo.insert({ ...result.value, patientId });
  }

  async update(id: string, patientId: string, patch: unknown): Promise<Reading> {
    const current = await this.findOwned(id, patientId);
    const changes = (patch && typeof patch === 'object' ? patch : {}) as Record<string, unknown>;
    const merged: Record<string, unknown> = {
      type: current.type,
      source: current.source,
      value: current.value,
      systolic: current.value,
      diastolic: current.valueSecondary,
      unit: current.unit,
      measuredAt: current.measuredAt.toISOString(),
      note: current.note,
    };
    for (const field of EDITABLE_FIELDS) {
      if (field in changes) merged[field] = changes[field];
    }
    const result = validateReading(merged, this.clock.now());
    if (!result.ok) throw new BadRequestException({ errors: result.errors });
    const { type: _type, source: _source, ...fields } = result.value;
    return this.repo.update(id, fields);
  }

  async delete(id: string, patientId: string): Promise<void> {
    await this.findOwned(id, patientId);
    await this.repo.remove(id);
  }

  private retentionCutoff(): Date {
    const cutoff = new Date(this.clock.now());
    cutoff.setUTCFullYear(cutoff.getUTCFullYear() - RETENTION_YEARS);
    return cutoff;
  }

  /** Unknown or expired readings are not found; another patient's reading is forbidden. */
  private async findOwned(id: string, patientId: string): Promise<Reading> {
    const reading = await this.repo.findById(id);
    if (!reading || reading.measuredAt.getTime() < this.retentionCutoff().getTime()) {
      throw new NotFoundException('Reading not found');
    }
    if (reading.patientId !== patientId) throw new ForbiddenException('You can only change your own readings');
    return reading;
  }
}
