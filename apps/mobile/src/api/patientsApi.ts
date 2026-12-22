export const EDITABLE_FIELDS = [
  'firstName',
  'lastName',
  'dateOfBirth',
  'sex',
  'language',
  'phone',
  'email',
  'address',
  'emergencyContact',
] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];
export type PatientChanges = Partial<Record<EditableField, string>>;
export type Patient = Record<EditableField, string> & { id: string; version: number };

/** A non-2xx answer from the Common API; `errors` holds per-field messages on a 400. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly errors: Record<string, string> = {},
  ) {
    super(`Request failed with ${status}`);
    this.name = 'ApiError';
  }
}

export interface PatientsClient {
  getMe(): Promise<Patient>;
  updateMe(version: number, changes: PatientChanges): Promise<Patient>;
}

// Local development address of the Common API; no cloud-specific host (ADR-0006).
const API_BASE_URL = 'http://localhost:3000';

export type AccessTokenProvider = () => Promise<string>;

export function createPatientsClient(
  getAccessToken: AccessTokenProvider,
  baseUrl: string = API_BASE_URL,
): PatientsClient {
  async function call(method: string, path: string, body?: unknown): Promise<Patient> {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await getAccessToken()}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, payload?.errors);
    return payload as Patient;
  }

  return {
    getMe: () => call('GET', '/patients/me'),
    updateMe: (version, changes) => call('PATCH', '/patients/me', { version, ...changes }),
  };
}

// The sign-in story supplies the real token; until then no token is sent.
let accessTokenProvider: AccessTokenProvider = async () => '';

export const setAccessTokenProvider = (provider: AccessTokenProvider): void => {
  accessTokenProvider = provider;
};

export const patientsClient: PatientsClient = createPatientsClient(() => accessTokenProvider());
