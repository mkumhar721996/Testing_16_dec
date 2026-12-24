import { Injectable } from '@nestjs/common';
import { Measurement, TargetRange, TargetRangeStore } from './target-range.types';

@Injectable()
export class InMemoryTargetRangeStore implements TargetRangeStore {
  private readonly ranges = new Map<string, TargetRange>();

  async save(range: TargetRange): Promise<void> {
    this.ranges.set(this.key(range.patientId, range.measurement), { ...range });
  }

  async find(patientId: string, measurement: Measurement): Promise<TargetRange | undefined> {
    return this.ranges.get(this.key(patientId, measurement));
  }

  private key(patientId: string, measurement: Measurement): string {
    return JSON.stringify([patientId, measurement]);
  }
}
