import { vi } from 'vitest';
import type { FieldError, Reading } from '../readings/types';

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const sample = (over: Partial<Reading> = {}): Reading => ({
  id: 'r1',
  type: 'weight',
  value: 72.4,
  valueSecondary: null,
  unit: 'kg',
  measuredAt: '2026-12-23T07:40:00.000Z',
  note: null,
  source: 'mobile',
  ...over,
});

/** A stand-in for the Common API that follows its documented contract (apps/api/openapi.yaml). */
export function installFakeApi(initial: Reading[] = [], options: { status?: number } = {}) {
  const readings = [...initial];
  let nextId = 100;

  const validate = (body: Record<string, unknown>): FieldError[] => {
    const errors: FieldError[] = [];
    if (body.type === 'blood_pressure') {
      if (body.systolic === undefined) errors.push({ field: 'systolic', code: 'missing', message: 'Systolic value is required' });
      if (body.diastolic === undefined) errors.push({ field: 'diastolic', code: 'missing', message: 'Diastolic value is required' });
    } else {
      if (body.value === undefined) errors.push({ field: 'value', code: 'missing', message: 'Value is required' });
      if (!body.unit) errors.push({ field: 'unit', code: 'missing', message: 'Unit is required' });
    }
    if (typeof body.measuredAt === 'string' && new Date(body.measuredAt) > new Date()) {
      errors.push({
        field: 'measuredAt',
        code: 'invalid',
        message: "Date and time can't be in the future. Choose now or earlier",
      });
    }
    return errors;
  };

  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    if (options.status) return json(options.status, { message: 'refused' });
    const method = init.method ?? 'GET';
    const id = url.split('/readings/')[1];
    const body = init.body ? JSON.parse(init.body as string) : {};
    if (method === 'GET') return json(200, [...readings].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)));
    if (method === 'POST') {
      const errors = validate(body);
      if (errors.length) return json(400, { errors });
      const saved: Reading = {
        id: `r${nextId++}`,
        type: body.type,
        value: Number(body.value ?? body.systolic),
        valueSecondary: body.diastolic === undefined ? null : Number(body.diastolic),
        unit: body.type === 'blood_pressure' ? 'mmHg' : body.unit,
        measuredAt: body.measuredAt,
        note: body.note?.trim() ? body.note.trim() : null,
        source: body.source,
      };
      readings.push(saved);
      return json(201, saved);
    }
    const index = readings.findIndex((r) => r.id === id);
    if (method === 'PATCH') {
      const errors = validate({ ...readings[index], ...body, type: readings[index].type });
      if (errors.length) return json(400, { errors });
      readings[index] = { ...readings[index], value: Number(body.value ?? body.systolic), unit: body.unit ?? readings[index].unit, note: body.note?.trim() || null };
      return json(200, readings[index]);
    }
    readings.splice(index, 1);
    return json(204);
  });

  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, readings };
}
