export interface Prescription {
  id: string;
  patientId: string;
  medication: string;
  dose: string;
  frequency: string;
  instructions: string | null;
  prescriberId: string;
  prescriberName: string;
  startedAt: string;
  status: 'active';
}

export interface InteractionHit {
  kind: 'medication' | 'allergy';
  with: string;
  message: string;
}

export interface PrescriptionInput {
  medication: string;
  dose: string;
  frequency: string;
  instructions?: string;
}

export type SaveResult =
  | { status: 'saved'; prescription: Prescription }
  | { status: 'interaction'; interactions: InteractionHit[] };

export type GetAccessToken = () => Promise<string>;

export const FREQUENCIES = ['Once daily', 'Twice daily', 'Three times daily', 'As needed'];

// Local Common API during development; the deployed address comes with the release setup.
const API_BASE_URL = 'http://localhost:3000';

export class ApiError extends Error {
  constructor(readonly httpStatus: number) {
    super(`Request failed with status ${httpStatus}`);
  }
}

async function request(patientId: string, getAccessToken: GetAccessToken, init: RequestInit = {}) {
  const token = await getAccessToken();
  return fetch(`${API_BASE_URL}/patients/${encodeURIComponent(patientId)}/prescriptions`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
}

export async function listMedications(patientId: string, getAccessToken: GetAccessToken): Promise<Prescription[]> {
  const res = await request(patientId, getAccessToken);
  if (!res.ok) throw new ApiError(res.status);
  return (await res.json()) as Prescription[];
}

export async function savePrescription(
  patientId: string,
  input: PrescriptionInput,
  acknowledgedInteractions: boolean,
  getAccessToken: GetAccessToken,
): Promise<SaveResult> {
  const res = await request(patientId, getAccessToken, {
    method: 'POST',
    body: JSON.stringify({ ...input, acknowledgedInteractions }),
  });
  if (res.status === 409) {
    const body = (await res.json()) as { interactions: InteractionHit[] };
    return { status: 'interaction', interactions: body.interactions };
  }
  if (!res.ok) throw new ApiError(res.status);
  return { status: 'saved', prescription: (await res.json()) as Prescription };
}
