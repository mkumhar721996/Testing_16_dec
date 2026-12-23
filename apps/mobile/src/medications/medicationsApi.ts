export interface Medication {
  id: string;
  name: string;
  dose: string;
  frequency: string;
  purpose?: string;
  prescriber?: string;
  startedOn?: string;
  instructions?: string;
}

export interface PatientSummary {
  id: string;
  name: string;
  mrn: string;
  relationship: 'self' | 'caregiver';
}

export interface MedicationList {
  patient: PatientSummary;
  medications: Medication[];
}

// Base URL of the Common API; set per environment when the app is configured.
const BASE_URL = 'http://localhost:3000';

async function get<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return (await response.json()) as T;
}

export const fetchPatients = (token: string) => get<PatientSummary[]>('/me/patients', token);

export const fetchMedications = (patientId: string, token: string) =>
  get<MedicationList>(`/patients/${encodeURIComponent(patientId)}/medications`, token);
