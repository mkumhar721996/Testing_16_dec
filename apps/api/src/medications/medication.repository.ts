import { MedicationDto } from './medication.dto';

export type Medication = MedicationDto;

export interface PatientRecord {
  id: string;
  auth0Subject: string | null;
  fullName: string;
  mrn: string;
}

/** Port for reading patient medications; the abstract class doubles as the Nest injection token. */
export abstract class MedicationRepository {
  abstract findPatient(patientId: string): Promise<PatientRecord | null>;
  abstract findPatientBySubject(subject: string): Promise<PatientRecord | null>;
  abstract findLinkedPatients(caregiverSubject: string): Promise<PatientRecord[]>;
  abstract isLinkedCaregiver(caregiverSubject: string, patientId: string): Promise<boolean>;
  /** Medications currently prescribed (status 'current'), ordered by name. */
  abstract findCurrentByPatient(patientId: string): Promise<Medication[]>;
}
