export type WeeklyDay = { weekday: number; startTime: string; endTime: string };
export type ExceptionType = 'leave' | 'training' | 'other';
export type AvailabilityException = {
  id: string;
  type: ExceptionType;
  startDate: string;
  endDate: string;
  note: string;
};
export type NewException = Omit<AvailabilityException, 'id'>;
export type Availability = { weeklyHours: WeeklyDay[]; exceptions: AvailabilityException[] };
export type Clinician = { id: string; name: string };
export type AffectedAppointment = {
  id: string;
  patientName: string;
  date: string;
  startTime: string;
  status: 'Booked';
};
export type ChangeResult = { availability: Availability; affectedAppointments: AffectedAppointment[] };

export type Session = {
  userId: string;
  name: string;
  role: 'patient' | 'clinician' | 'admin';
  getAccessToken: () => Promise<string>;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type AvailabilityClient = {
  listClinicians(): Promise<Clinician[]>;
  getAvailability(clinicianId: string): Promise<Availability>;
  saveWeeklyHours(clinicianId: string, days: WeeklyDay[]): Promise<ChangeResult>;
  addException(clinicianId: string, input: NewException): Promise<ChangeResult>;
  removeException(clinicianId: string, exceptionId: string): Promise<ChangeResult>;
  getSlots(clinicianId: string, date: string): Promise<string[]>;
};

export function createAvailabilityClient(
  getAccessToken: () => Promise<string>,
  baseUrl: string = import.meta.env.VITE_API_URL ?? '',
): AvailabilityClient {
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${await getAccessToken()}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const detail = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
      const message = Array.isArray(detail?.message) ? detail.message.join(', ') : detail?.message;
      throw new ApiError(response.status, message ?? `Request failed (${response.status})`);
    }
    return (await response.json()) as T;
  }

  const base = (id: string) => `/clinicians/${encodeURIComponent(id)}`;
  return {
    listClinicians: () => call('GET', '/clinicians'),
    getAvailability: (id) => call('GET', `${base(id)}/availability`),
    saveWeeklyHours: (id, days) => call('PUT', `${base(id)}/weekly-hours`, { days }),
    addException: (id, input) => call('POST', `${base(id)}/exceptions`, input),
    removeException: (id, exceptionId) => call('DELETE', `${base(id)}/exceptions/${encodeURIComponent(exceptionId)}`),
    getSlots: async (id, date) => (await call<{ slots: string[] }>('GET', `${base(id)}/slots?date=${date}`)).slots,
  };
}
