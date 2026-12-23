import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';
import { InteractionRulesSource } from './interaction-checker.service';
import { InteractionRules, Prescription } from './types';

export type NewPrescription = Omit<Prescription, 'id' | 'startedAt' | 'status'>;

interface Row {
  id: string;
  patient_id: string;
  medication: string;
  dose: string;
  frequency: string;
  instructions: string | null;
  prescriber_id: string;
  prescriber_name: string;
  started_at: Date;
  status: 'active';
}

const toPrescription = (row: Row): Prescription => ({
  id: row.id,
  patientId: row.patient_id,
  medication: row.medication,
  dose: row.dose,
  frequency: row.frequency,
  instructions: row.instructions,
  prescriberId: row.prescriber_id,
  prescriberName: row.prescriber_name,
  startedAt: row.started_at.toISOString(),
  status: row.status,
});

@Injectable()
export class PrescriptionsRepository implements InteractionRulesSource {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  async insert(p: NewPrescription): Promise<Prescription> {
    const { rows } = await this.pool.query<Row>(
      `insert into prescriptions
         (patient_id, medication, dose, frequency, instructions, prescriber_id, prescriber_name)
       values ($1, $2, $3, $4, $5, $6, $7) returning *`,
      [p.patientId, p.medication, p.dose, p.frequency, p.instructions, p.prescriberId, p.prescriberName],
    );
    return toPrescription(rows[0]);
  }

  async listByPatient(patientId: string): Promise<Prescription[]> {
    const { rows } = await this.pool.query<Row>(
      'select * from prescriptions where patient_id = $1 order by started_at desc, id',
      [patientId],
    );
    return rows.map(toPrescription);
  }

  async findById(id: string): Promise<Prescription | null> {
    const { rows } = await this.pool.query<Row>('select * from prescriptions where id = $1', [id]);
    return rows[0] ? toPrescription(rows[0]) : null;
  }

  async loadRules(): Promise<InteractionRules> {
    const [interactions, cross] = await Promise.all([
      this.pool.query<{ drug_a: string; drug_b: string; description: string }>(
        'select drug_a, drug_b, description from drug_interactions',
      ),
      this.pool.query<{ allergen: string; drug: string; description: string }>(
        'select allergen, drug, description from allergen_cross_reactions',
      ),
    ]);
    return {
      drugInteractions: interactions.rows.map((r) => ({
        drugA: r.drug_a,
        drugB: r.drug_b,
        description: r.description,
      })),
      allergenCrossReactions: cross.rows,
    };
  }
}
