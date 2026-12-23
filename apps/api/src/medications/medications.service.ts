import { ForbiddenException, Injectable } from '@nestjs/common';
import { Principal } from '../auth/principal';
import { MedicationAccessPolicy } from './medication-access.policy';
import { MedicationListDto, PatientSummaryDto } from './medication.dto';
import { MedicationRepository, PatientRecord } from './medication.repository';

const toSummary = (p: PatientRecord, relationship: PatientSummaryDto['relationship']): PatientSummaryDto => ({
  id: p.id,
  name: p.fullName,
  mrn: p.mrn,
  relationship,
});

@Injectable()
export class MedicationsService {
  constructor(
    private readonly policy: MedicationAccessPolicy,
    private readonly repository: MedicationRepository,
  ) {}

  async listCurrent(principal: Principal, patientId: string): Promise<MedicationListDto> {
    if (!(await this.policy.canView(principal, patientId))) {
      throw new ForbiddenException('You cannot view these medications');
    }
    const patient = await this.repository.findPatient(patientId);
    if (!patient) throw new ForbiddenException('You cannot view these medications');
    return {
      patient: toSummary(patient, principal.roles.includes('patient') ? 'self' : 'caregiver'),
      medications: await this.repository.findCurrentByPatient(patientId),
    };
  }

  async listPatients(principal: Principal): Promise<PatientSummaryDto[]> {
    if (principal.roles.includes('patient')) {
      const self = await this.repository.findPatientBySubject(principal.subject);
      return self ? [toSummary(self, 'self')] : [];
    }
    if (principal.roles.includes('caregiver')) {
      return (await this.repository.findLinkedPatients(principal.subject)).map((p) => toSummary(p, 'caregiver'));
    }
    return [];
  }
}
