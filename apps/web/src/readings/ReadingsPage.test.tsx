import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Session, SessionProvider } from '../session';
import { installFakeApi, sample } from '../test/fakeApi';
import { ReadingsPage } from './ReadingsPage';

const patient: Session = { accessToken: 'patient-token', role: 'patient' };

function renderPage(session: Session = patient) {
  return render(
    <SessionProvider session={session}>
      <ReadingsPage />
    </SessionProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ReadingsPage', () => {
  it('sends the bearer token and shows the history from the API', async () => {
    const { fetchMock } = installFakeApi([sample()]);
    renderPage();
    expect(await screen.findByText('72.4 kg')).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls[0];
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer patient-token' });
    expect(screen.getByText('Mobile app')).toBeInTheDocument();
  });

  it('re-fetches after saving a new reading and toasts the result', async () => {
    const { fetchMock } = installFakeApi([]);
    renderPage();
    fireEvent.click((await screen.findAllByRole('button', { name: 'Log reading' }))[0]);
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '72.4' } });
    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'kg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByText('72.4 kg')).toBeInTheDocument();
    expect(screen.getByText('Reading saved')).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => (init as RequestInit)?.method === 'POST')!;
    expect(JSON.parse((post[1] as RequestInit).body as string)).toMatchObject({ source: 'web', type: 'weight' });
    expect(fetchMock.mock.calls.filter(([, init]) => !(init as RequestInit)?.method)).toHaveLength(2);
  });

  it('shows the changed value after an edit', async () => {
    installFakeApi([sample()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^Edit Weight reading/ }));
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '73' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByText('73 kg')).toBeInTheDocument();
    expect(screen.queryByText('72.4 kg')).toBeNull();
    expect(screen.getByText('Reading updated')).toBeInTheDocument();
  });

  it('removes a reading after the delete is confirmed', async () => {
    installFakeApi([sample()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^Delete Weight reading/ }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete reading' }));
    await waitFor(() => expect(screen.queryByText('72.4 kg')).toBeNull());
    expect(screen.getByText('Reading deleted')).toBeInTheDocument();
  });

  it('filters by type and shows the count', async () => {
    installFakeApi([sample(), sample({ id: 'r2', type: 'glucose', value: 5.6, unit: 'mmol/L' })]);
    renderPage();
    await screen.findByText('72.4 kg');
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('2 readings');
    fireEvent.click(screen.getByRole('button', { name: 'Glucose' }));
    expect(screen.queryByText('72.4 kg')).toBeNull();
    expect(screen.getByText('5.6 mmol/L')).toBeInTheDocument();
  });

  it('shows blood pressure as systolic over diastolic', async () => {
    installFakeApi([sample({ type: 'blood_pressure', value: 128, valueSecondary: 82, unit: 'mmHg' })]);
    renderPage();
    expect(await screen.findByText('128/82 mmHg')).toBeInTheDocument();
  });
});

describe('ReadingsPage states', () => {
  it('hides every entry control from staff and explains why', async () => {
    const { fetchMock } = installFakeApi([sample()]);
    renderPage({ accessToken: 'staff-token', role: 'clinician' });
    expect(await screen.findByText('Readings are entered by patients')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Log reading' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Edit/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Delete/ })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the forbidden notice when the API refuses an edit', async () => {
    const { fetchMock } = installFakeApi([sample()]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /^Edit Weight reading/ }));
    fetchMock.mockImplementationOnce(async () => new Response('{}', { status: 403 }));
    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));
    expect(await screen.findByText('You can only edit your own readings')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to my readings' }));
    expect(await screen.findByText('72.4 kg')).toBeInTheDocument();
  });

  it('shows the loading skeleton, then the empty state', async () => {
    installFakeApi([]);
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading your readings' })).toBeInTheDocument();
    expect(await screen.findByText('No readings yet')).toBeInTheDocument();
  });

  it('shows an error with Retry when the history does not load', async () => {
    const { fetchMock } = installFakeApi([sample()], { status: 500 });
    renderPage();
    expect(await screen.findByText('Your readings did not load')).toBeInTheDocument();
    fetchMock.mockImplementationOnce(async () => new Response(JSON.stringify([sample()]), { status: 200 }));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('72.4 kg')).toBeInTheDocument();
  });

  it('shows the error state, not data, when there is no token', async () => {
    const { fetchMock } = installFakeApi([sample()]);
    renderPage({ accessToken: null, role: 'patient' });
    expect(await screen.findByText('Your readings did not load')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('states the 30-year retention in the footnote', async () => {
    installFakeApi([sample()]);
    renderPage();
    expect(await screen.findByText(/Readings older than 30 years are not shown/)).toBeInTheDocument();
  });
});
