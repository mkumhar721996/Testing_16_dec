export type Severity = 'mild' | 'moderate' | 'severe';

export interface Allergy {
  name: string;
  reaction: string;
  severity: Severity;
}

export interface HealthRecord {
  id: string;
  mrn: string;
  version: number;
  lastSavedAt: string;
  lastSavedBy: string;
  viewerRole: 'patient' | 'clinician' | 'staff';
  editableSections: string[];
  reviewFlag?: { possibleDuplicateOf: string };
  sections: {
    profile: {
      firstName: string;
      lastName: string;
      dateOfBirth: string;
      phone: string;
      email: string;
      address: string;
    };
    allergies: Allergy[];
    conditions: { name: string; since: string; status: 'active' | 'resolved' }[];
    history: { title: string; when: string }[];
    documents: { name: string; addedOn: string; addedBy: string }[];
    care: { text: string; status?: 'current' | 'stopped' }[];
  };
}

export interface RecordChanges {
  phone?: string;
  email?: string;
  allergies?: Allergy[];
}

export type SaveResult = { kind: 'saved'; record: HealthRecord } | { kind: 'conflict' };

/** Thrown for any failed request; `status` is 403 when the user may not see the record. */
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with status ${status}`);
  }
}

let baseUrl = 'http://localhost:3000';
let getAccessToken: () => string | null | Promise<string | null> = () => null;

/** Lets the sign-in layer supply the Common API address and the Auth0 access token. */
export function configureApi(options: { baseUrl?: string; getAccessToken?: typeof getAccessToken }) {
  if (options.baseUrl) baseUrl = options.baseUrl.replace(/\/$/, '');
  if (options.getAccessToken) getAccessToken = options.getAccessToken;
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${baseUrl}${path}`, { ...init, headers });
}

export async function fetchRecord(patientId: string): Promise<HealthRecord> {
  const res = await call(`/patients/${encodeURIComponent(patientId)}/record`);
  if (!res.ok) throw new ApiError(res.status);
  return res.json();
}

export async function saveRecord(patientId: string, version: number, changes: RecordChanges): Promise<SaveResult> {
  const res = await call(`/patients/${encodeURIComponent(patientId)}/record`, {
    method: 'PATCH',
    body: JSON.stringify({ version, changes }),
  });
  if (res.status === 409) return { kind: 'conflict' };
  if (!res.ok) throw new ApiError(res.status);
  return { kind: 'saved', record: await res.json() };
}
