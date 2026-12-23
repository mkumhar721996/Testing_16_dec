export interface MedicationDto {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  purpose?: string;
  prescriber?: string;
  startedOn?: string;
  instructions?: string;
}

export interface PatientSummaryDto {
  id: string;
  name: string;
  mrn: string;
  /** 'self' when the signed-in user is the patient, 'caregiver' when acting for them. */
  relationship: 'self' | 'caregiver';
}

export interface MedicationListDto {
  patient: PatientSummaryDto;
  medications: MedicationDto[];
}
