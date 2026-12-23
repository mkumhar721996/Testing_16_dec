import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AppointmentReader } from './appointment-reader';
import { AvailabilityService } from './availability.service';
import { BookedAppointment } from './availability.types';
import { InMemoryAvailabilityRepository } from './in-memory-availability.repository';

const seeded = (): BookedAppointment[] => [
  { id: 'a1', patientName: 'Amara Okafor', date: '2026-12-29', startTime: '10:00', status: 'Booked' },
];

/** Throws on anything but listBooked, so the test fails if the service cancels or moves an appointment. */
function strictReader(store: BookedAppointment[], clinicianId = 'c1'): AppointmentReader {
  const reader: AppointmentReader = {
    listBooked: async (id) => (id === clinicianId ? store : []),
  };
  return new Proxy(reader, {
    get(target, prop) {
      if (prop !== 'listBooked') throw new Error(`service touched ${String(prop)}`);
      return target.listBooked;
    },
  });
}

const tuesdayDay = (endTime: string) => [
  { weekday: 1, startTime: '09:00', endTime: '17:00' },
  { weekday: 2, startTime: '09:00', endTime },
];

describe('AvailabilityService', () => {
  let store: BookedAppointment[];
  let service: AvailabilityService;

  beforeEach(async () => {
    store = seeded();
    const repo = new InMemoryAvailabilityRepository();
    service = new AvailabilityService(repo, strictReader(store));
    await service.setWeeklyHours('c1', tuesdayDay('17:00'));
    await service.setWeeklyHours('c2', tuesdayDay('17:00'));
  });

  it('shows the weekly hours that were set', async () => {
    expect((await service.getAvailability('c1')).weeklyHours).toEqual(tuesdayDay('17:00'));
  });

  it('lists an added exception', async () => {
    const { availability } = await service.addException('c1', {
      type: 'leave',
      startDate: '2026-12-28',
      endDate: '2027-01-01',
      note: 'Winter break',
    });
    expect(availability.exceptions).toEqual([expect.objectContaining({ type: 'leave', note: 'Winter break' })]);
  });

  it('keeps the appointment booked and returns it when a leave covers it', async () => {
    const copy = structuredClone(store);
    const result = await service.addException('c1', {
      type: 'leave',
      startDate: '2026-12-28',
      endDate: '2027-01-01',
      note: '',
    });
    expect(store).toEqual(copy);
    expect(result.affectedAppointments).toEqual(copy);
  });

  it('keeps the appointment booked and returns it when hours are reduced', async () => {
    const copy = structuredClone(store);
    const result = await service.setWeeklyHours('c1', tuesdayDay('10:00'));
    expect(store).toEqual(copy);
    expect(result.affectedAppointments).toEqual(copy);
  });

  it('does not list appointments outside the change', async () => {
    const result = await service.addException('c1', {
      type: 'leave',
      startDate: '2027-01-04',
      endDate: '2027-01-08',
      note: '',
    });
    expect(result.affectedAppointments).toEqual([]);
  });

  it("a change for another clinician does not touch this clinician's appointment", async () => {
    const result = await service.setWeeklyHours('c2', tuesdayDay('10:00'));
    expect(result.affectedAppointments).toEqual([]);
    expect(store).toEqual(seeded());
  });

  it('lists nothing affected when an exception is removed', async () => {
    const { availability } = await service.addException('c1', {
      type: 'leave',
      startDate: '2026-12-28',
      endDate: '2027-01-01',
      note: '',
    });
    const result = await service.removeException('c1', availability.exceptions[0].id);
    expect(result.availability.exceptions).toEqual([]);
    expect(result.affectedAppointments).toEqual([]);
    await expect(service.removeException('c1', 'missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects invalid input', async () => {
    await expect(service.setWeeklyHours('c1', [{ weekday: 1, startTime: '09:10', endTime: '10:00' }])).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.addException('c1', { type: 'leave', startDate: '2026-12-30', endDate: '2026-12-29', note: '' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('computes open slots without booked ones', async () => {
    await service.setWeeklyHours('c1', [{ weekday: 2, startTime: '09:00', endTime: '11:00' }]);
    expect(await service.getOpenSlots('c1', '2026-12-29')).toEqual(['09:00', '09:30', '10:30']);
    await expect(service.getOpenSlots('c1', 'nope')).rejects.toBeInstanceOf(BadRequestException);
  });
});
