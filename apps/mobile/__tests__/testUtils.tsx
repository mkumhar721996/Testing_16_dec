import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import CareRecordScreen from '../src/care-record/CareRecordScreen';
import type { Session } from '../src/auth/session';
import type { NoteView } from '../src/care-record/types';

export const patient = { id: 'p1', name: 'Maria Okafor', mrn: '004821', dateOfBirth: '1988-03-14' };

export const note = (over: Partial<NoteView> = {}): NoteView => ({
  id: 'n1',
  recordedAt: '2026-12-15T10:42:00Z',
  author: { id: 'dr-a', name: 'Dr. Priya Nair' },
  text: 'Cough',
  diagnoses: ['Bronchitis'],
  editedAt: null,
  canEdit: false,
  hasHistory: false,
  ...over,
});

export interface Stub {
  notes: NoteView[];
  careRecordStatus?: number;
  postStatus?: number;
  calls: { method: string; url: string; body?: any }[];
}

const json = (status: number, body: unknown) => Promise.resolve({ ok: status < 400, status, json: async () => body });

export function stubFetch(stub: Stub): void {
  (globalThis as any).fetch = jest.fn((url: string, init?: { method?: string; body?: string }) => {
    const path = url.replace('http://api.test', '');
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(init.body) : undefined;
    stub.calls.push({ method, url: path, body });
    if (method === 'GET' && path === '/patients/p1/care-record') {
      return stub.careRecordStatus ? json(stub.careRecordStatus, {}) : json(200, { patient, notes: stub.notes });
    }
    if (method === 'GET' && path === '/patients/p1') return json(200, patient);
    if (method === 'POST' && path === '/patients/p1/visit-notes') {
      if (stub.postStatus) return json(stub.postStatus, {});
      stub.notes = [note({ id: 'new', text: body.text, diagnoses: body.diagnoses, canEdit: true }), ...stub.notes];
      return json(201, stub.notes[0]);
    }
    return json(404, {});
  });
}

export async function open(role: Session['role'], stub: Stub): Promise<ReactTestRenderer.ReactTestRenderer> {
  stubFetch(stub);
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <CareRecordScreen
        patientId="p1"
        session={{ role, getAccessToken: async () => 'token' }}
        apiUrl="http://api.test"
      />,
    );
  });
  return renderer;
}

const pressable = (renderer: ReactTestRenderer.ReactTestRenderer, label: string) =>
  renderer.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];

export const rendered = (renderer: ReactTestRenderer.ReactTestRenderer): string => JSON.stringify(renderer.toJSON());

export const hasButton = (renderer: ReactTestRenderer.ReactTestRenderer, label: string): boolean =>
  pressable(renderer, label) !== undefined;

export async function press(renderer: ReactTestRenderer.ReactTestRenderer, label: string): Promise<void> {
  await ReactTestRenderer.act(async () => {
    pressable(renderer, label).props.onPress();
  });
}

export async function type(renderer: ReactTestRenderer.ReactTestRenderer, testID: string, value: string): Promise<void> {
  await ReactTestRenderer.act(async () => {
    renderer.root.findAll((n) => n.props.testID === testID && typeof n.props.onChangeText === 'function')[0].props.onChangeText(value);
  });
}
