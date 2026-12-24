import { NotFoundException } from '@nestjs/common';
import { ImportService } from './import.service';
import { HistoryService } from './history.service';
import { InMemoryConnectionStore, InMemoryReadingStore } from './in-memory.adapters';
import { DeviceConnection } from './device-imports.types';

describe('ImportService', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  const clock = { now: () => now };
  const validRaw = {
    externalId: 'ext-1',
    measurement: 'glucose',
    value: 5.4,
    unit: 'mmol/L',
    measuredAt: '2026-06-14T08:00:00Z',
  };
  let importSvc: ImportService;
  let history: HistoryService;
  let conn: DeviceConnection;
  let connections: InMemoryConnectionStore;

  beforeEach(async () => {
    connections = new InMemoryConnectionStore();
    const readings = new InMemoryReadingStore();
    importSvc = new ImportService(connections, readings, clock);
    history = new HistoryService(readings, clock);
    conn = await connections.save({
      id: 'c1',
      patientId: 'p1',
      kind: 'glucose_meter',
      provider: 'acme',
      connectedAt: now,
    });
  });

  it('AC1: a valid reading appears in history', async () => {
    const r = await importSvc.importReading('p1', conn.id, validRaw);
    expect(r.status).toBe('imported');
    expect(await history.listImported('p1')).toHaveLength(1);
  });

  it('AC5: the same reading delivered twice yields one entry', async () => {
    await importSvc.importReading('p1', conn.id, validRaw);
    expect((await importSvc.importReading('p1', conn.id, validRaw)).status).toBe('duplicate');
    expect(await history.listImported('p1')).toHaveLength(1);
  });

  it('AC5: same measurement under a new external id is a duplicate', async () => {
    await importSvc.importReading('p1', conn.id, validRaw);
    const r = await importSvc.importReading('p1', conn.id, { ...validRaw, externalId: 'ext-2' });
    expect(r.status).toBe('duplicate');
    expect(await history.listImported('p1')).toHaveLength(1);
  });

  it('AC5: a different value at the same time is not a duplicate', async () => {
    await importSvc.importReading('p1', conn.id, validRaw);
    const r = await importSvc.importReading('p1', conn.id, { ...validRaw, externalId: 'ext-2', value: 6 });
    expect(r.status).toBe('imported');
    expect(await history.listImported('p1')).toHaveLength(2);
  });

  it.each([
    ['non-numeric value', { value: 'abc' }],
    ['infinite value', { value: Infinity }],
    ['bad date', { measuredAt: 'not-a-date' }],
    ['future date', { measuredAt: '2026-06-16T00:00:00Z' }],
    ['unknown unit', { unit: 'furlongs' }],
    ['empty external id', { externalId: '' }],
  ])('AC6: %s is not stored', async (_name, override) => {
    const r = await importSvc.importReading('p1', conn.id, { ...validRaw, ...override });
    expect(r.status).toBe('failed');
    expect(await history.listImported('p1')).toEqual([]);
  });

  it('rejects a connection that is not the patient’s', async () => {
    await expect(importSvc.importReading('p2', conn.id, validRaw)).rejects.toBeInstanceOf(NotFoundException);
    expect(await history.listImported('p2')).toEqual([]);
  });
});
