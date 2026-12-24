import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { InMemoryTargetRangeStore } from './in-memory-target-range.store';
import { PatientAssignments } from './target-range.types';
import { TargetRangesService } from './target-ranges.service';

describe('TargetRangesService', () => {
  let store: InMemoryTargetRangeStore;
  let sender: { send: jest.Mock };
  let assignments: PatientAssignments;
  let service: TargetRangesService;
  const assigned: Record<string, string[]> = { p1: ['c1'] };

  beforeEach(() => {
    store = new InMemoryTargetRangeStore();
    sender = { send: jest.fn().mockResolvedValue(undefined) };
    assignments = {
      isAssigned: async (c, p) => (assigned[p] ?? []).includes(c),
      clinicianIdsFor: async (p) => assigned[p] ?? [],
    };
    service = new TargetRangesService(assignments, store, sender);
  });

  const withRange = () => service.setTargetRange('c1', 'p1', 'glucose', { min: 70, max: 140 });
  const record = (value: number) =>
    service.onReadingRecorded({ patientId: 'p1', measurement: 'glucose', value });

  it('AC1 saves the range for the patient and measurement', async () => {
    await withRange();
    expect(await store.find('p1', 'glucose')).toEqual({
      patientId: 'p1',
      measurement: 'glucose',
      min: 70,
      max: 140,
    });
  });

  it.each([141, 69])('AC2 alerts for outside value %d', async (value) => {
    await withRange();
    await record(value);
    expect(sender.send).toHaveBeenCalledTimes(1);
  });

  it('AC3 sends nothing inside the range', async () => {
    await withRange();
    await record(100);
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('AC3 sends nothing when no range is set', async () => {
    await service.onReadingRecorded({ patientId: 'p1', measurement: 'weight', value: 1000 });
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('AC4 rejects an unassigned clinician', async () => {
    await expect(
      service.setTargetRange('c2', 'p1', 'glucose', { min: 70, max: 140 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(await store.find('p1', 'glucose')).toBeUndefined();
  });

  it.each([70, 140])('AC5 sends nothing at the limit %d', async (value) => {
    await withRange();
    await record(value);
    expect(sender.send).not.toHaveBeenCalled();
  });

  it.each([{ min: 70 }, { max: 140 }])('AC6 rejects one bound only %j', async (bounds) => {
    await expect(service.setTargetRange('c1', 'p1', 'glucose', bounds)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(await store.find('p1', 'glucose')).toBeUndefined();
  });

  it('AC7 alerts every assigned clinician', async () => {
    assigned.p1 = ['c1', 'c2'];
    try {
      await withRange();
      await record(200);
      expect(sender.send.mock.calls.map(([id]) => id).sort()).toEqual(['c1', 'c2']);
    } finally {
      assigned.p1 = ['c1'];
    }
  });
});
