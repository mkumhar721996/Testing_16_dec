import type { Patient, PatientChanges, PatientDetails } from '../types/patient';
import { RecordChangedError, RefusedError, ValidationError } from './errors';

export interface PatientsApi {
  getMe(): Promise<Patient>;
  updateMe(version: number, changes: PatientChanges): Promise<Patient>;
  getById(id: string): Promise<Patient>;
  update(id: string, version: number, changes: PatientChanges): Promise<Patient>;
  create(details: PatientDetails): Promise<Patient>;
  exportData(id: string): Promise<void>;
  deleteData(id: string): Promise<void>;
}

export type AccessTokenProvider = () => Promise<string>;

export function createPatientsApi(
  getAccessToken: AccessTokenProvider,
  baseUrl: string = import.meta.env.VITE_API_URL ?? '',
): PatientsApi {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await getAccessToken()}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 403) throw new RefusedError();
    const payload = res.status === 204 ? null : await res.json().catch(() => null);
    if (res.status === 409 && payload?.code === 'RECORD_CHANGED') {
      throw new RecordChangedError(payload.current, payload.changedBy, payload.changedAt);
    }
    if (res.status === 400 && payload?.errors) throw new ValidationError(payload.errors);
    if (!res.ok) throw new Error(`Request failed with ${res.status}`);
    return payload as T;
  }

  return {
    getMe: () => call('GET', '/patients/me'),
    updateMe: (version, changes) => call('PATCH', '/patients/me', { version, ...changes }),
    getById: (id) => call('GET', `/patients/${encodeURIComponent(id)}`),
    update: (id, version, changes) =>
      call('PATCH', `/patients/${encodeURIComponent(id)}`, { version, ...changes }),
    create: (details) => call('POST', '/patients', details),
    exportData: (id) => call('POST', `/patients/${encodeURIComponent(id)}/export`),
    deleteData: (id) => call('DELETE', `/patients/${encodeURIComponent(id)}`),
  };
}

// The sign-in story supplies the real token; until then no token is sent.
let accessTokenProvider: AccessTokenProvider = async () => '';

export const setAccessTokenProvider = (provider: AccessTokenProvider): void => {
  accessTokenProvider = provider;
};

export const patientsApi: PatientsApi = createPatientsApi(() => accessTokenProvider());
