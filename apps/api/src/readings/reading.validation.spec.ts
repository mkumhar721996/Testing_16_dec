import { validateReading } from './reading.validation';

const now = new Date('2026-12-24T10:00:00Z');
const measuredAt = '2026-12-24T08:00:00Z';

describe('validateReading', () => {
  it('accepts a complete weight reading', () => {
    const result = validateReading({ type: 'weight', value: 72.4, unit: 'kg', measuredAt, source: 'web' }, now);
    expect(result).toEqual({
      ok: true,
      value: {
        type: 'weight',
        value: 72.4,
        valueSecondary: null,
        unit: 'kg',
        measuredAt: new Date(measuredAt),
        note: null,
        source: 'web',
      },
    });
  });

  it('names a missing value', () => {
    expect(validateReading({ type: 'weight', unit: 'kg', measuredAt, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'value', code: 'missing' })],
    });
  });

  it('names a missing unit', () => {
    expect(validateReading({ type: 'weight', value: 70, measuredAt, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'unit', code: 'missing' })],
    });
  });

  it('names a measuredAt later than now as invalid', () => {
    const later = new Date(now.getTime() + 60_000).toISOString();
    expect(validateReading({ type: 'weight', value: 70, unit: 'kg', measuredAt: later, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'measuredAt', code: 'invalid' })],
    });
  });

  it('names a missing measuredAt', () => {
    expect(validateReading({ type: 'weight', value: 70, unit: 'kg', source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'measuredAt', code: 'missing' })],
    });
  });

  it('rejects a unit that does not belong to the type', () => {
    expect(validateReading({ type: 'weight', value: 70, unit: 'mg/dL', measuredAt, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'unit', code: 'invalid' })],
    });
  });

  it('names a missing systolic value for blood pressure', () => {
    expect(validateReading({ type: 'blood_pressure', diastolic: 80, measuredAt, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'systolic', code: 'missing' })],
    });
  });

  it('names a missing diastolic value for blood pressure', () => {
    expect(validateReading({ type: 'blood_pressure', systolic: 120, measuredAt, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'diastolic', code: 'missing' })],
    });
  });

  it('fixes the blood pressure unit to mmHg', () => {
    const result = validateReading(
      { type: 'blood_pressure', systolic: 128, diastolic: 82, measuredAt, source: 'mobile' },
      now,
    );
    expect(result).toMatchObject({ ok: true, value: { value: 128, valueSecondary: 82, unit: 'mmHg' } });
  });

  it('rejects an unknown type and a non-numeric value', () => {
    expect(validateReading({ type: 'steps' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'type', code: 'invalid' })],
    });
    expect(validateReading({ type: 'weight', value: 'abc', unit: 'kg', measuredAt, source: 'web' }, now)).toEqual({
      ok: false,
      errors: [expect.objectContaining({ field: 'value', code: 'invalid' })],
    });
  });

  it('stores a blank note as null and keeps a trimmed note', () => {
    const base = { type: 'weight', value: 70, unit: 'kg', measuredAt, source: 'web' };
    expect(validateReading({ ...base, note: '   ' }, now)).toMatchObject({ ok: true, value: { note: null } });
    expect(validateReading({ ...base, note: ' Fasting ' }, now)).toMatchObject({ ok: true, value: { note: 'Fasting' } });
  });
});
