import { Injectable } from '@nestjs/common';
import { Database } from '../db/database.service';
import { Medication, MedicationRepository, PatientRecord } from './medication.repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PatientRow {
  id: string;
  auth0_subject: string | null;
  full_name: string;
  mrn: string;
}

interface MedicationRow {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  purpose: string | null;
  prescriber: string | null;
  started_on: string | null;
  instructions: string | null;
}

const toPatient = (r: PatientRow): PatientRecord => ({
  id: r.id,
  auth0Subject: r.auth0_subject,
  fullName: r.full_name,
  mrn: r.mrn,
});

@Injectable()
export class PgMedicationRepository extends MedicationRepository {
  constructor(private readonly db: Database) {
    super();
  }

  async findPatient(patientId: string): Promise<PatientRecord | null> {
    if (!UUID.test(patientId)) return null;
    const rows = await this.db.query<PatientRow>(
      'select id, auth0_subject, full_name, mrn from patients where id = $1',
      [patientId],
    );
    return rows[0] ? toPatient(rows[0]) : null;
  }

  async findPatientBySubject(subject: string): Promise<PatientRecord | null> {
    const rows = await this.db.query<PatientRow>(
      'select id, auth0_subject, full_name, mrn from patients where auth0_subject = $1',
      [subject],
    );
    return rows[0] ? toPatient(rows[0]) : null;
  }

  async findLinkedPatients(caregiverSubject: string): Promise<PatientRecord[]> {
    const rows = await this.db.query<PatientRow>(
      `select p.id, p.auth0_subject, p.full_name, p.mrn
       from patients p join caregiver_links l on l.patient_id = p.id
       where l.caregiver_subject = $1 order by p.full_name`,
      [caregiverSubject],
    );
    return rows.map(toPatient);
  }

  async isLinkedCaregiver(caregiverSubject: string, patientId: string): Promise<boolean> {
    if (!UUID.test(patientId)) return false;
    const rows = await this.db.query(
      'select 1 from caregiver_links where caregiver_subject = $1 and patient_id = $2',
      [caregiverSubject, patientId],
    );
    return rows.length > 0;
  }

  async findCurrentByPatient(patientId: string): Promise<Medication[]> {
    if (!UUID.test(patientId)) return [];
    const rows = await this.db.query<MedicationRow>(
      `select id, name, dose, frequency, purpose, prescriber, to_char(started_on, 'YYYY-MM-DD') as started_on, instructions
       from medications where patient_id = $1 and status = 'current' order by name`,
      [patientId],
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      dose: r.dose,
      frequency: r.frequency,
      ...(r.purpose && { purpose: r.purpose }),
      ...(r.prescriber && { prescriber: r.prescriber }),
      ...(r.started_on && { startedOn: r.started_on }),
      ...(r.instructions && { instructions: r.instructions }),
    }));
  }
}
