import { Medication, MedicationRepository, PatientRecord } from './medication.repository';

export interface InMemoryData {
  patients: PatientRecord[];
  links: { caregiverSubject: string; patientId: string }[];
  medications: (Medication & { patientId: string; status: 'current' | 'discontinued' })[];
}

/** Applies the same rules as the SQL in PgMedicationRepository; used by tests. */
export class InMemoryMedicationRepository extends MedicationRepository {
  constructor(public data: InMemoryData) {
    super();
  }

  async findPatient(patientId: string): Promise<PatientRecord | null> {
    return this.data.patients.find((p) => p.id === patientId) ?? null;
  }

  async findPatientBySubject(subject: string): Promise<PatientRecord | null> {
    return this.data.patients.find((p) => p.auth0Subject === subject) ?? null;
  }

  async findLinkedPatients(caregiverSubject: string): Promise<PatientRecord[]> {
    const ids = this.data.links.filter((l) => l.caregiverSubject === caregiverSubject).map((l) => l.patientId);
    return this.data.patients.filter((p) => ids.includes(p.id));
  }

  async isLinkedCaregiver(caregiverSubject: string, patientId: string): Promise<boolean> {
    return this.data.links.some((l) => l.caregiverSubject === caregiverSubject && l.patientId === patientId);
  }

  async findCurrentByPatient(patientId: string): Promise<Medication[]> {
    return this.data.medications
      .filter((m) => m.patientId === patientId && m.status === 'current')
      .map(({ patientId: _patientId, status: _status, ...med }) => med)
      .sort((a, b) => a.name.localeCompare(b.name));
  }
}
