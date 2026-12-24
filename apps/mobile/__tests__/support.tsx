import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Session, SessionProvider } from '../src/session';
import ReadingsScreen from '../src/readings/ReadingsScreen';
import type { FieldError, Reading } from '../src/readings/types';

export const sample = (over: Partial<Reading> = {}): Reading => ({
  id: 'r1',
  type: 'weight',
  value: 72.4,
  valueSecondary: null,
  unit: 'kg',
  measuredAt: '2026-12-23T07:40:00.000Z',
  note: null,
  source: 'web',
  ...over,
});

const reply = (status: number, body?: unknown) =>
  ({ ok: status < 400, status, json: async () => body }) as unknown as Response;

/** A stand-in for the Common API that follows its documented contract (apps/api/openapi.yaml). */
export function installFakeApi(initial: Reading[] = [], options: { status?: number } = {}) {
  const readings = [...initial];
  let nextId = 100;

  const validate = (body: Record<string, any>): FieldError[] => {
    const errors: FieldError[] = [];
    if (body.type === 'blood_pressure') {
      if (body.systolic === undefined) errors.push({ field: 'systolic', code: 'missing', message: 'Systolic value is required' });
      if (body.diastolic === undefined) errors.push({ field: 'diastolic', code: 'missing', message: 'Diastolic value is required' });
    } else {
      if (body.value === undefined) errors.push({ field: 'value', code: 'missing', message: 'Value is required' });
      if (!body.unit) errors.push({ field: 'unit', code: 'missing', message: 'Unit is required' });
    }
    if (typeof body.measuredAt === 'string' && new Date(body.measuredAt) > new Date()) {
      errors.push({ field: 'measuredAt', code: 'invalid', message: "Date and time can't be in the future. Choose now or earlier" });
    }
    return errors;
  };

  const fetchMock = jest.fn(async (url: string, init: RequestInit = {}) => {
    if (options.status) return reply(options.status, {});
    const method = init.method ?? 'GET';
    const id = url.split('/readings/')[1];
    const body = init.body ? JSON.parse(init.body as string) : {};
    if (method === 'GET') return reply(200, [...readings].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)));
    if (method === 'POST') {
      const errors = validate(body);
      if (errors.length) return reply(400, { errors });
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
      return reply(201, saved);
    }
    const index = readings.findIndex((r) => r.id === id);
    if (method === 'PATCH') {
      const current = readings[index];
      const merged = { type: current.type, value: current.value, systolic: current.value, diastolic: current.valueSecondary, unit: current.unit, ...body };
      const errors = validate(merged);
      if (errors.length) return reply(400, { errors });
      readings[index] = { ...current, value: Number(body.value ?? body.systolic ?? current.value), unit: body.unit ?? current.unit, note: body.note?.trim() || null };
      return reply(200, readings[index]);
    }
    readings.splice(index, 1);
    return reply(204);
  });

  (globalThis as any).fetch = fetchMock;
  return { fetchMock, readings };
}

export const patient: Session = { apiBaseUrl: 'http://api.test', accessToken: 'patient-token', role: 'patient' };

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

// Unmounting clears the toast timer, which would otherwise fire after the test ended.
afterEach(async () => {
  await ReactTestRenderer.act(async () => mounted.splice(0).forEach((r) => r.unmount()));
});

export async function renderScreen(session: Session = patient) {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <SessionProvider session={session}>
        <ReadingsScreen />
      </SessionProvider>,
    );
  });
  mounted.push(renderer);
  return renderer;
}

type Json = ReactTestRenderer.ReactTestRendererJSON | string;

const collect = (node: Json | Json[] | null): string => {
  if (node === null) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(collect).join(' ');
  return collect(node.children as Json[] | null);
};

/** All rendered text, props left out (a Modal's props are circular and cannot be stringified). */
export const text = (r: ReactTestRenderer.ReactTestRenderer) => collect(r.toJSON());

const withProp = (r: ReactTestRenderer.ReactTestRenderer, label: string, prop: string) =>
  r.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props[prop] === 'function')[0];

export const has = (r: ReactTestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll((n) => n.props.accessibilityLabel === label).length > 0;

export async function press(r: ReactTestRenderer.ReactTestRenderer, label: string) {
  const node = withProp(r, label, 'onPress');
  if (!node) throw new Error(`No pressable labelled "${label}"`);
  await ReactTestRenderer.act(async () => {
    node.props.onPress();
  });
}

export async function type(r: ReactTestRenderer.ReactTestRenderer, label: string, value: string) {
  const node = withProp(r, label, 'onChangeText');
  if (!node) throw new Error(`No input labelled "${label}"`);
  await ReactTestRenderer.act(async () => {
    node.props.onChangeText(value);
  });
}

export const flush = () => ReactTestRenderer.act(async () => {});
