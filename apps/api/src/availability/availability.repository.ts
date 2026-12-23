import { Availability, AvailabilityException, Clinician, NewException, WeeklyDay } from './availability.types';

export const AVAILABILITY_REPOSITORY = Symbol('AVAILABILITY_REPOSITORY');

export interface AvailabilityRepository {
  getClinician(id: string): Promise<Clinician | null>;
  upsertClinician(clinician: Clinician): Promise<void>;
  listClinicians(): Promise<Clinician[]>;
  getAvailability(clinicianId: string): Promise<Availability>;
  replaceWeeklyHours(clinicianId: string, days: WeeklyDay[]): Promise<void>;
  addException(clinicianId: string, input: NewException): Promise<AvailabilityException>;
  /** True when an exception of that clinician was removed. */
  removeException(clinicianId: string, exceptionId: string): Promise<boolean>;
}
