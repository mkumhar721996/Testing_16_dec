import {
  FieldError,
  NewReadingInput,
  READING_SOURCES,
  READING_TYPES,
  ReadingSource,
  ReadingType,
} from './reading.types';

export type ValidationResult = { ok: true; value: NewReadingInput } | { ok: false; errors: FieldError[] };

export const UNITS: Record<ReadingType, readonly string[]> = {
  weight: ['kg', 'lb'],
  blood_pressure: ['mmHg'],
  glucose: ['mg/dL', 'mmol/L'],
  activity: ['minutes', 'steps'],
};

const isBlank = (v: unknown): boolean => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

function toNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') return Number(v);
  return Number.NaN;
}

export function validateReading(input: unknown, now: Date): ValidationResult {
  const body = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const errors: FieldError[] = [];
  const missing = (field: string, label: string) =>
    errors.push({ field, code: 'missing', message: `${label} is required` });
  const invalid = (field: string, message: string) => errors.push({ field, code: 'invalid', message });

  const type = body.type as ReadingType;
  if (!READING_TYPES.includes(type)) {
    invalid('type', 'Reading type must be weight, blood pressure, glucose or activity');
    return { ok: false, errors };
  }

  const amount = (field: string, label: string, raw: unknown): number => {
    if (isBlank(raw)) {
      missing(field, label);
      return Number.NaN;
    }
    const n = toNumber(raw);
    if (!Number.isFinite(n) || n <= 0) {
      invalid(field, `${label} must be a number above zero`);
      return Number.NaN;
    }
    return n;
  };

  let value: number;
  let valueSecondary: number | null = null;
  let unit: string;
  if (type === 'blood_pressure') {
    value = amount('systolic', 'Systolic value', body.systolic);
    valueSecondary = amount('diastolic', 'Diastolic value', body.diastolic);
    unit = 'mmHg';
  } else {
    value = amount('value', 'Value', body.value);
    unit = typeof body.unit === 'string' ? body.unit : '';
    if (isBlank(body.unit)) missing('unit', 'Unit');
    else if (!UNITS[type].includes(unit)) invalid('unit', `Unit must be ${UNITS[type].join(' or ')}`);
  }

  let measuredAt = new Date(Number.NaN);
  if (isBlank(body.measuredAt)) missing('measuredAt', 'Date and time');
  else {
    measuredAt = new Date(body.measuredAt as string);
    if (Number.isNaN(measuredAt.getTime())) invalid('measuredAt', 'Date and time are not valid');
    else if (measuredAt.getTime() > now.getTime())
      invalid('measuredAt', "Date and time can't be in the future. Choose now or earlier");
  }

  const source = isBlank(body.source) ? 'web' : (body.source as ReadingSource);
  if (!READING_SOURCES.includes(source)) invalid('source', 'Source must be web or mobile');

  if (body.note !== undefined && body.note !== null && typeof body.note !== 'string')
    invalid('note', 'Note must be text');

  if (errors.length > 0) return { ok: false, errors };

  const note = typeof body.note === 'string' && body.note.trim() !== '' ? body.note.trim() : null;
  return {
    ok: true,
    value: { type, value, valueSecondary, unit, measuredAt, note, source },
  };
}
