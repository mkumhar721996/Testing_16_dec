import { DoseMark, Medication } from './adherence.types';

/** Read-only view of the doctor-set list, owned by Clinical Care & Medications. */
export abstract class MedicationListPort {
  abstract listForPatient(patientId: string): Promise<Medication[]>;
}

export abstract class DoseMarkRepository {
  abstract find(patientId: string, doseId: string): Promise<DoseMark | undefined>;
  abstract upsert(mark: DoseMark): Promise<void>;
  abstract listForPatient(patientId: string): Promise<DoseMark[]>;
}

export abstract class Clock {
  abstract now(): Date;
}
