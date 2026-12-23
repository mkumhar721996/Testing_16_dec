export type RequestType = 'copy' | 'erasure';
export type RequestStatus = 'open' | 'extended' | 'fulfilled';

export interface MyRequest {
  id: string;
  reference: string;
  type: RequestType;
  submittedAt: string;
  dueAt: string;
  status: RequestStatus;
  extendedOnce: boolean;
  notices: { sentAt: string; kind: 'extended'; newDueAt: string }[];
}

export interface QueueRow extends MyRequest {
  patientName: string;
  overdue: boolean;
}

export interface Submitted {
  reference: string;
  type: RequestType;
  submittedAt: string;
  dueAt: string;
  status: RequestStatus;
}

export interface FulfilResult {
  reference: string;
  type: RequestType;
  patientName: string;
  counts: { medicalHistory: number; allergies: number; conditions: number; documents: number };
  files: { kind: 'pdf' | 'json'; name: string }[];
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: { code?: string; dueAt?: string } = {},
  ) {
    super(`Request failed with ${status}`);
  }
}

export interface PrivacyApi {
  submit(type: RequestType, note?: string): Promise<Submitted>;
  mine(): Promise<MyRequest[]>;
  queue(): Promise<QueueRow[]>;
  extend(id: string): Promise<MyRequest>;
  fulfil(id: string): Promise<FulfilResult>;
  download(id: string, kind: 'pdf' | 'json', name: string): Promise<void>;
  exportRecord(patientId: string): Promise<void>;
  deleteRecord(patientId: string): Promise<void>;
}

let tokenProvider: () => string | undefined = () => undefined;

/** The shell that signs the user in with Auth0 supplies the access token here. */
export function setAccessTokenProvider(provider: () => string | undefined) {
  tokenProvider = provider;
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const base = import.meta.env.VITE_API_URL ?? '';
  const token = tokenProvider();
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})));
  return res;
}

const json = async <T>(path: string, init?: RequestInit): Promise<T> =>
  (await call(path, init)).json() as Promise<T>;

export const privacyApi: PrivacyApi = {
  submit: (type, note) =>
    json('/privacy-requests', { method: 'POST', body: JSON.stringify({ type, note }) }),
  mine: () => json('/privacy-requests/mine'),
  queue: () => json('/privacy-requests'),
  extend: (id) => json(`/privacy-requests/${id}/extend`, { method: 'POST' }),
  fulfil: (id) => json(`/privacy-requests/${id}/fulfil`, { method: 'POST' }),
  async download(id, kind, name) {
    const blob = await (await call(`/privacy-requests/${id}/copy.${kind}`)).blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  },
  async exportRecord(patientId) {
    await call(`/patients/${encodeURIComponent(patientId)}/record/export`);
  },
  async deleteRecord(patientId) {
    await call(`/patients/${encodeURIComponent(patientId)}/record`, { method: 'DELETE' });
  },
};
