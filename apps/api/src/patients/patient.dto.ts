import { Patient } from './patient.types';

/** The patient as clients see it: the login link (auth0Sub) stays server-side. */
export type PatientDto = Omit<Patient, 'auth0Sub'>;

export function toDto(patient: Patient): PatientDto {
  const { auth0Sub: _auth0Sub, ...dto } = patient;
  return dto;
}
