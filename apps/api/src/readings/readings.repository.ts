import { NewReading, Reading, ReadingPatch, ReadingType } from './reading.types';

export interface ReadingsRepository {
  list(patientId: string, since: Date, type?: ReadingType): Promise<Reading[]>;
  findById(id: string): Promise<Reading | null>;
  insert(r: NewReading): Promise<Reading>;
  update(id: string, patch: ReadingPatch): Promise<Reading>;
  remove(id: string): Promise<void>;
}

export const READINGS_REPOSITORY = Symbol('READINGS_REPOSITORY');
