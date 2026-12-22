import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { PatientRepository } from './patient.repository';
import { EDITABLE_FIELDS, NewPatient, Patient, PatientChanges } from './patient.types';

const COLUMN: Record<(typeof EDITABLE_FIELDS)[number], string> = {
  firstName: 'first_name',
  lastName: 'last_name',
  dateOfBirth: 'date_of_birth',
  sex: 'sex',
  language: 'language',
  phone: 'phone',
  email: 'email',
  address: 'address',
  emergencyContact: 'emergency_contact',
};

const SELECT = `id, auth0_sub, first_name, last_name, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth,
  sex, language, phone, email, address, emergency_contact, review_flag, version,
  updated_at, updated_by_name, created_at`;

interface Row {
  id: string;
  auth0_sub: string | null;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  sex: string;
  language: string;
  phone: string;
  email: string;
  address: string;
  emergency_contact: string;
  review_flag: boolean;
  version: number;
  updated_at: Date;
  updated_by_name: string | null;
  created_at: Date;
}

const toPatient = (r: Row): Patient => ({
  id: r.id,
  auth0Sub: r.auth0_sub,
  firstName: r.first_name,
  lastName: r.last_name,
  dateOfBirth: r.date_of_birth,
  sex: r.sex,
  language: r.language,
  phone: r.phone,
  email: r.email,
  address: r.address,
  emergencyContact: r.emergency_contact,
  reviewFlag: r.review_flag,
  version: r.version,
  updatedAt: r.updated_at.toISOString(),
  updatedByName: r.updated_by_name,
  createdAt: r.created_at.toISOString(),
});

@Injectable()
export class PgPatientRepository extends PatientRepository implements OnModuleDestroy {
  private readonly pool = new Pool({ connectionString: process.env.DATABASE_URL });

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async findById(id: string): Promise<Patient | null> {
    const { rows } = await this.pool.query<Row>(`SELECT ${SELECT} FROM patients WHERE id = $1`, [
      id,
    ]);
    return rows[0] ? toPatient(rows[0]) : null;
  }

  async findBySub(sub: string): Promise<Patient | null> {
    const { rows } = await this.pool.query<Row>(
      `SELECT ${SELECT} FROM patients WHERE auth0_sub = $1`,
      [sub],
    );
    return rows[0] ? toPatient(rows[0]) : null;
  }

  async findDuplicates(
    firstName: string,
    lastName: string,
    dateOfBirth: string,
  ): Promise<Patient[]> {
    const { rows } = await this.pool.query<Row>(
      `SELECT ${SELECT} FROM patients
       WHERE lower(trim(first_name)) = lower(trim($1))
         AND lower(trim(last_name)) = lower(trim($2))
         AND date_of_birth = $3::date`,
      [firstName, lastName, dateOfBirth],
    );
    return rows.map(toPatient);
  }

  async insert(p: NewPatient): Promise<Patient> {
    const { rows } = await this.pool.query<Row>(
      `INSERT INTO patients (auth0_sub, first_name, last_name, date_of_birth, sex, language,
         phone, email, address, emergency_contact, review_flag)
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10, $11)
       RETURNING ${SELECT}`,
      [
        p.auth0Sub,
        p.firstName,
        p.lastName,
        p.dateOfBirth,
        p.sex,
        p.language,
        p.phone,
        p.email,
        p.address,
        p.emergencyContact,
        p.reviewFlag,
      ],
    );
    return toPatient(rows[0]);
  }

  async updateIfVersion(
    id: string,
    expectedVersion: number,
    changes: PatientChanges,
    actorName: string,
  ): Promise<Patient | null> {
    const values: unknown[] = [id, expectedVersion, actorName];
    const sets = EDITABLE_FIELDS.filter((f) => changes[f] !== undefined).map((f) => {
      values.push(changes[f]);
      const cast = f === 'dateOfBirth' ? '::date' : '';
      return `${COLUMN[f]} = $${values.length}${cast}`;
    });
    const { rows } = await this.pool.query<Row>(
      `UPDATE patients
       SET ${[...sets, 'version = version + 1', 'updated_at = now()', 'updated_by_name = $3'].join(', ')}
       WHERE id = $1 AND version = $2
       RETURNING ${SELECT}`,
      values,
    );
    return rows[0] ? toPatient(rows[0]) : null;
  }
}
