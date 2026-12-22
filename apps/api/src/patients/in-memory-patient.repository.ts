import { randomUUID } from 'node:crypto';
import { PatientRepository } from './patient.repository';
import { NewPatient, Patient, PatientChanges } from './patient.types';

const norm = (value: string): string => value.trim().toLowerCase();

export class InMemoryPatientRepository extends PatientRepository {
  private readonly rows = new Map<string, Patient>();

  async findById(id: string): Promise<Patient | null> {
    const row = this.rows.get(id);
    return row ? { ...row } : null;
  }

  async findBySub(sub: string): Promise<Patient | null> {
    const row = [...this.rows.values()].find((p) => p.auth0Sub === sub);
    return row ? { ...row } : null;
  }

  async findDuplicates(
    firstName: string,
    lastName: string,
    dateOfBirth: string,
  ): Promise<Patient[]> {
    return [...this.rows.values()]
      .filter(
        (p) =>
          norm(p.firstName) === norm(firstName) &&
          norm(p.lastName) === norm(lastName) &&
          p.dateOfBirth === dateOfBirth,
      )
      .map((p) => ({ ...p }));
  }

  async insert(patient: NewPatient): Promise<Patient> {
    const now = new Date().toISOString();
    const row: Patient = {
      ...patient,
      id: randomUUID(),
      version: 1,
      updatedAt: now,
      updatedByName: null,
      createdAt: now,
    };
    this.rows.set(row.id, row);
    return { ...row };
  }

  async updateIfVersion(
    id: string,
    expectedVersion: number,
    changes: PatientChanges,
    actorName: string,
  ): Promise<Patient | null> {
    const row = this.rows.get(id);
    if (!row || row.version !== expectedVersion) return null;
    const next: Patient = {
      ...row,
      ...changes,
      version: row.version + 1,
      updatedAt: new Date().toISOString(),
      updatedByName: actorName,
    };
    this.rows.set(id, next);
    return { ...next };
  }
}
