import type { FieldError, Reading, ReadingDraft } from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly errors: FieldError[] = [],
  ) {
    super(`Request failed with status ${status}`);
  }
}

const num = (v?: string) => (v === undefined || v.trim() === '' ? undefined : Number(v));

function payload(draft: ReadingDraft) {
  return {
    type: draft.type,
    value: num(draft.value),
    systolic: num(draft.systolic),
    diastolic: num(draft.diastolic),
    unit: draft.unit || undefined,
    measuredAt: draft.measuredAt,
    note: draft.note,
  };
}

export function createReadingsApi(baseUrl: string, accessToken: string) {
  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, Array.isArray(body?.errors) ? body.errors : []);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
  }

  return {
    list: () => call<Reading[]>('/readings'),
    create: (draft: ReadingDraft) =>
      call<Reading>('/readings', { method: 'POST', body: JSON.stringify({ ...payload(draft), source: 'web' }) }),
    update: (id: string, draft: ReadingDraft) => {
      const { type: _type, ...patch } = payload(draft);
      return call<Reading>(`/readings/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
    },
    remove: (id: string) => call<void>(`/readings/${id}`, { method: 'DELETE' }),
  };
}

export type ReadingsApi = ReturnType<typeof createReadingsApi>;

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000';
