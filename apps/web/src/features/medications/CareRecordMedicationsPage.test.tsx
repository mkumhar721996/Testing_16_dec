import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CareRecordMedicationsPage } from './CareRecordMedicationsPage';
import type { Prescription } from './medicationsApi';

const warfarin: Prescription = {
  id: 'rx0',
  patientId: 'p1',
  medication: 'Warfarin',
  dose: '5 mg tablet',
  frequency: 'Once daily',
  instructions: 'Check INR monthly.',
  prescriberId: 'd0',
  prescriberName: 'Dr. Priya Nair',
  startedAt: '2026-03-11T09:00:00.000Z',
  status: 'active',
};

const json = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

const saved = (medication: string): Prescription => ({
  ...warfarin,
  id: 'rx1',
  medication,
  dose: '20 mg tablet',
  startedAt: '2026-12-23T09:00:00.000Z',
});

function mockApi(opts: { list?: Prescription[]; post?: (body: Record<string, unknown>) => Promise<Response> }) {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return opts.post!(JSON.parse(init.body as string));
    return json(200, opts.list ?? []);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const renderPage = () =>
  render(<CareRecordMedicationsPage patientId="p1" getAccessToken={async () => 'fake-token'} />);

function fillAndSave(medication: string) {
  fireEvent.click(screen.getAllByRole('button', { name: 'New prescription' })[0]);
  fireEvent.change(screen.getByLabelText('Medication'), { target: { value: medication } });
  fireEvent.change(screen.getByLabelText('Dose'), { target: { value: '20 mg tablet' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save prescription' }));
}

const hit = { kind: 'medication', with: 'Warfarin', message: 'Interacts with your existing medication Warfarin: raises the risk of bleeding.' };

describe('CareRecordMedicationsPage', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(cleanup);

  it('saves a new prescription and shows it in the list (AC1, AC4)', async () => {
    mockApi({ list: [warfarin], post: () => json(201, saved('Atorvastatin')) });
    renderPage();
    await screen.findByText('Warfarin');
    fillAndSave('Atorvastatin');
    expect(await screen.findByText('Prescription saved to the care record.')).toBeInTheDocument();
    expect(screen.getByText('Atorvastatin')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the interaction alert and saves nothing yet (AC2, AC3)', async () => {
    mockApi({
      list: [warfarin],
      post: () =>
        json(409, {
          code: 'interaction_found',
          interactions: [hit, { kind: 'allergy', with: 'Penicillin (rash)', message: 'Matches the allergy on record: Penicillin (rash).' }],
        }),
    });
    renderPage();
    await screen.findByText('Warfarin');
    fillAndSave('Ibuprofen');
    expect(await screen.findByRole('alert')).toHaveTextContent('Interaction found for Ibuprofen');
    expect(screen.getByRole('alert')).toHaveTextContent('Matches the allergy on record');
    expect(screen.getByRole('alert')).toHaveTextContent('The prescription is not saved yet');
    expect(screen.queryByText('Prescription saved to the care record.')).not.toBeInTheDocument();
  });

  it('saves with acknowledgement after the alert, and Change prescription clears it (AC9)', async () => {
    const post = vi
      .fn()
      .mockImplementationOnce(() => json(409, { code: 'interaction_found', interactions: [hit] }))
      .mockImplementationOnce(() => json(409, { code: 'interaction_found', interactions: [hit] }))
      .mockImplementationOnce(() => json(201, saved('Ibuprofen')));
    const fetchMock = mockApi({ list: [warfarin], post });
    renderPage();
    await screen.findByText('Warfarin');
    fillAndSave('Ibuprofen');
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Change prescription' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save prescription' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Save prescription' }));
    expect(await screen.findByText('Prescription saved to the care record.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ body: expect.stringContaining('"acknowledgedInteractions":true') }),
    );
  });

  it('shows inline errors for a blank medication and dose', async () => {
    const fetchMock = mockApi({ list: [] });
    renderPage();
    await screen.findByText(/No medications recorded/);
    fireEvent.click(screen.getAllByRole('button', { name: 'New prescription' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Save prescription' }));
    expect(screen.getByText('Medication is required.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Medication'), { target: { value: 'X' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save prescription' }));
    expect(screen.getByText('Dose is required, for example 20 mg tablet.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is record only in the detail view (AC8)', async () => {
    mockApi({ list: [warfarin] });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'View prescription for Warfarin' }));
    expect(screen.getByRole('dialog', { name: 'Prescription' })).toBeInTheDocument();
    expect(screen.getByText('Dr. Priya Nair', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText(/not sent to a pharmacy/i)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /pharmacy|refill|renew|discontinue|cancel prescription/i }),
    ).not.toBeInTheDocument();
  });

  it('shows skeleton while loading', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const { container } = renderPage();
    expect(container.querySelectorAll('.skeleton')).toHaveLength(3);
  });

  it('shows the error alert with Retry when the list fails', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => json(500, {}))
      .mockImplementation(() => json(200, [warfarin]));
    vi.stubGlobal('fetch', fetchMock);
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Medications did not load.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByText('Warfarin')).toBeInTheDocument());
  });

  it('shows the empty state with New prescription', async () => {
    mockApi({ list: [] });
    renderPage();
    expect(await screen.findByText(/No medications recorded/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'New prescription' })).toHaveLength(2);
  });
});
