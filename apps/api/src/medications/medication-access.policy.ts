import { Injectable } from '@nestjs/common';
import { Principal } from '../auth/principal';
import { MedicationRepository } from './medication.repository';

@Injectable()
export class MedicationAccessPolicy {
  constructor(private readonly repository: MedicationRepository) {}

  /** The patient themself, or a caregiver linked to that patient. Every other role is refused. */
  async canView(principal: Principal, patientId: string): Promise<boolean> {
    if (principal.roles.includes('patient')) {
      const patient = await this.repository.findPatient(patientId);
      return patient !== null && patient.auth0Subject === principal.subject;
    }
    if (principal.roles.includes('caregiver')) {
      return this.repository.isLinkedCaregiver(principal.subject, patientId);
    }
    return false;
  }

  /** Nobody may change the list through this API yet; prescribing belongs to a later story. */
  canChange(_principal: Principal): boolean {
    return false;
  }
}
