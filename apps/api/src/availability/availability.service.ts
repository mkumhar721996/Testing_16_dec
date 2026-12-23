import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentReader, APPOINTMENT_READER } from './appointment-reader';
import {
  affectedAppointments,
  effectiveIntervals,
  isValidDate,
  validateException,
  validateWeeklyHours,
} from './availability.rules';
import { AVAILABILITY_REPOSITORY, AvailabilityRepository } from './availability.repository';
import { Availability, ChangeResult, Clinician, NewException, WeeklyDay } from './availability.types';
import { generateSlots } from './slots';

@Injectable()
export class AvailabilityService {
  constructor(
    @Inject(AVAILABILITY_REPOSITORY) private readonly repo: AvailabilityRepository,
    @Inject(APPOINTMENT_READER) private readonly appointments: AppointmentReader,
  ) {}

  getAvailability(clinicianId: string): Promise<Availability> {
    return this.repo.getAvailability(clinicianId);
  }

  listClinicians(): Promise<Clinician[]> {
    return this.repo.listClinicians();
  }

  getClinician(id: string): Promise<Clinician | null> {
    return this.repo.getClinician(id);
  }

  upsertClinician(clinician: Clinician): Promise<void> {
    return this.repo.upsertClinician(clinician);
  }

  async setWeeklyHours(clinicianId: string, days: unknown): Promise<ChangeResult> {
    const problem = validateWeeklyHours(days);
    if (problem) throw new BadRequestException(problem);
    const before = await this.repo.getAvailability(clinicianId);
    await this.repo.replaceWeeklyHours(
      clinicianId,
      (days as WeeklyDay[]).map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime })),
    );
    return this.result(clinicianId, before);
  }

  async addException(clinicianId: string, input: unknown): Promise<ChangeResult> {
    const problem = validateException(input);
    if (problem) throw new BadRequestException(problem);
    const { type, startDate, endDate, note } = input as NewException;
    const before = await this.repo.getAvailability(clinicianId);
    await this.repo.addException(clinicianId, { type, startDate, endDate, note: note ?? '' });
    return this.result(clinicianId, before);
  }

  async removeException(clinicianId: string, exceptionId: string): Promise<ChangeResult> {
    if (!(await this.repo.removeException(clinicianId, exceptionId))) throw new NotFoundException('Exception not found');
    // Removing an exception only opens hours up again, so nothing can fall outside them.
    return { availability: await this.repo.getAvailability(clinicianId), affectedAppointments: [] };
  }

  async getOpenSlots(clinicianId: string, date: string): Promise<string[]> {
    if (!isValidDate(date)) throw new BadRequestException('date must be YYYY-MM-DD');
    const availability = await this.repo.getAvailability(clinicianId);
    const booked = (await this.appointments.listBooked(clinicianId))
      .filter((a) => a.date === date)
      .map((a) => a.startTime);
    return generateSlots(effectiveIntervals(availability, date)).filter((s) => !booked.includes(s));
  }

  /** Reads the booked appointments only to list those the change leaves uncovered; never alters them. */
  private async result(clinicianId: string, before: Availability): Promise<ChangeResult> {
    const availability = await this.repo.getAvailability(clinicianId);
    const booked = await this.appointments.listBooked(clinicianId);
    return { availability, affectedAppointments: affectedAppointments(before, availability, booked) };
  }
}
