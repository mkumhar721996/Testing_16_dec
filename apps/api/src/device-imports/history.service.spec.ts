import { HistoryService } from './history.service';
import { InMemoryReadingStore } from './in-memory.adapters';
import { ImportedReading } from './device-imports.types';

describe('HistoryService', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  const clock = { now: () => now };
  let store: InMemoryReadingStore;
  let history: HistoryService;

  const reading = (id: string, patientId: string, measuredAt: Date): ImportedReading => ({
    id,
    patientId,
    connectionId: 'c1',
    externalId: id,
    measurement: 'glucose',
    value: 5,
    unit: 'mmol/L',
    measuredAt,
    importedAt: now,
  });
  const ids = (rs: ImportedReading[]) => rs.map((r) => r.id);
  const yearsAgo = (years: number, extraDays = 0) => {
    const d = new Date(now);
    d.setUTCFullYear(d.getUTCFullYear() - years);
    d.setUTCDate(d.getUTCDate() - extraDays);
    return d;
  };

  beforeEach(() => {
    store = new InMemoryReadingStore();
    history = new HistoryService(store, clock);
  });

  it('AC2: a patient with no readings sees nothing, even when another patient has some', async () => {
    await store.save(reading('r1', 'p1', yearsAgo(1)));
    expect(await history.listImported('p-no-device')).toEqual([]);
  });

  it('AC1: shows a stored reading, newest first', async () => {
    await store.save(reading('old', 'p1', yearsAgo(2)));
    await store.save(reading('new', 'p1', yearsAgo(1)));
    expect(ids(await history.listImported('p1'))).toEqual(['new', 'old']);
  });

  it('AC7: shows a reading just under 30 years old, hides one older', async () => {
    await store.save(reading('recent', 'p1', yearsAgo(30, -1)));
    await store.save(reading('exact', 'p1', yearsAgo(30)));
    await store.save(reading('old', 'p1', yearsAgo(30, 1)));
    expect(ids(await history.listImported('p1'))).toEqual(['recent']);
  });
});
