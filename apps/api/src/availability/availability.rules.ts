import { Availability, BookedAppointment, Interval } from './availability.types';
import { SLOT_MINUTES, toMinutes } from './slots';

const TIME = /^([01]\d|2[0-3]):(00|30)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EXCEPTION_TYPES = ['leave', 'training', 'other'];

export function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  return new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

/** ISO weekday: Monday 1 ... Sunday 7. */
export function isoWeekday(date: string): number {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

export function effectiveIntervals(availability: Availability, date: string): Interval[] {
  const onException = availability.exceptions.some((e) => e.startDate <= date && date <= e.endDate);
  if (onException) return [];
  const weekday = isoWeekday(date);
  return availability.weeklyHours
    .filter((d) => d.weekday === weekday)
    .map(({ startTime, endTime }) => ({ startTime, endTime }));
}

export function isCovered(availability: Availability, slot: { date: string; startTime: string }): boolean {
  const start = toMinutes(slot.startTime);
  return effectiveIntervals(availability, slot.date).some(
    (i) => toMinutes(i.startTime) <= start && start + SLOT_MINUTES <= toMinutes(i.endTime),
  );
}

/** Booked appointments the old availability covered and the new one does not. Never changes them. */
export function affectedAppointments(
  before: Availability,
  after: Availability,
  appointments: BookedAppointment[],
): BookedAppointment[] {
  return appointments.filter((a) => isCovered(before, a) && !isCovered(after, a));
}

export function validateWeeklyHours(days: unknown): string | null {
  if (!Array.isArray(days)) return 'days must be a list';
  const seen = new Set<number>();
  for (const d of days) {
    if (typeof d !== 'object' || d === null) return 'each day must be an object';
    const { weekday, startTime, endTime } = d as Record<string, unknown>;
    if (!Number.isInteger(weekday) || (weekday as number) < 1 || (weekday as number) > 7) {
      return 'weekday must be 1 to 7';
    }
    if (seen.has(weekday as number)) return 'only one interval per weekday';
    seen.add(weekday as number);
    if (typeof startTime !== 'string' || !TIME.test(startTime)) return 'startTime must be HH:mm on a 30-minute boundary';
    if (typeof endTime !== 'string' || !TIME.test(endTime)) return 'endTime must be HH:mm on a 30-minute boundary';
    if (startTime >= endTime) return 'startTime must be before endTime';
  }
  return null;
}

export function validateException(input: unknown): string | null {
  if (typeof input !== 'object' || input === null) return 'body must be an object';
  const { type, startDate, endDate, note } = input as Record<string, unknown>;
  if (typeof type !== 'string' || !EXCEPTION_TYPES.includes(type)) return 'type must be leave, training or other';
  if (!isValidDate(startDate)) return 'startDate must be YYYY-MM-DD';
  if (!isValidDate(endDate)) return 'endDate must be YYYY-MM-DD';
  if (endDate < startDate) return 'endDate must not be before startDate';
  if (note !== undefined && typeof note !== 'string') return 'note must be text';
  return null;
}
