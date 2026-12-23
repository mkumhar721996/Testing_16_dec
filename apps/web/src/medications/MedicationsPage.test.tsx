import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import type { ReactNode } from 'react';
import { afterEach, beforeEach, vi } from 'vitest';
import { SessionProvider } from '../session/session';
import { MedicationsPage } from './MedicationsPage';

const metformin = {
  id: 'm1',
  name: 'Metformin',
  dose: '500 mg tablet',
  frequency: 'Twice a day with meals',
  purpose: 'Blood sugar control',
  prescriber: 'Dr. Tomas Weber',
  startedOn: '2026-09-02',
  instructions: 'Take with food to reduce stomach upset.',
};
const maria = { id: 'p1', name: 'Maria Okafor', mrn: 'MRN 004821' };

const session = { getAccessToken: async () => 'fake-token', subject: 'auth0|patient-1' };
function SessionWrapper({ children }: { children: ReactNode }) {
  return <SessionProvider value={session}>{children}</SessionProvider>;
}

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function mockApi(opts: { relationship?: 'self' | 'caregiver'; medications: unknown[] }) {
  const patient = { ...maria, relationship: opts.relationship ?? 'self' };
  const fetchMock = vi.fn((url: string) =>
    url.endsWith('/me/patients') ? json([patient]) : json({ patient, medications: opts.medications }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe('MedicationsPage', () => {
  it('shows the medication list', async () => {
    mockApi({ medications: [metformin] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    expect(await screen.findByText('Metformin')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My medications' })).toBeInTheDocument();
    expect(screen.getByText('Maria Okafor, MRN 004821')).toBeInTheDocument();
    expect(screen.getByText('1 current medications')).toBeInTheDocument();
  });

  it('sends the bearer token to the Common API', async () => {
    const fetchMock = mockApi({ medications: [metformin] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    await screen.findByText('Metformin');
    const [, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer fake-token');
  });

  it('shows name, dose and frequency in the row', async () => {
    mockApi({ medications: [metformin] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    expect(await screen.findByText('Metformin')).toBeInTheDocument();
    expect(screen.getByText('500 mg tablet')).toBeInTheDocument();
    expect(screen.getByText('Twice a day with meals')).toBeInTheDocument();
  });

  it('renders only the medications the API returns', async () => {
    mockApi({ medications: [metformin] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    await screen.findByText('Metformin');
    expect(screen.queryByText('Amoxicillin')).toBeNull();
  });

  it('shows the caregiver banner', async () => {
    mockApi({ relationship: 'caregiver', medications: [metformin] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    expect(
      await screen.findByText("You are viewing Maria Okafor's medications as her caregiver."),
    ).toBeInTheDocument();
    expect(screen.getByText('Metformin')).toBeInTheDocument();
  });

  it('has no add, edit or remove controls and refuses a change request', async () => {
    mockApi({ medications: [metformin] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    await screen.findByText('Metformin');
    expect(screen.queryByRole('button', { name: /add|edit|remove|delete/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'View details for Metformin' }));
    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getByText('Blood sugar control')).toBeInTheDocument();
    expect(within(drawer).getByText('Dr. Tomas Weber, 2 Sep 2026')).toBeInTheDocument();
    expect(within(drawer).getByText('Take with food to reduce stomach upset.')).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: /add|edit|remove|delete/i })).toBeNull();

    fireEvent.click(within(drawer).getByRole('button', { name: 'Request a change' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('Change not made.');
    expect(screen.getByText('Metformin')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back to my medications' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a message when no medications are recorded', async () => {
    mockApi({ medications: [] });
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    expect(await screen.findByText('No medications are recorded.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /View details/ })).toBeNull();
  });

  it('shows a loading state while the request is pending', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    expect(screen.getByRole('status')).toHaveTextContent('Loading your medications…');
  });

  it('shows an error and retries once', async () => {
    const fetchMock = vi.fn(() => json({ message: 'down' }, 500));
    vi.stubGlobal('fetch', fetchMock);
    render(<MedicationsPage />, { wrapper: SessionWrapper });
    expect(await screen.findByText('Your medications did not load.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Your medications did not load.')).toBeInTheDocument();
  });
});
