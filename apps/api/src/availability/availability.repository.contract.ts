import { AvailabilityRepository } from './availability.repository';

/** Shared behaviour every AvailabilityRepository implementation must show. */
export function runRepositoryContract(
  name: string,
  factory: () => Promise<{ repo: AvailabilityRepository; cleanup?: () => Promise<void> }>,
  describeFn: jest.Describe = describe,
): void {
  describeFn(`${name} (repository contract)`, () => {
    let repo: AvailabilityRepository;
    let cleanup: (() => Promise<void>) | undefined;

    beforeEach(async () => {
      ({ repo, cleanup } = await factory());
    });
    afterEach(async () => {
      await cleanup?.();
    });

    it('returns empty availability for an unknown clinician', async () => {
      expect(await repo.getAvailability('c1')).toEqual({ weeklyHours: [], exceptions: [] });
    });

    it('replaces weekly hours and round-trips the times', async () => {
      await repo.upsertClinician({ id: 'c1', name: 'Dr Priya Raman' });
      await repo.replaceWeeklyHours('c1', [
        { weekday: 3, startTime: '09:00', endTime: '10:00' },
        { weekday: 1, startTime: '08:30', endTime: '17:00' },
      ]);
      expect((await repo.getAvailability('c1')).weeklyHours).toEqual([
        { weekday: 1, startTime: '08:30', endTime: '17:00' },
        { weekday: 3, startTime: '09:00', endTime: '10:00' },
      ]);
      await repo.replaceWeeklyHours('c1', [{ weekday: 2, startTime: '09:00', endTime: '12:00' }]);
      expect((await repo.getAvailability('c1')).weeklyHours).toEqual([
        { weekday: 2, startTime: '09:00', endTime: '12:00' },
      ]);
    });

    it('adds and removes exceptions and round-trips the dates', async () => {
      await repo.upsertClinician({ id: 'c1', name: 'Dr Priya Raman' });
      const added = await repo.addException('c1', {
        type: 'leave',
        startDate: '2026-12-28',
        endDate: '2027-01-01',
        note: 'Winter break',
      });
      expect((await repo.getAvailability('c1')).exceptions).toEqual([
        { id: added.id, type: 'leave', startDate: '2026-12-28', endDate: '2027-01-01', note: 'Winter break' },
      ]);
      expect(await repo.removeException('c1', added.id)).toBe(true);
      expect(await repo.removeException('c1', added.id)).toBe(false);
      expect((await repo.getAvailability('c1')).exceptions).toEqual([]);
    });

    it('does not remove another clinician exception', async () => {
      await repo.upsertClinician({ id: 'c1', name: 'A' });
      await repo.upsertClinician({ id: 'c2', name: 'B' });
      const added = await repo.addException('c1', { type: 'other', startDate: '2026-12-28', endDate: '2026-12-28', note: '' });
      expect(await repo.removeException('c2', added.id)).toBe(false);
      expect((await repo.getAvailability('c1')).exceptions).toHaveLength(1);
    });

    it('lists and upserts clinicians', async () => {
      await repo.upsertClinician({ id: 'c2', name: 'Dr Samuel Adeyemi' });
      await repo.upsertClinician({ id: 'c1', name: 'Dr Priya Raman' });
      await repo.upsertClinician({ id: 'c1', name: 'Dr Priya R.' });
      expect(await repo.listClinicians()).toEqual([
        { id: 'c2', name: 'Dr Samuel Adeyemi' },
        { id: 'c1', name: 'Dr Priya R.' },
      ].sort((a, b) => a.name.localeCompare(b.name)));
      expect(await repo.getClinician('c1')).toEqual({ id: 'c1', name: 'Dr Priya R.' });
      expect(await repo.getClinician('zz')).toBeNull();
    });
  });
}
