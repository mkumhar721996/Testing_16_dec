import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CareRecordPage } from './CareRecordPage';
import type { Session } from '../auth/session';
import type { NoteView } from './types';

const patient = { id: 'p1', name: 'Maria Okafor', mrn: '004821', dateOfBirth: '1988-03-14' };

const note = (over: Partial<NoteView> = {}): NoteView => ({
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

interface Stub {
  notes: NoteView[];
  careRecordStatus?: number;
  postStatus?: number;
  calls: { method: string; url: string; body?: unknown }[];
}

const json = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

function stubFetch(stub: Stub) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input).replace('http://api.test', '');
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    stub.calls.push({ method, url, body });
    if (method === 'GET' && url === '/patients/p1/care-record') {
      if (stub.careRecordStatus) return json(stub.careRecordStatus, { message: 'no' });
      return json(200, { patient, notes: stub.notes });
    }
    if (method === 'GET' && url === '/patients/p1') return json(200, patient);
    if (method === 'POST' && url === '/patients/p1/visit-notes') {
      if (stub.postStatus) return json(stub.postStatus, { message: 'no' });
      stub.notes = [note({ id: 'new', text: body.text, diagnoses: body.diagnoses, canEdit: true }), ...stub.notes];
      return json(201, stub.notes[0]);
    }
    if (method === 'PUT' && url === '/visit-notes/n1') {
      stub.notes = stub.notes.map((n) =>
        n.id === 'n1' ? { ...n, text: body.text, diagnoses: body.diagnoses, editedAt: '2026-12-16T09:00:00Z', hasHistory: true } : n,
      );
      return json(200, stub.notes[0]);
    }
    if (method === 'GET' && url === '/visit-notes/n1/history') {
      return json(200, { versions: [{ version: 1, text: 'original text', diagnoses: [], savedAt: '2026-12-15T10:42:00Z' }] });
    }
    return json(404, {});
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const session = (role: Session['role']): Session => ({ role, getAccessToken: async () => 'token' });

function open(role: Session['role'], stub: Stub) {
  stubFetch(stub);
  return render(<CareRecordPage patientId="p1" session={session(role)} apiUrl="http://api.test" />);
}

describe('CareRecordPage', () => {
  let stub: Stub;
  beforeEach(() => {
    stub = { notes: [], calls: [] };
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('AC1/AC9: a doctor records a note with diagnoses and sees it', async () => {
    open('doctor', stub);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Record visit note' }))[0]);
    fireEvent.change(screen.getByLabelText('Visit note (required)'), { target: { value: 'Cough' } });
    fireEvent.change(screen.getByLabelText('Diagnoses (optional)'), { target: { value: 'Bronchitis\n\n Asthma ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save visit note' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Cough')).toBeInTheDocument();
    expect(screen.getByText('Bronchitis')).toBeInTheDocument();
    expect(stub.calls.find((c) => c.method === 'POST')?.body).toEqual({ text: 'Cough', diagnoses: ['Bronchitis', 'Asthma'] });
    expect(await screen.findByText('Visit note saved to Maria Okafor’s care record')).toBeInTheDocument();
  });

  it('AC9: saving with no diagnoses posts an empty list and shows "No diagnoses recorded"', async () => {
    open('doctor', stub);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Record visit note' }))[0]);
    fireEvent.change(screen.getByLabelText('Visit note (required)'), { target: { value: 'Routine check' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save visit note' }));
    expect(await screen.findByText('No diagnoses recorded')).toBeInTheDocument();
    expect(stub.calls.find((c) => c.method === 'POST')?.body).toEqual({ text: 'Routine check', diagnoses: [] });
  });

  it('AC10: diagnoses without a note show an error and send nothing', async () => {
    open('doctor', stub);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Record visit note' }))[0]);
    fireEvent.change(screen.getByLabelText('Diagnoses (optional)'), { target: { value: 'Asthma' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save visit note' }));
    expect(await screen.findByText('Visit note is required. Diagnoses cannot be saved without one.')).toBeInTheDocument();
    expect(screen.getByLabelText('Visit note (required)')).toHaveAttribute('aria-invalid', 'true');
    expect(stub.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('shows the plain message when both fields are empty', async () => {
    open('doctor', stub);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Record visit note' }))[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Save visit note' }));
    expect(await screen.findByText('Visit note is required.')).toBeInTheDocument();
  });

  it('AC5: a refused save shows "Save refused."', async () => {
    stub.postStatus = 403;
    open('doctor', stub);
    fireEvent.click((await screen.findAllByRole('button', { name: 'Record visit note' }))[0]);
    fireEvent.change(screen.getByLabelText('Visit note (required)'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save visit note' }));
    expect(await screen.findByText('Save refused.')).toBeInTheDocument();
  });

  it('AC3/AC7: a patient sees their notes, including a 1997 one, and no write controls', async () => {
    stub.notes = [note(), note({ id: 'old', recordedAt: '1997-11-20T10:00:00Z', text: 'Tonsillitis review', diagnoses: [] })];
    open('patient', stub);
    expect(await screen.findByText('Cough')).toBeInTheDocument();
    expect(screen.getByText('Tonsillitis review')).toBeInTheDocument();
    expect(screen.getByText('20 Nov 1997')).toBeInTheDocument();
    expect(screen.getByText('Only your own notes are shown. Health records are kept for 30 years.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit note' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'View history' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Record visit note' })).toBeNull();
  });

  it('shows the patient empty state', async () => {
    open('patient', stub);
    expect(await screen.findByText('No visit notes yet.')).toBeInTheDocument();
  });

  it('shows the doctor empty state', async () => {
    open('doctor', stub);
    expect(await screen.findByText('No visit notes for Maria Okafor yet.')).toBeInTheDocument();
  });

  it('AC14: a patient sees only the current text of an edited note', async () => {
    stub.notes = [note({ text: 'changed', editedAt: '2026-12-16T09:00:00Z' })];
    open('patient', stub);
    expect(await screen.findByText('changed')).toBeInTheDocument();
    expect(screen.getByText(/Edited 16 Dec 2026/)).toBeInTheDocument();
    expect(screen.queryByText('original text')).toBeNull();
    expect(screen.queryByRole('button', { name: 'View history' })).toBeNull();
  });

  it('AC8: an admin sees the notice and no note text', async () => {
    stub.careRecordStatus = 403;
    stub.notes = [note()];
    open('admin', stub);
    expect(await screen.findByText('Visit notes and diagnoses are not shown to admins.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Maria Okafor' })).toBeInTheDocument();
    expect(screen.queryByText('Cough')).toBeNull();
  });

  it('AC11: editing opens the drawer prefilled and shows the updated note', async () => {
    stub.notes = [note({ canEdit: true })];
    open('doctor', stub);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit note' }));
    expect(screen.getByLabelText('Visit note (required)')).toHaveValue('Cough');
    expect(screen.getByLabelText('Diagnoses (optional)')).toHaveValue('Bronchitis');
    fireEvent.change(screen.getByLabelText('Visit note (required)'), { target: { value: 'Cough improving' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save visit note' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Cough improving')).toBeInTheDocument();
    expect(await screen.findByText('Visit note updated')).toBeInTheDocument();
    expect(stub.calls.some((c) => c.method === 'PUT')).toBe(true);
  });

  it('AC12: no Edit note button when canEdit is false', async () => {
    stub.notes = [note({ canEdit: false })];
    open('doctor', stub);
    await screen.findByText('Cough');
    expect(screen.queryByRole('button', { name: 'Edit note' })).toBeNull();
  });

  it('AC13: View history shows the current and the earlier version', async () => {
    stub.notes = [note({ text: 'changed', canEdit: true, hasHistory: true, editedAt: '2026-12-16T09:00:00Z' })];
    open('doctor', stub);
    fireEvent.click(await screen.findByRole('button', { name: 'View history' }));
    const drawer = await screen.findByRole('dialog', { name: 'Note history' });
    expect(await within(drawer).findByText('original text')).toBeInTheDocument();
    expect(within(drawer).getByText('Current')).toBeInTheDocument();
    expect(within(drawer).getByText('Earlier version')).toBeInTheDocument();
  });

  it('shows an error with Retry when the record does not load', async () => {
    stub.careRecordStatus = 500;
    open('doctor', stub);
    expect(await screen.findByText('Visit notes did not load.')).toBeInTheDocument();
    stub.careRecordStatus = undefined;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.queryByText('Visit notes did not load.')).toBeNull());
  });
});
