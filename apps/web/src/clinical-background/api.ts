import type { ClinicalBackgroundRecord, EntryWrite, StaleRecordBody } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Request failed with status ${status}`);
  }

  get stale(): StaleRecordBody | null {
    const body = this.body as StaleRecordBody | null;
    return this.status === 409 && body?.code === 'STALE_RECORD' ? body : null;
  }
}

export interface ApiConfig {
  baseUrl: string;
  getAccessToken: () => Promise<string>;
}

async function call<T>(config: ApiConfig, path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${await config.getAccessToken()}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const parsed = text ? JSON.parse(text) : null;
  if (!response.ok) throw new ApiError(response.status, parsed);
  return parsed as T;
}

const base = (patientId: string) => `/patients/${patientId}/clinical-background`;

export const getRecord = (config: ApiConfig, patientId: string) =>
  call<ClinicalBackgroundRecord>(config, base(patientId));

export const addEntry = (config: ApiConfig, patientId: string, entry: EntryWrite) =>
  call<unknown>(config, `${base(patientId)}/entries`, 'POST', entry);

export const updateEntry = (config: ApiConfig, patientId: string, entryId: string, entry: EntryWrite) =>
  call<unknown>(config, `${base(patientId)}/entries/${entryId}`, 'PATCH', entry);

export const exportEntries = (config: ApiConfig, patientId: string) =>
  call<unknown>(config, `${base(patientId)}/export`);

export const deleteEntry = (config: ApiConfig, patientId: string, entryId: string) =>
  call<unknown>(config, `${base(patientId)}/entries/${entryId}`, 'DELETE');
