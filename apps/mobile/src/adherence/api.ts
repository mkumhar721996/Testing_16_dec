export type MarkValue = 'taken' | 'missed';

export interface Medication {
  id: string;
  name: string;
  strength: string;
  times: string[];
  prescribedOn: string;
}

export interface Dose {
  id: string;
  medicationId: string;
  name: string;
  strength: string;
  scheduledDate: string;
  scheduledTime: string;
  mark: MarkValue | null;
  markable: boolean;
}

export interface HistoryEntry {
  doseId: string;
  scheduledDate: string;
  scheduledTime: string;
  medicationName: string;
  strength: string;
  mark: MarkValue;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`Request failed with status ${status}`);
  }
}

/** Base URL of the Common API. */
export const API_URL = 'http://localhost:3000';

let getAccessToken: () => Promise<string> = async () => {
  throw new Error('No access token provider is set');
};

/** The sign-in flow (Identity story) supplies the Auth0 access token through this. */
export function setAccessTokenProvider(provider: () => Promise<string>): void {
  getAccessToken = provider;
}

async function request<T>(path: string, init: { method?: string; body?: string } = {}): Promise<T> {
  const token = await getAccessToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(response.status, body?.code);
  }
  return (await response.json()) as T;
}

export const getMedications = () => request<Medication[]>('/medications');

export const getDoses = (date: string) => request<Dose[]>(`/doses?date=${date}`);

export const markDose = (doseId: string, mark: MarkValue) =>
  request<unknown>(`/doses/${encodeURIComponent(doseId)}/mark`, {
    method: 'PUT',
    body: JSON.stringify({ mark }),
  }).then(() => undefined);

export const getHistory = () => request<HistoryEntry[]>('/adherence/history');
