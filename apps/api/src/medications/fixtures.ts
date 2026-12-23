import { InMemoryData } from './in-memory-medication.repository';

export const metformin = { id: 'm1', name: 'Metformin', dose: '500 mg tablet', frequency: 'Twice a day with meals' };
export const amoxicillin = { id: 'm5', name: 'Amoxicillin', dose: '500 mg capsule', frequency: 'Three times a day for 7 days' };

export function sampleData(): InMemoryData {
  return {
    patients: [
      { id: 'p1', auth0Subject: 'auth0|patient-1', fullName: 'Maria Okafor', mrn: 'MRN 004821' },
      { id: 'p2', auth0Subject: 'auth0|patient-2', fullName: 'Empty Patient', mrn: 'MRN 000002' },
    ],
    links: [{ caregiverSubject: 'auth0|caregiver-1', patientId: 'p1' }],
    medications: [
      { ...metformin, patientId: 'p1', status: 'current' },
      { ...amoxicillin, patientId: 'p1', status: 'discontinued' },
    ],
  };
}
