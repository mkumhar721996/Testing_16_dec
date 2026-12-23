import type { PatientResult } from './types';

// Common API base URL; 10.0.2.2 is the Android emulator's route to the host machine.
export const API_URL = 'http://10.0.2.2:3000';

/** The Common API releases only clinician-reviewed results; render exactly what it returns. */
export async function fetchMyResults(): Promise<PatientResult[]> {
  const response = await fetch(`${API_URL}/results/mine`);
  if (!response.ok) throw new Error(`Results request failed (${response.status})`);
  return response.json();
}
