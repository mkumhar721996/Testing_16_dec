import type { PatientResult } from './types';

const baseUrl = import.meta.env.VITE_API_URL ?? '';

/** The Common API releases only clinician-reviewed results; render exactly what it returns. */
export async function fetchMyResults(signal?: AbortSignal): Promise<PatientResult[]> {
  const response = await fetch(`${baseUrl}/results/mine`, { signal });
  if (!response.ok) throw new Error(`Results request failed (${response.status})`);
  return response.json();
}
