import { LabResult } from './results.types';

export const RESULTS_REPOSITORY = Symbol('RESULTS_REPOSITORY');

export interface ResultsRepository {
  findByPatient(patientId: string): Promise<LabResult[]>;
}
