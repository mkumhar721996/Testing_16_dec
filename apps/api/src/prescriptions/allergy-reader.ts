import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Allergy } from './types';

export interface AllergyReader {
  listForPatient(patientId: string): Promise<Allergy[]>;
}

export const ALLERGY_READER = Symbol('ALLERGY_READER');

/**
 * Placeholder until the Patient Profiles module of the Common API exists. It fails
 * closed: saving a prescription without knowing the allergies would skip the check.
 */
@Injectable()
export class UnavailableAllergyReader implements AllergyReader {
  async listForPatient(): Promise<Allergy[]> {
    throw new ServiceUnavailableException('Patient allergies are not available yet.');
  }
}
