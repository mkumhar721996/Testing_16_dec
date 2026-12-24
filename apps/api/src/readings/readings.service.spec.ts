import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Clock } from './clock';
import { InMemoryReadingsRepository } from './in-memory-readings.repository';
import { ReadingsService } from './readings.service';

const NOW = new Date('2026-12-24T10:00:00Z');
const measuredAt = '2026-12-23T07:40:00Z';

class FixedClock extends Clock {
  now(): Date {
    return NOW;
  }
}

function setup() {
  const repo = new InMemoryReadingsRepository();
  return { repo, service: new ReadingsService(repo, new FixedClock()) };
}

describe('ReadingsService', () => {
  it.each([
    [{ type: 'weight', value: 72.4, unit: 'kg' }],
    [{ type: 'weight', value: 160.2, unit: 'lb' }],
    [{ type: 'glucose', value: 5.6, unit: 'mmol/L' }],
    [{ type: 'glucose', value: 104, unit: 'mg/dL' }],
    [{ type: 'activity', value: 45, unit: 'minutes' }],
  ])('saves and lists a reading %j', async (input) => {
    const { service } = setup();
    const saved = await service.create('A', { ...input, measuredAt });
    expect(saved).toMatchObject({ ...input, measuredAt: new Date(measuredAt) });
    const list = await service.list('A');
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ ...input, measuredAt: new Date(measuredAt) });
  });

  it('keeps the note, or null when none or blank', async () => {
    const { service } = setup();
    const base = { type: 'glucose', value: 5.6, unit: 'mmol/L', measuredAt };
    expect((await service.create('A', { ...base, note: 'Fasting' })).note).toBe('Fasting');
    expect((await service.create('A', base)).note).toBeNull();
    expect((await service.create('A', { ...base, note: '  ' })).note).toBeNull();
  });

  it('saves blood pressure as systolic, diastolic and mmHg', async () => {
    const { service } = setup();
    await service.create('A', { type: 'blood_pressure', systolic: 128, diastolic: 82, measuredAt });
    const [saved] = await service.list('A');
    expect(saved).toMatchObject({
      value: 128,
      valueSecondary: 82,
      unit: 'mmHg',
      measuredAt: new Date(measuredAt),
    });
  });

  it('refuses an invalid reading with the named field', async () => {
    const { service } = setup();
    await expect(service.create('A', { type: 'weight', unit: 'kg', measuredAt })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.create('A', { type: 'weight', unit: 'kg', measuredAt })).rejects.toMatchObject({
      response: { errors: [expect.objectContaining({ field: 'value' })] },
    });
  });

  it('lists only the caller own readings, newest first, filtered by type', async () => {
    const { service } = setup();
    await service.create('A', { type: 'weight', value: 70, unit: 'kg', measuredAt: '2026-12-01T08:00:00Z' });
    await service.create('A', { type: 'weight', value: 71, unit: 'kg', measuredAt: '2026-12-02T08:00:00Z' });
    await service.create('A', { type: 'glucose', value: 5, unit: 'mmol/L', measuredAt });
    await service.create('B', { type: 'weight', value: 99, unit: 'kg', measuredAt });
    expect((await service.list('A', 'weight')).map((r) => r.value)).toEqual([71, 70]);
    expect(await service.list('A')).toHaveLength(3);
  });

  describe('update, delete and ownership', () => {
    it('shows the changed value after an update', async () => {
      const { service } = setup();
      const { id } = await service.create('A', { type: 'weight', value: 72, unit: 'kg', measuredAt });
      await service.update(id, 'A', { value: 73 });
      expect((await service.list('A'))[0].value).toBe(73);
    });

    it('refuses an update by another patient', async () => {
      const { service } = setup();
      const { id } = await service.create('A', { type: 'weight', value: 72, unit: 'kg', measuredAt });
      await expect(service.update(id, 'B', { value: 1 })).rejects.toBeInstanceOf(ForbiddenException);
      expect((await service.list('A'))[0].value).toBe(72);
    });

    it('refuses a delete by another patient', async () => {
      const { service } = setup();
      const { id } = await service.create('A', { type: 'weight', value: 72, unit: 'kg', measuredAt });
      await expect(service.delete(id, 'B')).rejects.toBeInstanceOf(ForbiddenException);
      expect(await service.list('A')).toHaveLength(1);
    });

    it('validates an update against the stored type', async () => {
      const { service } = setup();
      const { id } = await service.create('A', { type: 'weight', value: 72, unit: 'kg', measuredAt });
      await expect(service.update(id, 'A', { unit: 'mmol/L' })).rejects.toBeInstanceOf(BadRequestException);
    });

    it('removes a deleted reading from the history', async () => {
      const { service } = setup();
      const { id } = await service.create('A', { type: 'weight', value: 72, unit: 'kg', measuredAt });
      await service.delete(id, 'A');
      expect(await service.list('A')).toEqual([]);
    });

    it('answers not found for an unknown id', async () => {
      const { service } = setup();
      await expect(service.delete('missing', 'A')).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.update('missing', 'A', { value: 1 })).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('retention', () => {
    it('hides readings older than 30 years and treats them as not found', async () => {
      const { service, repo } = setup();
      const old = await repo.insert({
        patientId: 'A',
        type: 'weight',
        value: 80,
        valueSecondary: null,
        unit: 'kg',
        measuredAt: new Date('1996-12-23T10:00:00Z'),
        note: null,
        source: 'web',
      });
      await service.create('A', { type: 'weight', value: 70, unit: 'kg', measuredAt: '1997-12-24T10:00:00Z' });
      const list = await service.list('A');
      expect(list.map((r) => r.value)).toEqual([70]);
      await expect(service.update(old.id, 'A', { value: 81 })).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.delete(old.id, 'A')).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
