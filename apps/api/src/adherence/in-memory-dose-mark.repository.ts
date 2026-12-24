import { Injectable } from '@nestjs/common';
import { DoseMark } from './adherence.types';
import { DoseMarkRepository } from './ports';

/** Placeholder until the PostgreSQL adapter lands; there is deliberately no delete. */
@Injectable()
export class InMemoryDoseMarkRepository extends DoseMarkRepository {
  private readonly marks = new Map<string, DoseMark>();

  async find(patientId: string, doseId: string): Promise<DoseMark | undefined> {
    return this.marks.get(`${patientId}|${doseId}`);
  }

  async upsert(mark: DoseMark): Promise<void> {
    this.marks.set(`${mark.patientId}|${mark.doseId}`, mark);
  }

  async listForPatient(patientId: string): Promise<DoseMark[]> {
    return [...this.marks.values()].filter((m) => m.patientId === patientId);
  }
}
