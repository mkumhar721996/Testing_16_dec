import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClinicalBackgroundPage } from './ClinicalBackgroundPage';
import type { ClinicalBackgroundRecord, Entry } from './types';

const patientId = '11111111-1111-4111-8111-111111111111';

const entry = (over: Partial<Entry>): Entry => ({
  id: 'x',
  patientId,
  category: 'history',
  name: 'Appendectomy',
  status: 'Past',
  detail: 'Laparoscopic.',
  updatedById: 'clin-a',
  updatedByName: 'Dr Samuel Brandt',
  updatedAt: '2024-03-14T09:00:00.000Z',
  ...over,
});

const seed = (): Entry[] => [
  entry({ id: 'h1' }),
  entry({ id: 'a1', category: 'allergies', name: 'Penicillin', status: 'Severe', detail: 'Hives.' }),
  entry({ id: 'c1', category: 'conditions', name: 'Asthma', status: 'Managed', detail: 'Seasonal.' }),
];

type Reply = { status: number; body?: unknown };
interface Backend {
  record: ClinicalBackgroundRecord;
  get: () => Reply;
  write?: (method: string, body: Record<string, unknown>) => Reply | undefined;
  refuse?: boolean;
}

const clinicianRecord = (entries: Entry[] = seed()): ClinicalBackgroundRecord => ({
  patientDisplayName: 'Marcus Delaney',
  version: 3,
  entries,
  permissions: { canEdit: true, canExport: false, canDelete: false },
});

let backend: Backend;
let fetchMock: ReturnType<typeof vi.fn>;

const json = (reply: Reply) =>
  new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
    status: reply.status,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  backend = { record: clinicianRecord(), get: () => ({ status: 200, body: backend.record }) };
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (url.endsWith('/export') || method === 'DELETE') return json({ status: 403, body: { message: 'no' } });
    if (method === 'GET') return json(backend.get());
    const body = JSON.parse(String(init?.body));
    const custom = backend.write?.(method, body);
    if (custom) return json(custom);
    const record = backend.record;
    if (method === 'POST') {
      const saved = entry({ id: 'new', category: body.category, name: body.name, status: body.status, detail: body.detail, updatedByName: 'Dr Amara Okafor' });
      backend.record = { ...record, version: record.version + 1, entries: [...record.entries, saved] };
      return json({ status: 201, body: { entry: saved, version: record.version + 1 } });
    }
    const id = url.split('/').pop();
    const target = record.entries.find((e) => e.id === id)!;
    const saved = { ...target, name: body.name, status: body.status, detail: body.detail };
    backend.record = { ...record, version: record.version + 1, entries: record.entries.map((e) => (e.id === id ? saved : e)) };
    return json({ status: 200, body: { entry: saved, version: record.version + 1 } });
  });
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const open = () =>
  render(<ClinicalBackgroundPage patientId={patientId} getAccessToken={async () => 'fake-token'} />);

const writes = () => fetchMock.mock.calls.filter(([, init]) => init?.method && init.method !== 'GET');

describe('ClinicalBackgroundPage', () => {
  it('AC1: a clinician adds an entry and the new row shows', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Add entry' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Tonsillectomy' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    expect(await screen.findByText('Tonsillectomy')).toBeInTheDocument();
    expect(screen.getByText('Entry added')).toBeInTheDocument();
    const post = writes()[0];
    expect(JSON.parse(String(post[1].body))).toMatchObject({ category: 'history', name: 'Tonsillectomy', expectedVersion: 3 });
    expect(post[1].headers.Authorization).toBe('Bearer fake-token');
  });

  it('AC1: an empty name shows the error and sends no request', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Add entry' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    expect(screen.getByText('Enter a name for the entry.')).toBeInTheDocument();
    expect(writes()).toHaveLength(0);
  });

  it('AC2: editing keeps the section fixed and shows the changed value', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Penicillin' }));
    expect(screen.getByLabelText('Section')).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Severity'), { target: { value: 'Moderate' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    expect(await screen.findByText('Entry updated')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Moderate')).toBeInTheDocument());
  });

  it('AC3: a patient sees the section headings and every entry', async () => {
    backend.record = { ...clinicianRecord(), permissions: { canEdit: false, canExport: false, canDelete: false } };
    open();
    for (const heading of ['Medical history', 'Allergies', 'Conditions']) {
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    }
    for (const name of ['Appendectomy', 'Penicillin', 'Asthma']) expect(screen.getByText(name)).toBeInTheDocument();
  });

  it('AC4: a patient has no add or edit control', async () => {
    backend.record = { ...clinicianRecord(), permissions: { canEdit: false, canExport: false, canDelete: false } };
    open();
    await screen.findByText('Penicillin');
    expect(screen.queryByRole('button', { name: 'Add entry' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Edit / })).not.toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Your care team keeps these entries up to date');
  });

  it('AC7: a refused export shows an alert that takes focus', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Export entries' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Export refused.');
    await waitFor(() => expect(alert).toHaveFocus());
  });

  it('AC7: a refused delete shows an alert that takes focus', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete Penicillin' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Deletion refused.');
    await waitFor(() => expect(alert).toHaveFocus());
    expect(screen.getByText('Penicillin')).toBeInTheDocument();
  });

  it('AC8: a stale save shows the conflict and Reload record refetches', async () => {
    backend.write = () => ({
      status: 409,
      body: { code: 'STALE_RECORD', lastUpdatedByName: 'Dr Samuel Brandt', lastUpdatedAt: '2026-12-22T09:42:00.000Z' },
    });
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit Asthma' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save entry' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your change was not saved.');
    expect(alert).toHaveTextContent('Dr Samuel Brandt');
    const gets = () => fetchMock.mock.calls.filter(([, init]) => !init?.method || init.method === 'GET').length;
    const before = gets();
    fireEvent.click(within(alert).getByRole('button', { name: 'Reload record' }));
    await waitFor(() => expect(gets()).toBe(before + 1));
    await waitFor(() => expect(screen.queryByText('Your change was not saved.')).not.toBeInTheDocument());
  });

  it('shows skeleton rows while loading', () => {
    backend.get = () => ({ status: 200, body: backend.record });
    const { container } = open();
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows an error with Retry that refetches', async () => {
    let fail = true;
    backend.get = () => (fail ? { status: 500 } : { status: 200, body: backend.record });
    open();
    expect(await screen.findByText("We couldn't load the clinical background.")).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Penicillin')).toBeInTheDocument();
  });

  it('shows no access for a 403', async () => {
    backend.get = () => ({ status: 403 });
    open();
    expect(await screen.findByText("You can't see this record.")).toBeInTheDocument();
    expect(screen.getByText('No entries to show')).toBeInTheDocument();
  });

  it('shows the empty state with a first-entry action for clinicians only', async () => {
    backend.record = clinicianRecord([]);
    const { unmount } = open();
    expect(await screen.findByText('No history, allergies or conditions recorded')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add the first entry' })).toBeInTheDocument();
    unmount();
    backend.record = { ...clinicianRecord([]), permissions: { canEdit: false, canExport: false, canDelete: false } };
    open();
    await screen.findByText('No history, allergies or conditions recorded');
    expect(screen.queryByRole('button', { name: 'Add the first entry' })).not.toBeInTheDocument();
  });
});
