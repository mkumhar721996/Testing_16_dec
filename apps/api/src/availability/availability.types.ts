export type Interval = { startTime: string; endTime: string };

export type WeeklyDay = Interval & { weekday: number };

export type ExceptionType = 'leave' | 'training' | 'other';

export type AvailabilityException = {
  id: string;
  type: ExceptionType;
  startDate: string;
  endDate: string;
  note: string;
};

export type NewException = Omit<AvailabilityException, 'id'>;

export type Availability = {
  weeklyHours: WeeklyDay[];
  exceptions: AvailabilityException[];
};

export type Clinician = { id: string; name: string };

export type BookedAppointment = {
  id: string;
  patientName: string;
  date: string;
  startTime: string;
  status: 'Booked';
};

export type ChangeResult = {
  availability: Availability;
  affectedAppointments: BookedAppointment[];
};
