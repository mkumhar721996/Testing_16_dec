import { Injectable } from '@nestjs/common';
import { ResultsRepository } from './results.repository';
import { LabResult } from './results.types';

@Injectable()
export class InMemoryResultsRepository implements ResultsRepository {
  private results: LabResult[] = [];

  // Tests only; STORY-049 replaces this binding with the database store.
  seed(results: LabResult[]): void {
    this.results = [...results];
  }

  async findByPatient(patientId: string): Promise<LabResult[]> {
    return this.results.filter((r) => r.patientId === patientId);
  }
}
