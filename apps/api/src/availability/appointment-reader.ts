import { BookedAppointment } from './availability.types';

export const APPOINTMENT_READER = Symbol('APPOINTMENT_READER');

/** Read-only view of booked appointments; the booking story binds the real one. */
export interface AppointmentReader {
  listBooked(clinicianId: string): Promise<BookedAppointment[]>;
}

/** Default until appointments exist: nothing is booked. */
export class NoAppointmentsReader implements AppointmentReader {
  async listBooked(): Promise<BookedAppointment[]> {
    return [];
  }
}
