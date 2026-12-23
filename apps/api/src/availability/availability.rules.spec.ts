import {
  affectedAppointments,
  effectiveIntervals,
  isCovered,
  isoWeekday,
  validateException,
  validateWeeklyHours,
} from './availability.rules';
import { Availability, BookedAppointment } from './availability.types';

const base: Availability = {
  weeklyHours: [
    { weekday: 1, startTime: '09:00', endTime: '17:00' },
    { weekday: 2, startTime: '09:00', endTime: '17:00' },
  ],
  exceptions: [],
};

const appt = (id: string, date: string, startTime: string): BookedAppointment => ({
  id,
  patientName: 'Amara Okafor',
  date,
  startTime,
  status: 'Booked',
});

describe('availability rules', () => {
  it('computes the ISO weekday', () => {
    expect(isoWeekday('2026-12-21')).toBe(1);
    expect(isoWeekday('2026-12-27')).toBe(7);
  });

  it('uses the weekly hours of the weekday', () => {
    expect(effectiveIntervals(base, '2026-12-21')).toEqual([{ startTime: '09:00', endTime: '17:00' }]);
    expect(effectiveIntervals(base, '2026-12-24')).toEqual([]);
  });

  it('removes hours on days inside an exception, bounds included', () => {
    const withLeave: Availability = {
      ...base,
      exceptions: [{ id: 'e1', type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: '' }],
    };
    expect(effectiveIntervals(withLeave, '2026-12-28')).toEqual([]);
    expect(effectiveIntervals(withLeave, '2027-01-01')).toEqual([]);
    expect(effectiveIntervals(withLeave, '2027-01-04')).toHaveLength(1);
  });

  it('knows whether a start time is covered', () => {
    expect(isCovered(base, { date: '2026-12-21', startTime: '16:30' })).toBe(true);
    expect(isCovered(base, { date: '2026-12-21', startTime: '17:00' })).toBe(false);
    expect(isCovered(base, { date: '2026-12-21', startTime: '08:30' })).toBe(false);
  });

  it('lists appointments covered before but not after a leave', () => {
    const after: Availability = {
      ...base,
      exceptions: [{ id: 'e1', type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: '' }],
    };
    const inside = appt('a1', '2026-12-29', '10:00');
    const outside = appt('a2', '2027-01-05', '10:00');
    expect(affectedAppointments(base, after, [inside, outside])).toEqual([inside]);
  });

  it('lists appointments covered before but not after reduced hours', () => {
    const after: Availability = {
      ...base,
      weeklyHours: [
        { weekday: 1, startTime: '09:00', endTime: '17:00' },
        { weekday: 2, startTime: '09:00', endTime: '10:00' },
      ],
    };
    const cut = appt('a1', '2026-12-22', '10:00');
    const kept = appt('a2', '2026-12-22', '09:30');
    expect(affectedAppointments(base, after, [cut, kept])).toEqual([cut]);
  });

  it('does not list appointments already outside the old hours', () => {
    const after: Availability = { ...base, weeklyHours: [] };
    expect(affectedAppointments(base, after, [appt('a1', '2026-12-23', '10:00')])).toEqual([]);
  });

  it('validates weekly hours', () => {
    expect(validateWeeklyHours([{ weekday: 1, startTime: '09:00', endTime: '17:00' }])).toBeNull();
    expect(validateWeeklyHours([{ weekday: 1, startTime: '09:10', endTime: '17:00' }])).not.toBeNull();
    expect(validateWeeklyHours([{ weekday: 1, startTime: '10:00', endTime: '09:00' }])).not.toBeNull();
    expect(validateWeeklyHours([{ weekday: 8, startTime: '09:00', endTime: '10:00' }])).not.toBeNull();
    expect(
      validateWeeklyHours([
        { weekday: 1, startTime: '09:00', endTime: '10:00' },
        { weekday: 1, startTime: '11:00', endTime: '12:00' },
      ]),
    ).not.toBeNull();
    expect(validateWeeklyHours('nope')).not.toBeNull();
  });

  it('validates exceptions', () => {
    const ok = { type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: 'x' };
    expect(validateException(ok)).toBeNull();
    expect(validateException({ ...ok, endDate: '2026-12-27' })).not.toBeNull();
    expect(validateException({ ...ok, type: 'holiday' })).not.toBeNull();
    expect(validateException({ ...ok, startDate: '2026-02-30' })).not.toBeNull();
  });
});
