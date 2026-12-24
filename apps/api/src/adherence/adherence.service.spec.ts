import { AdherenceService } from './adherence.service';
import { DoseDayPassedError, DoseNotFoundError } from './adherence.errors';
import { addDays, addYears } from './clock';
import { InMemoryDoseMarkRepository } from './in-memory-dose-mark.repository';
import { Medication } from './adherence.types';
import { Clock } from './ports';

const today = '2026-12-24';
const yesterday = '2026-12-23';

const metformin: Medication = {
  id: 'm1',
  name: 'Metformin',
  strength: '500 mg',
  times: ['08:00', '19:00'],
  prescribedOn: '2024-03-12',
};

class FixedClock extends Clock {
  constructor(public current: Date) {
    super();
  }
  now(): Date {
    return this.current;
  }
}

function setup(meds: Medication[], at = '2026-12-24T10:00:00Z') {
  const clock = new FixedClock(new Date(at));
  const repo = new InMemoryDoseMarkRepository();
  const svc = new AdherenceService({ listForPatient: async () => meds }, repo, clock, 'UTC');
  return { svc, repo, clock };
}

describe('AdherenceService', () => {
  it('shows a dose as taken after the patient marks it taken (AC1)', async () => {
    const { svc } = setup([metformin]);
    await svc.markDose('p1', `m1:${today}:08:00`, 'taken');
    const doses = await svc.dosesForDay('p1', today);
    expect(doses.find((d) => d.scheduledTime === '08:00')!.mark).toBe('taken');
  });

  it('shows a dose as missed after the patient marks it missed (AC2)', async () => {
    const { svc } = setup([metformin]);
    await svc.markDose('p1', `m1:${today}:08:00`, 'missed');
    const doses = await svc.dosesForDay('p1', today);
    expect(doses.find((d) => d.scheduledTime === '08:00')!.mark).toBe('missed');
  });

  it('leaves the sibling dose unmarked (AC3)', async () => {
    const { svc } = setup([metformin]);
    await svc.markDose('p1', `m1:${today}:08:00`, 'taken');
    const doses = await svc.dosesForDay('p1', today);
    expect(doses.find((d) => d.scheduledTime === '19:00')!.mark).toBeNull();
  });

  it('returns no doses for an empty list (AC5)', async () => {
    const { svc } = setup([]);
    expect(await svc.dosesForDay('p1', today)).toEqual([]);
  });

  it('keeps marks of one patient out of another patient doses and history (AC6)', async () => {
    const { svc } = setup([metformin]);
    await svc.markDose('p1', `m1:${today}:08:00`, 'taken');
    await svc.markDose('p1', `m1:${today}:19:00`, 'missed');
    await svc.markDose('p2', `m1:${today}:08:00`, 'taken');
    const hist = await svc.history('p1');
    expect(hist).toHaveLength(2);
    expect(hist.every((h) => h.mark === 'taken' || h.mark === 'missed')).toBe(true);
    const other = await svc.dosesForDay('p3', today);
    expect(other.every((d) => d.mark === null)).toBe(true);
  });

  it('orders history newest first and carries medication name and strength (AC6)', async () => {
    const { svc } = setup([metformin]);
    await svc.markDose('p1', `m1:${today}:08:00`, 'taken');
    await svc.markDose('p1', `m1:${today}:19:00`, 'missed');
    const hist = await svc.history('p1');
    expect(hist.map((h) => h.scheduledTime)).toEqual(['19:00', '08:00']);
    expect(hist[0]).toMatchObject({ medicationName: 'Metformin', strength: '500 mg' });
  });

  it('changes a taken mark to missed (AC9)', async () => {
    const { svc } = setup([metformin]);
    const id = `m1:${today}:08:00`;
    await svc.markDose('p1', id, 'taken');
    await svc.markDose('p1', id, 'missed');
    const doses = await svc.dosesForDay('p1', today);
    expect(doses.find((d) => d.id === id)!.mark).toBe('missed');
    expect(await svc.history('p1')).toHaveLength(1);
  });

  it('refuses to mark a dose whose day has passed (AC10)', async () => {
    const { svc } = setup([metformin]);
    await expect(svc.markDose('p1', `m1:${yesterday}:08:00`, 'taken')).rejects.toBeInstanceOf(
      DoseDayPassedError,
    );
    const doses = await svc.dosesForDay('p1', yesterday);
    expect(doses[0].mark).toBeNull();
    expect(doses[0].markable).toBe(false);
  });

  it('keeps today markable at 23:59 and locks it at 00:00 next day (AC10)', async () => {
    const { svc, clock } = setup([metformin], '2026-12-24T23:59:00Z');
    const id = `m1:${today}:08:00`;
    await svc.markDose('p1', id, 'taken');
    clock.current = new Date('2026-12-25T00:00:00Z');
    await expect(svc.markDose('p1', id, 'missed')).rejects.toBeInstanceOf(DoseDayPassedError);
    const doses = await svc.dosesForDay('p1', today);
    expect(doses[0]).toMatchObject({ mark: 'taken', markable: false });
  });

  it('uses the configured timezone for the end of the day (AC10)', async () => {
    const clock = new FixedClock(new Date('2026-12-24T23:30:00Z'));
    const svc = new AdherenceService(
      { listForPatient: async () => [metformin] },
      new InMemoryDoseMarkRepository(),
      clock,
      'Asia/Tokyo',
    );
    // 23:30 UTC is already 25 December in Tokyo, so 24 December is locked.
    await expect(svc.markDose('p1', `m1:${today}:08:00`, 'taken')).rejects.toBeInstanceOf(
      DoseDayPassedError,
    );
  });

  it('rejects a dose that is not in the patient schedule', async () => {
    const { svc } = setup([metformin]);
    await expect(svc.markDose('p1', `m9:${today}:08:00`, 'taken')).rejects.toBeInstanceOf(
      DoseNotFoundError,
    );
    await expect(svc.markDose('p1', `m1:${today}:09:00`, 'taken')).rejects.toBeInstanceOf(
      DoseNotFoundError,
    );
    await expect(svc.markDose('p1', 'garbage', 'taken')).rejects.toBeInstanceOf(DoseNotFoundError);
  });

  it('shows a record dated 29 years ago in the history (AC11)', async () => {
    const { svc, repo } = setup([]);
    const old = addYears(today, -29);
    await repo.upsert({
      patientId: 'p1',
      doseId: `m0:${old}:09:00`,
      scheduledDate: old,
      scheduledTime: '09:00',
      medicationName: 'Enalapril',
      strength: '5 mg',
      mark: 'taken',
      markedAt: new Date(`${old}T09:00:00Z`),
    });
    expect(await svc.history('p1')).toContainEqual(
      expect.objectContaining({ scheduledDate: old, mark: 'taken' }),
    );
  });

  it('addDays and addYears work on calendar dates', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addYears('2026-12-24', -29)).toBe('1997-12-24');
  });
});
