import { Interval } from './availability.types';

export const SLOT_MINUTES = 30;

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function toTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Slot start times ("HH:mm") every 30 minutes, each slot wholly inside an interval. */
export function generateSlots(intervals: Interval[]): string[] {
  const slots: string[] = [];
  for (const { startTime, endTime } of intervals) {
    const end = toMinutes(endTime);
    for (let s = toMinutes(startTime); s + SLOT_MINUTES <= end; s += SLOT_MINUTES) {
      slots.push(toTime(s));
    }
  }
  return slots;
}
