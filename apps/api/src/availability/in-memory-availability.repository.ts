import { randomUUID } from 'crypto';
import { AvailabilityRepository } from './availability.repository';
import { Availability, AvailabilityException, Clinician, NewException, WeeklyDay } from './availability.types';

export class InMemoryAvailabilityRepository implements AvailabilityRepository {
  private readonly clinicians = new Map<string, Clinician>();
  private readonly weekly = new Map<string, WeeklyDay[]>();
  private readonly exceptions = new Map<string, AvailabilityException[]>();

  async getClinician(id: string): Promise<Clinician | null> {
    const found = this.clinicians.get(id);
    return found ? { ...found } : null;
  }

  async upsertClinician(clinician: Clinician): Promise<void> {
    this.clinicians.set(clinician.id, { ...clinician });
  }

  async listClinicians(): Promise<Clinician[]> {
    return [...this.clinicians.values()].map((c) => ({ ...c })).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getAvailability(clinicianId: string): Promise<Availability> {
    const weeklyHours = (this.weekly.get(clinicianId) ?? []).map((d) => ({ ...d })).sort((a, b) => a.weekday - b.weekday);
    const exceptions = (this.exceptions.get(clinicianId) ?? [])
      .map((e) => ({ ...e }))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return { weeklyHours, exceptions };
  }

  async replaceWeeklyHours(clinicianId: string, days: WeeklyDay[]): Promise<void> {
    this.weekly.set(clinicianId, days.map((d) => ({ ...d })));
  }

  async addException(clinicianId: string, input: NewException): Promise<AvailabilityException> {
    const created: AvailabilityException = { id: randomUUID(), ...input };
    this.exceptions.set(clinicianId, [...(this.exceptions.get(clinicianId) ?? []), created]);
    return { ...created };
  }

  async removeException(clinicianId: string, exceptionId: string): Promise<boolean> {
    const list = this.exceptions.get(clinicianId) ?? [];
    const next = list.filter((e) => e.id !== exceptionId);
    this.exceptions.set(clinicianId, next);
    return next.length !== list.length;
  }
}
