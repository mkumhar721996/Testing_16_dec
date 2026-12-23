import type { NoteContent, NoteVersion, NoteView, PatientView } from './types';

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`);
  }
}

export interface CareRecordApi {
  getCareRecord(patientId: string): Promise<{ patient: PatientView; notes: NoteView[] }>;
  getPatient(patientId: string): Promise<PatientView>;
  createNote(patientId: string, content: NoteContent): Promise<NoteView>;
  updateNote(noteId: string, content: NoteContent): Promise<NoteView>;
  getHistory(noteId: string): Promise<{ versions: NoteVersion[] }>;
}

export function createApi(baseUrl: string, getAccessToken: () => Promise<string>): CareRecordApi {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${await getAccessToken()}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new ApiError(response.status);
    return (await response.json()) as T;
  }

  return {
    getCareRecord: (id) => call('GET', `/patients/${id}/care-record`),
    getPatient: (id) => call('GET', `/patients/${id}`),
    createNote: (id, content) => call('POST', `/patients/${id}/visit-notes`, content),
    updateNote: (id, content) => call('PUT', `/visit-notes/${id}`, content),
    getHistory: (id) => call('GET', `/visit-notes/${id}/history`),
  };
}
