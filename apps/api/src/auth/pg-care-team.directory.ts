import { Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { CareTeamDirectory } from './record-access.policy';

@Injectable()
export class PgCareTeamDirectory implements CareTeamDirectory {
  constructor(private readonly pool: Pool) {}

  async isAssigned(clinicianId: string, patientId: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(
      'SELECT 1 FROM care_team_assignments WHERE clinician_id = $1 AND patient_id = $2',
      [clinicianId, patientId],
    );
    return (rowCount ?? 0) > 0;
  }
}
