import { Inject, Injectable } from '@nestjs/common';
import { DoseDayPassedError, DoseNotFoundError } from './adherence.errors';
import { DoseView, HistoryEntry, Mark, Medication } from './adherence.types';
import { dateInZone } from './clock';
import { Clock, DoseMarkRepository, MedicationListPort } from './ports';

export const ADHERENCE_TIMEZONE = 'ADHERENCE_TIMEZONE';

const DOSE_ID = /^(.+):(\d{4}-\d{2}-\d{2}):(\d{2}:\d{2})$/;

@Injectable()
export class AdherenceService {
  constructor(
    @Inject(MedicationListPort) private readonly medications: MedicationListPort,
    @Inject(DoseMarkRepository) private readonly marks: DoseMarkRepository,
    @Inject(Clock) private readonly clock: Clock,
    @Inject(ADHERENCE_TIMEZONE) private readonly timeZone: string,
  ) {}

  listMedications(patientId: string): Promise<Medication[]> {
    return this.medications.listForPatient(patientId);
  }

  async dosesForDay(patientId: string, date: string): Promise<DoseView[]> {
    const today = this.todayDate();
    const meds = await this.medications.listForPatient(patientId);
    const doses: DoseView[] = [];
    for (const med of meds) {
      if (date < med.prescribedOn) continue;
      for (const time of med.times) {
        const id = `${med.id}:${date}:${time}`;
        const stored = await this.marks.find(patientId, id);
        doses.push({
          id,
          medicationId: med.id,
          name: med.name,
          strength: med.strength,
          scheduledDate: date,
          scheduledTime: time,
          mark: stored?.mark ?? null,
          markable: date >= today,
        });
      }
    }
    return doses.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  }

  async markDose(patientId: string, doseId: string, mark: Mark): Promise<void> {
    const parsed = DOSE_ID.exec(doseId);
    if (!parsed) throw new DoseNotFoundError();
    const [, medicationId, date, time] = parsed;
    const dose = (await this.dosesForDay(patientId, date)).find(
      (d) => d.medicationId === medicationId && d.scheduledTime === time,
    );
    if (!dose) throw new DoseNotFoundError();
    if (!dose.markable) throw new DoseDayPassedError();
    await this.marks.upsert({
      patientId,
      doseId: dose.id,
      scheduledDate: date,
      scheduledTime: time,
      medicationName: dose.name,
      strength: dose.strength,
      mark,
      markedAt: this.clock.now(),
    });
  }

  /** The patient's own marks, newest first. Nothing is cut off by age (30-year retention). */
  async history(patientId: string): Promise<HistoryEntry[]> {
    const marks = await this.marks.listForPatient(patientId);
    return marks
      .map(({ doseId, scheduledDate, scheduledTime, medicationName, strength, mark }) => ({
        doseId,
        scheduledDate,
        scheduledTime,
        medicationName,
        strength,
        mark,
      }))
      .sort((a, b) =>
        `${b.scheduledDate} ${b.scheduledTime}`.localeCompare(`${a.scheduledDate} ${a.scheduledTime}`),
      );
  }

  /** Today's calendar date in the configured timezone. */
  todayDate(): string {
    return dateInZone(this.clock.now(), this.timeZone);
  }
}
