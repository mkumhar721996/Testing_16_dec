import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MyMedicationsPage } from './MyMedicationsPage';
import type { Prescription } from './medicationsApi';

const rx: Prescription = {
  id: 'rx1',
  patientId: 'p1',
  medication: 'Atorvastatin',
  dose: '20 mg tablet',
  frequency: 'Once daily',
  instructions: null,
  prescriberId: 'd1',
  prescriberName: 'Dr. Tomas Weber',
  startedAt: '2026-12-23T09:00:00.000Z',
  status: 'active',
};

const json = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

const token = async () => 'fake-token';

describe('MyMedicationsPage', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(cleanup);

  it('lists the saved prescription without a View control (AC5)', async () => {
    vi.stubGlobal('fetch', vi.fn(() => json(200, [rx])));
    render(<MyMedicationsPage patientId="p1" getAccessToken={token} />);
    expect(await screen.findByText('Atorvastatin')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 medication');
    expect(screen.getByText(/Your doctor records your prescriptions/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /view/i })).not.toBeInTheDocument();
  });

  it('shows the empty state when there are none', async () => {
    vi.stubGlobal('fetch', vi.fn(() => json(200, [])));
    render(<MyMedicationsPage patientId="p1" getAccessToken={token} />);
    expect(await screen.findByText('No medications recorded.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contact clinic' })).toBeInTheDocument();
  });

  it('shows the refused state when the API answers 403 to a save attempt (AC6)', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      init?.method === 'POST' ? json(403, { message: 'Your role cannot do this.' }) : json(200, [rx]),
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MyMedicationsPage
        patientId="p1"
        getAccessToken={token}
        attempt={{ medication: 'Atorvastatin', dose: '20 mg tablet', frequency: 'Once daily' }}
      />,
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Prescription not recorded.');
    expect(alert).toHaveTextContent('Only doctors can record prescriptions.');
    expect(await screen.findByText('Atorvastatin')).toBeInTheDocument();
  });
});
